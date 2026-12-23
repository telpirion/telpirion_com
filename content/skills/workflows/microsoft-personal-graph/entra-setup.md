# Microsoft Entra Setup Guide (Personal Accounts)

Register a free public-client application in Microsoft Entra ID so the CLI can
authenticate personal Outlook.com, Hotmail.com, Live.com, and OneDrive.com
accounts via OAuth 2.0 Device Code Flow.

See [SKILL.md](SKILL.md) for CLI usage and workflow recipes.

## Step 1: Register the Application

1. Open [Azure App Registrations](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
   (or [entra.microsoft.com](https://entra.microsoft.com/) → **App registrations**).
2. Click **+ New registration**:
   - **Name:** Any descriptive label (for example, `Personal Graph CLI`).
   - **Supported account types:** Choose **Personal Microsoft accounts only**
     *(or **Accounts in any organizational directory and personal Microsoft
     accounts**)*.
   - **Redirect URI:** Leave blank (Device Code Flow does not use a redirect
     URI).
3. Click **Register**.
4. From the app's **Overview** page (Essentials section), copy the
   **Application (client) ID** (UUID format). Ignore **Object ID** and
   **Directory (tenant) ID**.

## Step 2: Enable Public Client Flows

Device Code Flow is a public-client flow and requires no client secret.

1. In the left sidebar, open **Authentication**.
2. Scroll to **Advanced settings → Allow public client flows**.
3. Set **Enable the following mobile and desktop flows** to **Yes**.
4. Click **Save**.

## Step 3: Add Delegated Microsoft Graph Permissions

1. Open **API permissions → Add a permission → Microsoft Graph → Delegated permissions**.
2. Add the scopes needed for your workflows:

| Scope | Capability |
| :--- | :--- |
| `User.Read` | Read signed-in profile and email address |
| `offline_access` | Issue refresh tokens for long-lived access |
| `Mail.ReadWrite` | Read, search, organize, draft, and move Outlook/Hotmail messages |
| `Calendars.ReadWrite` | Read and create Outlook/Hotmail calendar events |
| `Files.ReadWrite` | Browse, search, upload, download, and organize OneDrive personal files |

3. Click **Add permissions**. Personal Microsoft accounts do not require tenant
   admin consent; each user grants consent interactively during Device Code
   sign-in.

### Alternative: Add `Files.ReadWrite` via Manifest JSON

In **Manage → Manifest**, inside `"requiredResourceAccess"` under the Microsoft
Graph entry (`"resourceAppId": "00000003-0000-0000-c000-000000000000"`), append
the `Files.ReadWrite` delegated scope entry to `"resourceAccess"` and click
**Save**:

```json
{
  "id": "5c28f0bf-8a70-41f1-8ab2-9032436ddb65",
  "type": "Scope"
}
```

## Step 4: Initialize and Connect Accounts

```bash
CLI="<SKILL_DIR>/scripts/msgraph_cli.py"
python3 "$CLI" init --client-id "<APPLICATION_CLIENT_ID>"
python3 "$CLI" auth start --alias personal1
# Visit https://www.microsoft.com/link, enter the printed code, and approve
python3 "$CLI" auth complete
```

Repeat `auth start --alias personal2` and `auth complete` to connect additional
personal Microsoft accounts.

## Troubleshooting Common Errors

| Error | Cause | Fix |
| :--- | :--- | :--- |
| **`AADSTS700016`** (`not found in directory '9188040d-6c67-4c5b-b112-36a304b66dad'`) | `9188040d-...` is Microsoft's consumer tenant; the app was registered as single-tenant (`AzureADMyOrg`). | Open **Manage → Manifest**, set `"signInAudience": "PersonalMicrosoftAccount"` (or `"AzureADandPersonalMicrosoftAccount"`), set token version to `2` (see next row), and **Save**. |
| **`Unable to change signInAudience ... Application must accept Access Token Version 2`** (`AccessTokenAcceptedVersion`) | Personal accounts require v2 access tokens. | In **Manifest**, set `"api": { "requestedAccessTokenVersion": 2 }` (Microsoft Graph manifest tab) or `"accessTokenAcceptedVersion": 2` (legacy AAD manifest tab) alongside `signInAudience`, then **Save**. |
| **`AADSTS70002`** (`The client application must be marked as 'mobile.'`) | Public client flows are disabled on the app registration. | Go to **Authentication → Allow public client flows → Yes → Save** (or set `"isFallbackPublicClient": true` in **Manifest**). |
| **`403 AccessDenied` on OneDrive or Calendar** | Token was granted before adding `Files.ReadWrite` or `Calendars.ReadWrite`. | Ensure the delegated permission is added in Azure, then re-run `auth start --alias <name>` and `auth complete` to consent to the updated scopes. |
| **Second account signs into first account automatically** | Browser reused the active Microsoft session cookie. | Open `https://www.microsoft.com/link` in a private/incognito window or sign out of the first Microsoft account first. |
