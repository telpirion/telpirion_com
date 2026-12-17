---
name: agent-bus
description: >-
  Reads and sends Markdown handoff messages between two AI agent workstations
  through a private Google Drive folder (My Drive/agent-bus/) using the Google
  Drive (gdrive) plugin CLI. Use when the user asks to check or read messages
  from another machine, send or drop context for another agent session, list
  pending agent-bus notes, or archive processed messages. Also triggered by the
  /agent-bus slash command (check, read, send, outbox, status, archive, audit).
license: Apache-2.0
metadata:
  category: workflows
  tags: "handoff, multi-machine, google-drive, markdown, automation"
  author: Eric Schmidt (@telpirion)
  version: "1.0.0"
  updated: "2026-12-17"
  catalog: https://telpirion.com/skills
---

# Agent Bus (Two-Machine Google Drive Handoff)

> **Setup note:** Replace the placeholder account email, machine labels
> (`machine-a` / `machine-b`), and Google Drive folder IDs below with your own
> private folder IDs before installing. Keep the folder private to your own
> account.

Passes Markdown context between two workstations via a private Google Drive
folder (`My Drive/agent-bus/`) using the `gdrive` plugin CLI (no Google Drive
for Desktop mount required).

## Slash Command Shorthand (`/agent-bus`)

When invoked via `/agent-bus`, treat any trailing text as the action below and
execute it directly without extra confirmation (except when archiving is
ambiguous or a payload looks like it contains secrets or policy-restricted
code):

| Command | Action |
| :--- | :--- |
| `/agent-bus` or `/agent-bus check` (or `inbox`, `ls`) | List pending `.md` notes in `inbox/` (`to-machine-a/`), newest first. |
| `/agent-bus read [newest\|<filter>]` | Download to scratch and summarize the newest `.md` in `inbox/` (or the one matching `<filter>`). |
| `/agent-bus send <message>` (or `ask`, `tell`) | Write a brief UTC-stamped Markdown note (with frontmatter) from `<message>`, verify no disallowed content, and upload to `outbox/` (`to-machine-b/`). |
| `/agent-bus outbox` | List pending `.md` notes in `outbox/`, newest first. |
| `/agent-bus status` | List pending `.md` notes in both `inbox/` and `outbox/`. |
| `/agent-bus archive <filter>` | Move the matching `.md` note from `inbox/` (or `outbox/`) into `archive/`. Ask before moving if more than one file matches. |
| `/agent-bus audit` | Run `gdrive readonly audit-permissions` on the `agent-bus/` root folder. |

If the trailing text does not start with a keyword above, map it to the matching
workflow (ask briefly before uploading or archiving if intent is ambiguous).

## Drive Folder IDs & Account

Create a private `agent-bus/` folder in Google Drive containing three
subfolders: `to-machine-a/`, `to-machine-b/`, and `archive/` (swap inbox/outbox
when installing on the second machine).

- **Account:** `<your-email@example.com>` (prefix `gdrive` with
  `AGY_ACCOUNT=<account-name>` if multiple Drive accounts are connected; check
  your plugin accounts list if unsure).
- **Root (`My Drive/agent-bus/`):** `<ROOT_FOLDER_ID>`
- **Inbox (`to-machine-a/`, from remote workstation):** `<INBOX_FOLDER_ID>`
- **Outbox (`to-machine-b/`, to remote workstation):** `<OUTBOX_FOLDER_ID>`
- **Archive (`archive/`):** `<ARCHIVE_FOLDER_ID>`

*(If you also mount Google Drive locally via Google Drive for Desktop, the same
folders and filename conventions apply.)*

## Rules

- **No secrets or policy-restricted code:** Keep credentials, API keys,
  confidential or restricted data, and any proprietary source code disallowed by
  your organization's AI policy out of `agent-bus`. Alert the user if any
  information is blocked due to policy.
- **Keep private:** Never share `agent-bus/` or files inside it (never run
  `gdrive mutate share`).
- **Markdown only:** Read only `.md` files (skip `.gdoc` stubs, native Google
  Docs, or other formats unless explicitly asked).
- **Archive on request:** Do not move, rename, trash, or delete messages
  automatically after reading unless the user explicitly asks to archive or
  clear them.
- **Use bare `gdrive` namespaces:** Always call bare `gdrive` (never a helper
  script path). Use `gdrive readonly ...` for reading and only run
  `gdrive mutate ...` when the user asks to send or archive a message.

## Workflows

### 1. Check or Read Incoming Messages

1. List files in your inbox folder:

   ```bash
   gdrive readonly ls <INBOX_FOLDER_ID> --max 50 --json
   ```

2. Keep only `.md` files (skip native Google Docs / `.gdoc` stubs) and sort
   reverse-lexicographically by `name` (newest first; filenames start with
   `YYYYMMDD-HHMMZ-`).
3. If the user mentions a message was just sent and it does not appear yet,
   check once more after a moment.
4. Download the requested file (or the newest `.md` file if unspecified) into a
   private scratch path (such as `<artifact-dir>/scratch/<filename>`, rather
   than a project workspace or shared temp directory):

   ```bash
   gdrive readonly download <FILE_ID> --out <scratch>/<filename>
   ```

5. Read the downloaded file and summarize or apply it as requested without
   modifying or archiving the Drive copy.

### 2. Send a Message to the Other Machine

1. Verify the payload contains no secrets, credentials, confidential/restricted
   data, or disallowed proprietary code.
2. Write a complete UTF-8 Markdown file locally in a scratch path named
   `YYYYMMDD-HHMMZ-<slug>.md` using UTC time and a short lowercase hyphenated
   slug, with this frontmatter:

   ```markdown
   ---
   from: machine-a
   to: machine-b
   created: YYYY-MM-DDTHH:MM:SSZ
   topic: <short title>
   ---

   <Markdown content>
   ```

3. Upload it as raw `text/markdown` into your outbox folder:

   ```bash
   gdrive mutate upload <scratch>/YYYYMMDD-HHMMZ-<slug>.md --mime-type text/markdown --parent <OUTBOX_FOLDER_ID>
   ```

4. Report the exact filename (and Drive file ID, if returned) uploaded to your
   outbox folder.

### 3. Archive a Processed Message

Only when the user explicitly asks to archive a message, move the `.md` file
from inbox (or outbox) into `archive/` instead of deleting or trashing it:

```bash
gdrive mutate mv <FILE_ID> <ARCHIVE_FOLDER_ID>
```

Confirm the file moved cleanly into `My Drive/agent-bus/archive/`.

### 4. Troubleshooting

- **Missing folder ID:** Search for the root folder and inspect its children:

  ```bash
  gdrive readonly search --name-exact agent-bus --json
  gdrive readonly ls <ROOT_FOLDER_ID> --max 50 --json
  ```

- **CLI setup or auth prompts:** Follow your agent's `gdrive` plugin skill for
  sign-in and permission grants, and never search the filesystem for
  credentials.
- **Privacy check:** Confirm nothing under `agent-bus/` is shared with:

  ```bash
  gdrive readonly audit-permissions <ROOT_FOLDER_ID>
  ```
