# Field Service – Dispatcher Web

Run `npm ci` in both `server/` and `web/` before the first test. The commands below use PowerShell from the repository root.

## Firebase Cloud from localhost

1. In a Firebase test project, enable Email/Password authentication, create the default Firestore database and ensure the project's [Firestore rules](../firebase/firestore.rules) are deployed.
2. Register a web app in Firebase Project settings. Set these values in your private `web/.env.local` and restart Vite. Use the web API key only. Anything prefixed with `VITE_` is public.

```dotenv
VITE_USE_FIREBASE_EMULATORS=false
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_API_KEY=your-web-api-key
```

3. To create a new test dispatcher, use a fresh terminal with [Application Default Credentials](https://firebase.google.com/docs/admin/setup#initialize_the_sdk_in_non-google_environments) authorized to manage Firebase Auth users and write Firestore profiles. Keep credentials outside the repository. Replace the project ID and email below. Skip this step for an existing active dispatcher.

```powershell
$env:GCLOUD_PROJECT = 'your-project-id'
$password = Read-Host 'New dispatcher password' -AsSecureString
try {
  $env:ET4711_NEW_USER_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
  node server/scripts/create-user.js dispatcher@example.test "Test Dispatcher" DISPATCHER --cloud
} finally {
  Remove-Item Env:ET4711_NEW_USER_PASSWORD -ErrorAction SilentlyContinue
}
```

4. In a separate terminal run `npm --prefix web run dev`. Open the localhost URL printed by Vite and sign in. The session ends on reload.

The switch applies at Vite startup or build time. Set it to `true` for emulators. Omitting it selects emulators in development and cloud for production builds. The server script selects its target independently and requires `--cloud` for live writes.

## Local emulators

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
