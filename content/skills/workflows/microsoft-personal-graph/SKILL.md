---
name: microsoft-personal-graph
description: >-
  Read, search, organize, and manage personal Microsoft accounts (Outlook.com,
  Hotmail.com, Live.com, and OneDrive.com) across multiple accounts via the
  Microsoft Graph API using OAuth 2.0 Device Code Flow with zero external Python
  dependencies. Use for personal Outlook/Hotmail email triage, Outlook calendar
  scheduling, and OneDrive personal file browsing, recursive photo inventory,
  search, upload, or download.
license: Apache-2.0
metadata:
  category: workflows
  tags: "microsoft-graph, outlook, hotmail, onedrive, oauth2, email, calendar"
  author: Eric Schmidt (@telpirion)
  version: "1.0.0"
  updated: "2026-12-22"
  catalog: https://telpirion.com/skills
---

# Microsoft Personal Graph (Outlook.com, Hotmail.com, OneDrive.com)

> **Setup note:** Register a free personal-account public-client app in
> Microsoft Entra ID first (see [Microsoft Entra Setup Guide](entra-setup.md))
> and replace `<APPLICATION_CLIENT_ID>` and `<SKILL_DIR>` below with your own
> values. Never commit `~/.config/microsoft-personal-graph/` or any OAuth token
> file to version control.

Access and manage one or more personal Microsoft accounts (`@outlook.com`,
`@hotmail.com`, `@live.com`, `@msn.com`) through the **Microsoft Graph REST API**
(`https://graph.microsoft.com/v1.0`) using OAuth 2.0 Device Code Flow against
the Microsoft `consumers` tenant.

> **Why Microsoft Graph:** The legacy Windows Live API (`apis.live.net`),
> Outlook REST API (`outlook.office.com/api`), and basic password authentication
> are retired. Always use Microsoft Graph (`graph.microsoft.com`) with OAuth 2.0
> delegated permissions.

## Local Storage & Security

- Configuration and OAuth tokens are stored locally in
  `~/.config/microsoft-personal-graph/` (override with `MS_GRAPH_CONFIG_DIR`),
  created with directory mode `0700` and file mode `0600`.
- **Never** print, log, or commit `tokens.json`, `pending_auth.json`, or any
  access/refresh token.
- No client secret or localhost redirect URI is required (public-client Device
  Code Flow).

## Network & Sandbox Note

Calls to `login.microsoftonline.com` and `graph.microsoft.com` require outbound
HTTPS and local access to `~/.config/microsoft-personal-graph/`. When operating
inside a restricted terminal sandbox, attempt commands normally first and
request elevation only for the specific CLI invocation that requires network or
config-directory access.

## One-Time Setup & Multi-Account Sign-In

Walk the user through [Microsoft Entra Setup Guide](entra-setup.md) to obtain an
**Application (client) ID** with `Mail.ReadWrite`, `Calendars.ReadWrite`, and
`Files.ReadWrite` delegated permissions.

Because interactive browser sign-in happens out-of-band, **always split login
into `auth start` and `auth complete`** so commands never time out waiting for
the user:

```bash
CLI="<SKILL_DIR>/scripts/msgraph_cli.py"

# 1. Save the Microsoft Entra Application (client) ID
python3 "$CLI" init --client-id "<APPLICATION_CLIENT_ID>"

# 2. Start Device Code Flow (returns verification URL and 8-char code immediately)
python3 "$CLI" auth start --alias personal1

# 3. Ask the user to open the URL, enter the code, and sign in.
#    Once they confirm, complete the exchange and persist tokens:
python3 "$CLI" auth complete

# 4. Repeat steps 2-3 with a new alias (e.g., personal2) for additional accounts.
#    Tip: Advise the user to use a private/incognito window or switch Microsoft
#    accounts when signing into a second personal account.
python3 "$CLI" accounts
```

## Mail Commands (Outlook.com / Hotmail.com)

### Read-Only Mail Inspection

```bash
# List mail folders with total and unread item counts
python3 "$CLI" mail folders --account personal1

# List messages in a folder (defaults to inbox)
python3 "$CLI" mail list --account personal1 --folder inbox --top 50
python3 "$CLI" mail list --account personal1 --folder inbox --focused --fetch-all --top 50
python3 "$CLI" mail list --account personal1 --folder inbox --other --unread --top 50
python3 "$CLI" mail list --account personal1 --search "invoice" --top 25

# Read full plain-text message body (uses Prefer: outlook.body-content-type="text")
python3 "$CLI" mail read --account personal1 "<MESSAGE_ID>"
```

### Mutating Mail Operations (Confirm With User First)

Always confirm scope and destination (`archive` vs. `deleteditems`) with the
user before modifying mailbox state. Bulk operations use Graph `/$batch` (20
operations per HTTP request).

```bash
# Move messages to Archive, Deleted Items, Junk Email, or a custom folder ID
python3 "$CLI" mail move --account personal1 --dest archive "<MSG_ID_1>" "<MSG_ID_2>"

# Mark messages read or unread
python3 "$CLI" mail mark-read --account personal1 "<MSG_ID_1>" "<MSG_ID_2>"
python3 "$CLI" mail mark-unread --account personal1 "<MSG_ID_1>"

# Soft-delete (moves to Deleted Items; never permanently purges)
python3 "$CLI" mail delete --account personal1 "<MSG_ID_1>"

# Create a mail folder or draft (safe: drafts do not send)
python3 "$CLI" mail create-folder --account personal1 "Receipts"
python3 "$CLI" mail create-draft --account personal1 \
  --to "recipient@example.com" --subject "Draft subject" --body "Draft text"
```

## Calendar Commands (Outlook.com / Hotmail.com)

```bash
# List calendars
python3 "$CLI" calendar list --account personal1

# List upcoming events (defaults to next 7 days)
python3 "$CLI" calendar events --account personal1 --days 14

# Create an event (ISO-8601 timestamps; confirm with user before creating)
python3 "$CLI" calendar create --account personal1 \
  --subject "Dentist appointment" \
  --start "2026-06-01T10:00:00" \
  --end "2026-06-01T11:00:00" \
  --timezone "America/Los_Angeles"
```

## OneDrive Commands (OneDrive.com Personal)

```bash
# Show drive metadata and storage quota
python3 "$CLI" drive info --account personal1

# List root or a specific folder path
python3 "$CLI" drive ls --account personal1
python3 "$CLI" drive ls --account personal1 --path "Documents/Taxes"

# Search files across OneDrive
python3 "$CLI" drive search --account personal1 "budget" --top 25

# Recursively inventory files or photos (includes sha256/quickXor hashes and EXIF takenDateTime)
python3 "$CLI" drive walk --account personal1 --path "Pictures" --photos-only --json

# Download a file by item ID or OneDrive path
python3 "$CLI" drive download --account personal1 --path "Documents/notes.md" --out ./notes.md
python3 "$CLI" drive download --account personal1 --id "<ITEM_ID>" --out ./file.pdf

# Upload a file (auto-uses resumable upload sessions for files > 4 MB; confirm before overwriting)
python3 "$CLI" drive upload --account personal1 --file ./local.jpg --dest "Pictures/local.jpg"

# Create a folder, move/rename, or move to Recycle Bin (confirm mutations first)
python3 "$CLI" drive mkdir --account personal1 --path "Documents" --name "Archive-2026"
python3 "$CLI" drive move --account personal1 --id "<ITEM_ID>" --new-name "renamed.pdf"
python3 "$CLI" drive delete --account personal1 --id "<ITEM_ID>"
```

## Known Microsoft Graph Gotchas

1. **`400 InefficientFilter` on Focused/Other mail:** Consumer mailboxes reject
   combining `$filter=inferenceClassification eq 'focused'` (or `'other'` /
   `isRead eq false`) with `$orderby=receivedDateTime desc`. The CLI omits
   `$orderby` when those filters are active and sorts results newest-first
   client-side. Pass `--fetch-all` so client-side sorting sees the newest
   messages rather than only the oldest page returned by Graph.
2. **Existing tokens missing OneDrive scope:** If an account was previously
   authenticated with only Mail and Calendar scopes, adding `Files.ReadWrite`
   later requires re-running `auth start` and `auth complete` for that alias so
   the user consents to the new scope.
3. **Entra app registration errors (`AADSTS700016`, `AccessTokenAcceptedVersion`,
   `AADSTS70002`):** See exact one-step fixes in
   [Microsoft Entra Setup Guide](entra-setup.md).

## Safety Guidelines

- Confirm with the user before moving, archiving, deleting, creating calendar
  events, uploading/overwriting OneDrive files, or deleting OneDrive items.
- Prefer moving bulk email clutter to `archive` (reversible) unless the user
  explicitly requests `deleteditems`.
- Never send outbound emails without explicit confirmation of recipient,
  subject, and body; default to `mail create-draft` when uncertain.
