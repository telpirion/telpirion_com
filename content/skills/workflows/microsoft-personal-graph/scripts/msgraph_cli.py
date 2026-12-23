#!/usr/bin/env python3
"""Zero-dependency CLI for personal Outlook.com, Hotmail.com, and OneDrive.com via Microsoft Graph.

Uses Python 3 standard library only and OAuth 2.0 Device Code Flow against the
Microsoft `consumers` tenant. Supports multiple named personal accounts.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import stat
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

CONFIG_DIR = Path(
    os.environ.get("MS_GRAPH_CONFIG_DIR", str(Path.home() / ".config" / "microsoft-personal-graph"))
).expanduser()
CONFIG_FILE = CONFIG_DIR / "config.json"
TOKENS_FILE = CONFIG_DIR / "tokens.json"
PENDING_FILE = CONFIG_DIR / "pending_auth.json"

DEFAULT_TENANT = "consumers"
DEFAULT_SCOPES = [
    "offline_access",
    "openid",
    "profile",
    "User.Read",
    "Mail.ReadWrite",
    "Calendars.ReadWrite",
    "Files.ReadWrite",
]
GRAPH_BASE = "https://graph.microsoft.com/v1.0"
MAX_SIMPLE_UPLOAD_BYTES = 4 * 1024 * 1024  # 4 MiB Microsoft Graph simple upload limit


def ensure_config_dir() -> None:
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    os.chmod(CONFIG_DIR, stat.S_IRWXU)


def write_secret_json(path: Path, data: Any) -> None:
    ensure_config_dir()
    tmp = path.with_suffix(".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2)
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)


def read_json(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def load_config() -> dict[str, Any]:
    cfg = read_json(CONFIG_FILE)
    if not cfg or not cfg.get("client_id"):
        sys.exit(
            "Error: Not initialized. Run:\n"
            "  msgraph_cli.py init --client-id <APPLICATION_CLIENT_ID>"
        )
    return cfg


def http_request(
    url: str,
    *,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    form_data: dict[str, str] | None = None,
    json_body: Any = None,
    raw_body: bytes | None = None,
    expect_bytes: bool = False,
) -> tuple[int, Any]:
    req_headers = dict(headers or {})
    body_bytes: bytes | None = raw_body
    if form_data is not None:
        body_bytes = urllib.parse.urlencode(form_data).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/x-www-form-urlencoded")
    elif json_body is not None:
        body_bytes = json.dumps(json_body).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(url, data=body_bytes, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read()
            if expect_bytes:
                return resp.status, raw
            text = raw.decode("utf-8", errors="replace")
            return resp.status, json.loads(text) if text.strip() else {}
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            payload: Any = json.loads(raw) if raw.strip() else {}
        except json.JSONDecodeError:
            payload = {"raw_error": raw}
        return exc.code, payload
    except urllib.error.URLError as exc:
        sys.exit(f"Network error reaching {url}: {exc.reason}")


def oauth_base(cfg: dict[str, Any]) -> str:
    tenant = cfg.get("tenant", DEFAULT_TENANT)
    return f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0"


def resolve_account_key(tokens: dict[str, Any], account: str | None) -> str:
    if not tokens:
        sys.exit("Error: No personal Microsoft accounts connected. Run `auth start` first.")
    if account is None:
        if len(tokens) == 1:
            return next(iter(tokens))
        names = ", ".join(sorted(tokens.keys()))
        sys.exit(f"Error: Multiple accounts connected ({names}). Pass --account <name>.")
    if account in tokens:
        return account
    lowered = account.lower()
    for key, entry in tokens.items():
        if key.lower() == lowered or str(entry.get("email", "")).lower() == lowered:
            return key
    names = ", ".join(f"{k} ({v.get('email', '?')})" for k, v in sorted(tokens.items()))
    sys.exit(f"Error: Account '{account}' not found. Connected: {names}")


def get_valid_access_token(account: str | None) -> tuple[str, str]:
    cfg = load_config()
    tokens = read_json(TOKENS_FILE, {})
    key = resolve_account_key(tokens, account)
    entry = tokens[key]

    now = time.time()
    if entry.get("access_token") and entry.get("expires_at", 0) > now + 120:
        return key, entry["access_token"]

    refresh_token = entry.get("refresh_token")
    if not refresh_token:
        sys.exit(
            f"Error: Token for '{key}' expired and no refresh token is stored. "
            f"Run `auth start --alias {key}` to sign in again."
        )

    scopes = " ".join(cfg.get("scopes", DEFAULT_SCOPES))
    status, payload = http_request(
        f"{oauth_base(cfg)}/token",
        method="POST",
        form_data={
            "client_id": cfg["client_id"],
            "grant_type": "refresh_token",
            "refresh_token": refresh_token,
            "scope": scopes,
        },
    )
    if status != 200:
        err = payload.get("error_description") or payload.get("error") or str(payload)
        sys.exit(f"Error refreshing token for '{key}' (HTTP {status}): {err}")

    entry["access_token"] = payload["access_token"]
    if payload.get("refresh_token"):
        entry["refresh_token"] = payload["refresh_token"]
    entry["expires_at"] = now + int(payload.get("expires_in", 3600))
    entry["scope"] = payload.get("scope", entry.get("scope", ""))
    tokens[key] = entry
    write_secret_json(TOKENS_FILE, tokens)
    return key, entry["access_token"]


def graph_request(
    account: str | None,
    path_or_url: str,
    *,
    method: str = "GET",
    params: dict[str, str] | None = None,
    extra_headers: dict[str, str] | None = None,
    json_body: Any = None,
    raw_body: bytes | None = None,
    expect_bytes: bool = False,
) -> Any:
    _, token = get_valid_access_token(account)
    url = path_or_url if path_or_url.startswith("https://") else f"{GRAPH_BASE}{path_or_url}"
    if params:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}{urllib.parse.urlencode(params)}"
    headers = {"Authorization": f"Bearer {token}"}
    if not expect_bytes:
        headers["Accept"] = "application/json"
    if extra_headers:
        headers.update(extra_headers)
    status, payload = http_request(
        url,
        method=method,
        headers=headers,
        json_body=json_body,
        raw_body=raw_body,
        expect_bytes=expect_bytes,
    )
    if status >= 400:
        if isinstance(payload, dict):
            err = payload.get("error", {})
            msg = err.get("message") if isinstance(err, dict) else str(payload)
            code = err.get("code") if isinstance(err, dict) else status
        else:
            code, msg = status, str(payload)
        sys.exit(f"Graph API error ({status} {code}): {msg}")
    return payload


def graph_batch(account: str | None, requests_list: list[dict[str, Any]]) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for i in range(0, len(requests_list), 20):
        chunk = requests_list[i : i + 20]
        resp = graph_request(account, "/$batch", method="POST", json_body={"requests": chunk})
        results.extend(resp.get("responses", []))
    return results


def truncate(text: str, width: int) -> str:
    clean = " ".join((text or "").split())
    if len(clean) <= width:
        return clean
    return clean[: width - 3] + "..."


def format_sender(msg: dict[str, Any]) -> str:
    frm = (msg.get("from") or {}).get("emailAddress") or {}
    name = frm.get("name") or ""
    addr = frm.get("address") or ""
    if name and addr and name.lower() != addr.lower():
        return f"{name} <{addr}>"
    return addr or name or "(unknown)"


def format_bytes(size: int | None) -> str:
    if size is None:
        return "-"
    val = float(size)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if val < 1024.0 or unit == "TB":
            return f"{val:.1f} {unit}" if unit != "B" else f"{int(val)} B"
        val /= 1024.0
    return f"{size} B"


def encode_drive_path(path: str) -> str:
    clean = path.strip("/")
    return "/".join(urllib.parse.quote(seg, safe="") for seg in clean.split("/") if seg)


# --- Setup & Auth ---


def cmd_init(args: argparse.Namespace) -> None:
    scopes = args.scopes.split() if args.scopes else list(DEFAULT_SCOPES)
    cfg = {
        "client_id": args.client_id.strip(),
        "tenant": args.tenant.strip(),
        "scopes": scopes,
    }
    write_secret_json(CONFIG_FILE, cfg)
    print(f"Saved configuration to {CONFIG_FILE}")
    print(f"Tenant: {cfg['tenant']}")
    print(f"Scopes: {' '.join(cfg['scopes'])}")


def cmd_auth_start(args: argparse.Namespace) -> None:
    cfg = load_config()
    scopes = " ".join(cfg.get("scopes", DEFAULT_SCOPES))
    status, payload = http_request(
        f"{oauth_base(cfg)}/devicecode",
        method="POST",
        form_data={
            "client_id": cfg["client_id"],
            "scope": scopes,
        },
    )
    if status != 200:
        err = payload.get("error_description") or payload.get("error") or str(payload)
        sys.exit(f"Error starting device code flow (HTTP {status}): {err}")

    pending = {
        "alias": args.alias,
        "device_code": payload["device_code"],
        "user_code": payload["user_code"],
        "verification_uri": payload.get("verification_uri", "https://www.microsoft.com/link"),
        "interval": int(payload.get("interval", 5)),
        "expires_at": time.time() + int(payload.get("expires_in", 900)),
    }
    write_secret_json(PENDING_FILE, pending)
    print(f"Verification URL : {pending['verification_uri']}")
    print(f"User Code        : {pending['user_code']}")
    print(f"Expires in       : {int(payload.get('expires_in', 900))} seconds")
    if args.alias:
        print(f"Account alias    : {args.alias}")
    print("\nAfter signing in, run: auth complete")


def cmd_auth_complete(args: argparse.Namespace) -> None:
    cfg = load_config()
    pending = read_json(PENDING_FILE)
    if not pending:
        sys.exit("Error: No pending device login found. Run `auth start` first.")

    deadline = min(pending["expires_at"], time.time() + args.timeout)
    interval = max(2, int(pending.get("interval", 5)))

    payload: dict[str, Any] = {}
    while True:
        status, payload = http_request(
            f"{oauth_base(cfg)}/token",
            method="POST",
            form_data={
                "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
                "client_id": cfg["client_id"],
                "device_code": pending["device_code"],
            },
        )
        if status == 200:
            break
        err = payload.get("error", "")
        if err == "authorization_pending":
            if time.time() >= deadline:
                sys.exit(
                    "Still waiting for browser sign-in (authorization_pending). "
                    "Finish signing in and run `auth complete` again."
                )
            time.sleep(interval)
            continue
        if err == "slow_down":
            interval += 5
            time.sleep(interval)
            continue
        desc = payload.get("error_description") or err or str(payload)
        sys.exit(f"Authentication failed ({err}): {desc}")

    access_token = payload["access_token"]
    me_status, me = http_request(
        f"{GRAPH_BASE}/me",
        headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json"},
    )
    email = ""
    display_name = ""
    if me_status == 200 and isinstance(me, dict):
        email = me.get("mail") or me.get("userPrincipalName") or ""
        display_name = me.get("displayName") or ""

    alias = pending.get("alias") or email or f"account_{int(time.time())}"
    tokens = read_json(TOKENS_FILE, {})
    tokens[alias] = {
        "email": email,
        "display_name": display_name,
        "access_token": access_token,
        "refresh_token": payload.get("refresh_token", ""),
        "expires_at": time.time() + int(payload.get("expires_in", 3600)),
        "scope": payload.get("scope", ""),
    }
    write_secret_json(TOKENS_FILE, tokens)
    if PENDING_FILE.exists():
        PENDING_FILE.unlink()

    print(f"Connected account '{alias}': {display_name} <{email}>")


def cmd_accounts(_args: argparse.Namespace) -> None:
    tokens = read_json(TOKENS_FILE, {})
    if not tokens:
        print("No personal Microsoft accounts connected yet.")
        return
    now = time.time()
    print(f"{'Alias':<18} {'Email':<34} {'Name':<22} {'Refresh Token'}")
    print("-" * 88)
    for alias, entry in sorted(tokens.items()):
        has_refresh = "yes" if entry.get("refresh_token") else "no"
        state = "active" if entry.get("expires_at", 0) > now else "will refresh"
        print(
            f"{truncate(alias, 18):<18} "
            f"{truncate(entry.get('email', ''), 34):<34} "
            f"{truncate(entry.get('display_name', ''), 22):<22} "
            f"{has_refresh} ({state})"
        )


# --- Mail ---


def cmd_mail_folders(args: argparse.Namespace) -> None:
    resp = graph_request(args.account, "/me/mailFolders", params={"$top": "100"})
    folders = resp.get("value", [])
    if args.json:
        print(json.dumps(folders, indent=2))
        return
    print(f"{'Folder':<30} {'Total':>8} {'Unread':>8}  {'ID'}")
    print("-" * 86)
    for f in folders:
        print(
            f"{truncate(f.get('displayName', ''), 30):<30} "
            f"{int(f.get('totalItemCount', 0)):>8} "
            f"{int(f.get('unreadItemCount', 0)):>8}  "
            f"{f.get('id', '')}"
        )


def cmd_mail_list(args: argparse.Namespace) -> None:
    path = (
        f"/me/mailFolders/{urllib.parse.quote(args.folder, safe='')}/messages"
        if args.folder
        else "/me/messages"
    )
    params: dict[str, str] = {
        "$top": str(min(args.top, 250) if args.fetch_all else args.top),
        "$select": "id,receivedDateTime,from,subject,isRead,hasAttachments,inferenceClassification,flag",
    }
    extra_headers: dict[str, str] = {}

    filters: list[str] = []
    if args.unread:
        filters.append("isRead eq false")
    if args.focused:
        filters.append("inferenceClassification eq 'focused'")
    if args.other:
        filters.append("inferenceClassification eq 'other'")
    if args.filter:
        filters.append(args.filter)

    client_sort = False
    if args.search:
        params["$search"] = f'"{args.search}"'
        extra_headers["ConsistencyLevel"] = "eventual"
    else:
        if filters:
            params["$filter"] = " and ".join(filters)
            # Avoid Graph 400 InefficientFilter when combining $orderby with inferenceClassification/isRead.
            if args.focused or args.other or args.unread:
                client_sort = True
            else:
                params["$orderby"] = "receivedDateTime desc"
        else:
            params["$orderby"] = "receivedDateTime desc"

    msgs: list[dict[str, Any]] = []
    resp = graph_request(args.account, path, params=params, extra_headers=extra_headers)
    msgs.extend(resp.get("value", []))
    while args.fetch_all and resp.get("@odata.nextLink") and len(msgs) < args.max_fetch:
        resp = graph_request(args.account, resp["@odata.nextLink"], extra_headers=extra_headers)
        msgs.extend(resp.get("value", []))

    if client_sort:
        msgs.sort(key=lambda m: m.get("receivedDateTime", ""), reverse=True)
    msgs = msgs[: args.top]

    if args.json:
        print(json.dumps(msgs, indent=2))
        return
    if not msgs:
        print("No messages found.")
        return

    print(f"{'Date':<16} {'Tab':<7} {'R':<1} {'From':<28} {'Subject':<36} {'ID'}")
    print("-" * 110)
    for m in msgs:
        date_s = (m.get("receivedDateTime") or "")[:16].replace("T", " ")
        tab = (m.get("inferenceClassification") or "")[:7]
        read_mark = " " if m.get("isRead") else "*"
        frm = truncate(format_sender(m), 28)
        subj = truncate(m.get("subject") or "(no subject)", 36)
        print(f"{date_s:<16} {tab:<7} {read_mark:<1} {frm:<28} {subj:<36} {m.get('id', '')}")


def cmd_mail_read(args: argparse.Namespace) -> None:
    msg_id = urllib.parse.quote(args.message_id, safe="")
    msg = graph_request(
        args.account,
        f"/me/messages/{msg_id}",
        extra_headers={"Prefer": 'outlook.body-content-type="text"'},
    )
    if args.json:
        print(json.dumps(msg, indent=2))
        return
    print(f"Date    : {msg.get('receivedDateTime', '')}")
    print(f"From    : {format_sender(msg)}")
    to_list = ", ".join(
        (r.get("emailAddress") or {}).get("address", "")
        for r in msg.get("toRecipients", [])
    )
    print(f"To      : {to_list}")
    print(f"Subject : {msg.get('subject', '')}")
    print(f"Tab     : {msg.get('inferenceClassification', '')} | Read: {msg.get('isRead')}")
    print("---")
    print((msg.get("body") or {}).get("content", "").strip())


def cmd_mail_move(args: argparse.Namespace) -> None:
    reqs = [
        {
            "id": str(idx + 1),
            "method": "POST",
            "url": f"/me/messages/{urllib.parse.quote(mid, safe='')}/move",
            "headers": {"Content-Type": "application/json"},
            "body": {"destinationId": args.dest},
        }
        for idx, mid in enumerate(args.message_ids)
    ]
    responses = graph_batch(args.account, reqs)
    ok = sum(1 for r in responses if 200 <= int(r.get("status", 500)) < 300)
    fail = len(responses) - ok
    print(f"Moved {ok}/{len(reqs)} messages to '{args.dest}' (failed: {fail}).")
    if fail:
        for r in responses:
            if int(r.get("status", 500)) >= 300:
                print(f"  Request {r.get('id')} failed ({r.get('status')}): {r.get('body')}")


def cmd_mail_mark(args: argparse.Namespace, is_read: bool) -> None:
    reqs = [
        {
            "id": str(idx + 1),
            "method": "PATCH",
            "url": f"/me/messages/{urllib.parse.quote(mid, safe='')}",
            "headers": {"Content-Type": "application/json"},
            "body": {"isRead": is_read},
        }
        for idx, mid in enumerate(args.message_ids)
    ]
    responses = graph_batch(args.account, reqs)
    ok = sum(1 for r in responses if 200 <= int(r.get("status", 500)) < 300)
    state = "read" if is_read else "unread"
    print(f"Marked {ok}/{len(reqs)} messages as {state}.")


def cmd_mail_delete(args: argparse.Namespace) -> None:
    args.dest = "deleteditems"
    cmd_mail_move(args)


def cmd_mail_create_folder(args: argparse.Namespace) -> None:
    path = (
        f"/me/mailFolders/{urllib.parse.quote(args.parent, safe='')}/childFolders"
        if args.parent
        else "/me/mailFolders"
    )
    resp = graph_request(args.account, path, method="POST", json_body={"displayName": args.name})
    print(f"Created folder '{resp.get('displayName')}' (ID: {resp.get('id')})")


def cmd_mail_create_draft(args: argparse.Namespace) -> None:
    body_text = args.body
    if args.body_file:
        body_text = Path(args.body_file).read_text(encoding="utf-8")
    to_recipients = [
        {"emailAddress": {"address": addr.strip()}}
        for addr in args.to.split(",")
        if addr.strip()
    ]
    payload = {
        "subject": args.subject,
        "body": {"contentType": "Text", "content": body_text},
        "toRecipients": to_recipients,
    }
    resp = graph_request(args.account, "/me/messages", method="POST", json_body=payload)
    print(f"Created draft (ID: {resp.get('id')}) for {args.to}: {args.subject}")


# --- Calendar ---


def cmd_cal_list(args: argparse.Namespace) -> None:
    resp = graph_request(args.account, "/me/calendars", params={"$top": "50"})
    cals = resp.get("value", [])
    if args.json:
        print(json.dumps(cals, indent=2))
        return
    for c in cals:
        default_tag = " [default]" if c.get("isDefaultCalendar") else ""
        print(f"- {c.get('name', '(unnamed)')}{default_tag}  (ID: {c.get('id', '')})")


def cmd_cal_events(args: argparse.Namespace) -> None:
    now = dt.datetime.now(dt.timezone.utc)
    end = now + dt.timedelta(days=args.days)
    params = {
        "startDateTime": now.isoformat().replace("+00:00", "Z"),
        "endDateTime": end.isoformat().replace("+00:00", "Z"),
        "$top": str(args.top),
        "$orderby": "start/dateTime",
        "$select": "id,subject,start,end,location,isAllDay,organizer",
    }
    extra_headers = {"Prefer": f'outlook.timezone="{args.timezone}"'} if args.timezone else None
    resp = graph_request(args.account, "/me/calendarView", params=params, extra_headers=extra_headers)
    events = resp.get("value", [])
    if args.json:
        print(json.dumps(events, indent=2))
        return
    if not events:
        print(f"No calendar events in the next {args.days} days.")
        return
    for ev in events:
        start = (ev.get("start") or {}).get("dateTime", "")[:16].replace("T", " ")
        end_t = (ev.get("end") or {}).get("dateTime", "")[:16].replace("T", " ")
        loc = (ev.get("location") or {}).get("displayName", "")
        loc_s = f" @ {loc}" if loc else ""
        print(f"- {start} -> {end_t} | {ev.get('subject', '(no title)')}{loc_s}")


def cmd_cal_create(args: argparse.Namespace) -> None:
    payload: dict[str, Any] = {
        "subject": args.subject,
        "start": {"dateTime": args.start, "timeZone": args.timezone},
        "end": {"dateTime": args.end, "timeZone": args.timezone},
    }
    if args.location:
        payload["location"] = {"displayName": args.location}
    if args.body:
        payload["body"] = {"contentType": "Text", "content": args.body}
    resp = graph_request(args.account, "/me/events", method="POST", json_body=payload)
    print(f"Created event '{resp.get('subject')}' (ID: {resp.get('id')})")


# --- OneDrive ---


def cmd_drive_info(args: argparse.Namespace) -> None:
    resp = graph_request(args.account, "/me/drive")
    if args.json:
        print(json.dumps(resp, indent=2))
        return
    quota = resp.get("quota") or {}
    owner = ((resp.get("owner") or {}).get("user") or {}).get("displayName", "")
    print(f"Drive Type : {resp.get('driveType', '')}")
    print(f"Owner      : {owner}")
    print(f"Drive ID   : {resp.get('id', '')}")
    print(
        f"Quota      : {format_bytes(quota.get('used'))} used / "
        f"{format_bytes(quota.get('total'))} total "
        f"({format_bytes(quota.get('remaining'))} remaining, state: {quota.get('state', '')})"
    )


def cmd_drive_ls(args: argparse.Namespace) -> None:
    if args.id:
        path = f"/me/drive/items/{urllib.parse.quote(args.id, safe='')}/children"
    elif args.path:
        enc = encode_drive_path(args.path)
        path = f"/me/drive/root:/{enc}:/children"
    else:
        path = "/me/drive/root/children"

    resp = graph_request(
        args.account,
        path,
        params={
            "$top": str(args.top),
            "$select": "id,name,size,lastModifiedDateTime,folder,file,webUrl",
        },
    )
    items = resp.get("value", [])
    if args.json:
        print(json.dumps(items, indent=2))
        return
    if not items:
        print("Folder is empty.")
        return

    print(f"{'Type':<6} {'Size':>10}  {'Modified':<16}  {'Name':<36}  {'ID'}")
    print("-" * 100)
    for it in items:
        kind = "DIR" if it.get("folder") is not None else "FILE"
        size_s = (
            f"{it['folder'].get('childCount', 0)} items"
            if kind == "DIR"
            else format_bytes(it.get("size"))
        )
        mod = (it.get("lastModifiedDateTime") or "")[:16].replace("T", " ")
        name = truncate(it.get("name", ""), 36)
        print(f"{kind:<6} {size_s:>10}  {mod:<16}  {name:<36}  {it.get('id', '')}")


def cmd_drive_search(args: argparse.Namespace) -> None:
    q_escaped = urllib.parse.quote(args.query.replace("'", "''"), safe="")
    resp = graph_request(
        args.account,
        f"/me/drive/root/search(q='{q_escaped}')",
        params={
            "$top": str(args.top),
            "$select": "id,name,size,lastModifiedDateTime,folder,file,parentReference,webUrl",
        },
    )
    items = resp.get("value", [])
    if args.json:
        print(json.dumps(items, indent=2))
        return
    if not items:
        print("No matching OneDrive items found.")
        return
    for it in items:
        kind = "DIR" if it.get("folder") is not None else "FILE"
        parent = ((it.get("parentReference") or {}).get("path") or "").split("root:")[-1]
        full = f"{parent}/{it.get('name', '')}".lstrip("/")
        print(f"[{kind}] {full} ({format_bytes(it.get('size'))})  ID={it.get('id', '')}")


def cmd_drive_download(args: argparse.Namespace) -> None:
    if args.id:
        path = f"/me/drive/items/{urllib.parse.quote(args.id, safe='')}/content"
    elif args.path:
        enc = encode_drive_path(args.path)
        path = f"/me/drive/root:/{enc}:/content"
    else:
        sys.exit("Error: Provide either --id or --path.")

    data: bytes = graph_request(args.account, path, expect_bytes=True)
    out = Path(args.out).expanduser()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    print(f"Downloaded {format_bytes(len(data))} to {out}")


def cmd_drive_walk(args: argparse.Namespace) -> None:
    """Recursively list OneDrive files with hashes and photo EXIF metadata."""
    start_path = (args.path or "").strip("/")
    queue: list[tuple[str, str]] = []
    if args.id:
        queue.append((f"/me/drive/items/{urllib.parse.quote(args.id, safe='')}/children", start_path))
    elif start_path:
        enc = encode_drive_path(start_path)
        queue.append((f"/me/drive/root:/{enc}:/children", start_path))
    else:
        queue.append(("/me/drive/root/children", ""))

    select_fields = "id,name,size,lastModifiedDateTime,folder,file,photo,image,parentReference,webUrl"
    collected: list[dict[str, Any]] = []
    photo_exts = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".dng", ".raw", ".cr2", ".nef", ".arw"}

    while queue:
        endpoint, rel_dir = queue.pop(0)
        resp = graph_request(
            args.account,
            endpoint,
            params={"$top": "200", "$select": select_fields},
        )
        while True:
            for it in resp.get("value", []):
                name = it.get("name", "")
                rel_path = f"{rel_dir}/{name}".lstrip("/")
                if it.get("folder") is not None:
                    queue.append((f"/me/drive/items/{urllib.parse.quote(it['id'], safe='')}/children", rel_path))
                    continue
                mime = ((it.get("file") or {}).get("mimeType") or "").lower()
                ext = Path(name).suffix.lower()
                is_photo = mime.startswith("image/") or ext in photo_exts or bool(it.get("photo"))
                if args.photos_only and not is_photo:
                    continue
                hashes = (it.get("file") or {}).get("hashes") or {}
                photo_meta = it.get("photo") or {}
                img_meta = it.get("image") or {}
                collected.append(
                    {
                        "id": it.get("id", ""),
                        "path": rel_path,
                        "name": name,
                        "size": it.get("size", 0),
                        "mimeType": mime,
                        "lastModifiedDateTime": it.get("lastModifiedDateTime", ""),
                        "takenDateTime": photo_meta.get("takenDateTime", ""),
                        "width": img_meta.get("width"),
                        "height": img_meta.get("height"),
                        "sha256Hash": hashes.get("sha256Hash", ""),
                        "quickXorHash": hashes.get("quickXorHash", ""),
                    }
                )
                if args.max_items and len(collected) >= args.max_items:
                    queue.clear()
                    break
            next_link = resp.get("@odata.nextLink")
            if not next_link or (args.max_items and len(collected) >= args.max_items):
                break
            resp = graph_request(args.account, next_link)

    if args.json:
        print(json.dumps(collected, indent=2))
        return
    total_bytes = sum(int(x.get("size") or 0) for x in collected)
    print(f"Found {len(collected)} files ({format_bytes(total_bytes)})")
    for item in collected[:50]:
        taken = (item.get("takenDateTime") or item.get("lastModifiedDateTime") or "")[:10]
        print(f"  {taken:<10} {format_bytes(item.get('size')):>10}  {item['path']}")
    if len(collected) > 50:
        print(f"  ... and {len(collected) - 50} more (use --json for full output)")


def cmd_drive_upload(args: argparse.Namespace) -> None:
    src = Path(args.file).expanduser()
    if not src.is_file():
        sys.exit(f"Error: Local file not found: {src}")
    data = src.read_bytes()
    enc = encode_drive_path(args.dest)
    if len(data) <= MAX_SIMPLE_UPLOAD_BYTES:
        resp = graph_request(
            args.account,
            f"/me/drive/root:/{enc}:/content",
            method="PUT",
            extra_headers={"Content-Type": "application/octet-stream"},
            raw_body=data,
        )
    else:
        session = graph_request(
            args.account,
            f"/me/drive/root:/{enc}:/createUploadSession",
            method="POST",
            json_body={"item": {"@microsoft.graph.conflictBehavior": "replace"}},
        )
        upload_url = session.get("uploadUrl")
        if not upload_url:
            sys.exit("Error: Failed to create OneDrive upload session.")
        chunk_size = 5 * 1024 * 1024  # 5 MiB (multiple of 320 KiB)
        total = len(data)
        resp = {}
        for start in range(0, total, chunk_size):
            end = min(start + chunk_size, total) - 1
            chunk = data[start : end + 1]
            status, payload = http_request(
                upload_url,
                method="PUT",
                headers={
                    "Content-Length": str(len(chunk)),
                    "Content-Range": f"bytes {start}-{end}/{total}",
                },
                raw_body=chunk,
            )
            if status not in (200, 201, 202):
                sys.exit(f"Upload session chunk failed (HTTP {status}): {payload}")
            if isinstance(payload, dict) and payload.get("id"):
                resp = payload
    print(
        f"Uploaded '{resp.get('name', src.name)}' ({format_bytes(resp.get('size', len(data)))}) "
        f"ID: {resp.get('id', '')}"
    )


def cmd_drive_mkdir(args: argparse.Namespace) -> None:
    if args.parent_id:
        path = f"/me/drive/items/{urllib.parse.quote(args.parent_id, safe='')}/children"
    elif args.path:
        enc = encode_drive_path(args.path)
        path = f"/me/drive/root:/{enc}:/children"
    else:
        path = "/me/drive/root/children"

    payload = {
        "name": args.name,
        "folder": {},
        "@microsoft.graph.conflictBehavior": "fail",
    }
    resp = graph_request(args.account, path, method="POST", json_body=payload)
    print(f"Created OneDrive folder '{resp.get('name')}' (ID: {resp.get('id')})")


def cmd_drive_move(args: argparse.Namespace) -> None:
    body: dict[str, Any] = {}
    if args.new_name:
        body["name"] = args.new_name
    if args.parent_id:
        body["parentReference"] = {"id": args.parent_id}
    if not body:
        sys.exit("Error: Specify --new-name and/or --parent-id.")
    resp = graph_request(
        args.account,
        f"/me/drive/items/{urllib.parse.quote(args.id, safe='')}",
        method="PATCH",
        json_body=body,
    )
    print(f"Updated OneDrive item '{resp.get('name')}' (ID: {resp.get('id')})")


def cmd_drive_delete(args: argparse.Namespace) -> None:
    graph_request(
        args.account,
        f"/me/drive/items/{urllib.parse.quote(args.id, safe='')}",
        method="DELETE",
    )
    print(f"Moved OneDrive item '{args.id}' to Recycle Bin.")


# --- CLI Parser ---


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Personal Microsoft Graph CLI (Outlook.com, Hotmail.com, OneDrive.com)"
    )
    sub = p.add_subparsers(dest="cmd", required=True)

    # init
    p_init = sub.add_parser("init", help="Save Microsoft Entra Application (client) ID")
    p_init.add_argument("--client-id", required=True)
    p_init.add_argument("--tenant", default=DEFAULT_TENANT)
    p_init.add_argument("--scopes", default=None, help="Optional space-separated OAuth scopes")
    p_init.set_defaults(func=cmd_init)

    # auth
    p_auth = sub.add_parser("auth", help="Authenticate a personal Microsoft account")
    auth_sub = p_auth.add_subparsers(dest="auth_cmd", required=True)
    p_as = auth_sub.add_parser("start", help="Start OAuth 2.0 Device Code login")
    p_as.add_argument("--alias", default=None, help="Friendly alias (e.g., personal1)")
    p_as.set_defaults(func=cmd_auth_start)
    p_ac = auth_sub.add_parser("complete", help="Complete pending Device Code login")
    p_ac.add_argument("--timeout", type=int, default=15, help="Max seconds to poll")
    p_ac.set_defaults(func=cmd_auth_complete)

    # accounts
    p_acc = sub.add_parser("accounts", help="List connected personal Microsoft accounts")
    p_acc.set_defaults(func=cmd_accounts)

    # mail
    p_mail = sub.add_parser("mail", help="Outlook.com / Hotmail.com mail operations")
    m_sub = p_mail.add_subparsers(dest="mail_cmd", required=True)

    pm_f = m_sub.add_parser("folders", help="List mail folders and unread counts")
    pm_f.add_argument("--account", default=None)
    pm_f.add_argument("--json", action="store_true")
    pm_f.set_defaults(func=cmd_mail_folders)

    pm_l = m_sub.add_parser("list", help="List or search messages")
    pm_l.add_argument("--account", default=None)
    pm_l.add_argument("--folder", default="inbox")
    pm_l.add_argument("--top", type=int, default=50)
    pm_l.add_argument("--unread", action="store_true")
    pm_l.add_argument("--focused", action="store_true")
    pm_l.add_argument("--other", action="store_true")
    pm_l.add_argument("--search", default=None)
    pm_l.add_argument("--filter", default=None)
    pm_l.add_argument("--fetch-all", action="store_true", help="Paginate before client-side sort")
    pm_l.add_argument("--max-fetch", type=int, default=500)
    pm_l.add_argument("--json", action="store_true")
    pm_l.set_defaults(func=cmd_mail_list)

    pm_r = m_sub.add_parser("read", help="Read full plain-text message body")
    pm_r.add_argument("--account", default=None)
    pm_r.add_argument("message_id")
    pm_r.add_argument("--json", action="store_true")
    pm_r.set_defaults(func=cmd_mail_read)

    pm_m = m_sub.add_parser("move", help="Move messages to archive, deleteditems, or folder ID")
    pm_m.add_argument("--account", default=None)
    pm_m.add_argument("--dest", required=True)
    pm_m.add_argument("message_ids", nargs="+")
    pm_m.set_defaults(func=cmd_mail_move)

    pm_mr = m_sub.add_parser("mark-read", help="Mark messages as read")
    pm_mr.add_argument("--account", default=None)
    pm_mr.add_argument("message_ids", nargs="+")
    pm_mr.set_defaults(func=lambda a: cmd_mail_mark(a, True))

    pm_mu = m_sub.add_parser("mark-unread", help="Mark messages as unread")
    pm_mu.add_argument("--account", default=None)
    pm_mu.add_argument("message_ids", nargs="+")
    pm_mu.set_defaults(func=lambda a: cmd_mail_mark(a, False))

    pm_d = m_sub.add_parser("delete", help="Move messages to Deleted Items")
    pm_d.add_argument("--account", default=None)
    pm_d.add_argument("message_ids", nargs="+")
    pm_d.set_defaults(func=cmd_mail_delete)

    pm_cf = m_sub.add_parser("create-folder", help="Create a mail folder")
    pm_cf.add_argument("--account", default=None)
    pm_cf.add_argument("--parent", default=None)
    pm_cf.add_argument("name")
    pm_cf.set_defaults(func=cmd_mail_create_folder)

    pm_cd = m_sub.add_parser("create-draft", help="Create an email draft")
    pm_cd.add_argument("--account", default=None)
    pm_cd.add_argument("--to", required=True)
    pm_cd.add_argument("--subject", required=True)
    pm_cd.add_argument("--body", default="")
    pm_cd.add_argument("--body-file", default=None)
    pm_cd.set_defaults(func=cmd_mail_create_draft)

    # calendar
    p_cal = sub.add_parser("calendar", help="Outlook.com / Hotmail.com calendar operations")
    c_sub = p_cal.add_subparsers(dest="cal_cmd", required=True)

    pc_l = c_sub.add_parser("list", help="List calendars")
    pc_l.add_argument("--account", default=None)
    pc_l.add_argument("--json", action="store_true")
    pc_l.set_defaults(func=cmd_cal_list)

    pc_e = c_sub.add_parser("events", help="List upcoming calendar events")
    pc_e.add_argument("--account", default=None)
    pc_e.add_argument("--days", type=int, default=7)
    pc_e.add_argument("--top", type=int, default=30)
    pc_e.add_argument("--timezone", default=None, help="e.g. America/Los_Angeles")
    pc_e.add_argument("--json", action="store_true")
    pc_e.set_defaults(func=cmd_cal_events)

    pc_c = c_sub.add_parser("create", help="Create a calendar event")
    pc_c.add_argument("--account", default=None)
    pc_c.add_argument("--subject", required=True)
    pc_c.add_argument("--start", required=True, help="ISO-8601 start, e.g. 2026-06-01T10:00:00")
    pc_c.add_argument("--end", required=True, help="ISO-8601 end, e.g. 2026-06-01T11:00:00")
    pc_c.add_argument("--timezone", default="UTC")
    pc_c.add_argument("--location", default=None)
    pc_c.add_argument("--body", default=None)
    pc_c.set_defaults(func=cmd_cal_create)

    # drive (OneDrive)
    p_drv = sub.add_parser("drive", help="OneDrive.com personal file operations")
    d_sub = p_drv.add_subparsers(dest="drive_cmd", required=True)

    pd_i = d_sub.add_parser("info", help="Show OneDrive info and storage quota")
    pd_i.add_argument("--account", default=None)
    pd_i.add_argument("--json", action="store_true")
    pd_i.set_defaults(func=cmd_drive_info)

    pd_ls = d_sub.add_parser("ls", help="List files and folders in OneDrive")
    pd_ls.add_argument("--account", default=None)
    pd_ls.add_argument("--path", default=None, help="Folder path relative to root")
    pd_ls.add_argument("--id", default=None, help="Folder item ID")
    pd_ls.add_argument("--top", type=int, default=50)
    pd_ls.add_argument("--json", action="store_true")
    pd_ls.set_defaults(func=cmd_drive_ls)

    pd_s = d_sub.add_parser("search", help="Search files across OneDrive")
    pd_s.add_argument("--account", default=None)
    pd_s.add_argument("query")
    pd_s.add_argument("--top", type=int, default=25)
    pd_s.add_argument("--json", action="store_true")
    pd_s.set_defaults(func=cmd_drive_search)

    pd_dl = d_sub.add_parser("download", help="Download a OneDrive file")
    pd_dl.add_argument("--account", default=None)
    pd_dl.add_argument("--path", default=None)
    pd_dl.add_argument("--id", default=None)
    pd_dl.add_argument("--out", required=True)
    pd_dl.set_defaults(func=cmd_drive_download)

    pd_w = d_sub.add_parser("walk", help="Recursively inventory OneDrive files (with hashes and photo EXIF)")
    pd_w.add_argument("--account", default=None)
    pd_w.add_argument("--path", default=None, help="Starting folder path relative to root")
    pd_w.add_argument("--id", default=None, help="Starting folder item ID")
    pd_w.add_argument("--photos-only", action="store_true", help="Only include image/photo files")
    pd_w.add_argument("--max-items", type=int, default=0, help="Stop after N items (0 = unlimited)")
    pd_w.add_argument("--json", action="store_true")
    pd_w.set_defaults(func=cmd_drive_walk)

    pd_ul = d_sub.add_parser("upload", help="Upload a local file (auto-chunks > 4 MB) to OneDrive")
    pd_ul.add_argument("--account", default=None)
    pd_ul.add_argument("--file", required=True)
    pd_ul.add_argument("--dest", required=True, help="Destination path relative to OneDrive root")
    pd_ul.set_defaults(func=cmd_drive_upload)

    pd_mk = d_sub.add_parser("mkdir", help="Create a folder in OneDrive")
    pd_mk.add_argument("--account", default=None)
    pd_mk.add_argument("--path", default=None, help="Parent folder path relative to root")
    pd_mk.add_argument("--parent-id", default=None)
    pd_mk.add_argument("--name", required=True)
    pd_mk.set_defaults(func=cmd_drive_mkdir)

    pd_mv = d_sub.add_parser("move", help="Rename or move a OneDrive item")
    pd_mv.add_argument("--account", default=None)
    pd_mv.add_argument("--id", required=True)
    pd_mv.add_argument("--new-name", default=None)
    pd_mv.add_argument("--parent-id", default=None)
    pd_mv.set_defaults(func=cmd_drive_move)

    pd_del = d_sub.add_parser("delete", help="Move a OneDrive item to Recycle Bin")
    pd_del.add_argument("--account", default=None)
    pd_del.add_argument("--id", required=True)
    pd_del.set_defaults(func=cmd_drive_delete)

    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
