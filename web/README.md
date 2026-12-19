# Field Service – Dispatcher Web

Run `npm ci` and `npm run dev` from `web/` to open the blank React app.

## Future sign-in setup

These notes apply once the server provisioning script and dispatcher sign-in screen have been rebuilt.

Run the following commands from the repository root using PowerShell.

### Step 1 — Start Firebase emulators

```powershell
firebase emulators:start --only auth,firestore,storage --project demo-et4711
```

View local accounts and data in the [Emulator UI](http://127.0.0.1:4000).

### Step 2 — Provision a dispatcher account

Open a second terminal and set the local Firebase configuration.

```powershell
$env:GCLOUD_PROJECT = 'demo-et4711'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_STORAGE_EMULATOR_HOST = '127.0.0.1:9199'
```

Create the account using the server's provisioning script. Choose a demo password when prompted.

```powershell
$password = Read-Host 'Demo account password' -AsSecureString
try {
  $env:ET4711_NEW_USER_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
  node server/scripts/create-user.js dispatcher@example.test Dispatcher DISPATCHER
} finally {
  Remove-Item Env:ET4711_NEW_USER_PASSWORD -ErrorAction SilentlyContinue
}
```

The script creates a Firebase Auth account, assigns the `DISPATCHER` custom claim, and creates an active profile in Firestore. Account provisioning is handled by this script according to the [authorization design](../docs/05-permission.md).

### Step 3 — Start the web app

Open a third terminal.

```powershell
cd web
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173) and sign in with `dispatcher@example.test` and the password you chose.
