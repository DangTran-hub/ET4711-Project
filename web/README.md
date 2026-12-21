# Field Service – Dispatcher Web

Run `npm ci` in both `server/` and `web/` before the first test. The commands below use PowerShell from the repository root.

## Firebase Cloud from localhost

1. In a Firebase test project, enable Email/Password authentication, create the default Firestore database and ensure the project's [Firestore rules](../firebase/firestore.rules) are deployed.
2. Register a web app in Firebase Project settings. Set these values in your private `web/.env.local` and restart Vite. Use the web API key only. Anything prefixed with `VITE_` is public.

```dotenv
VITE_FIREBASE_PROJECT_ID=et4711-project
VITE_FIREBASE_API_KEY=your-web-api-key
```

3. To create a new test dispatcher, use a fresh terminal with [Application Default Credentials](https://firebase.google.com/docs/admin/setup#initialize_the_sdk_in_non-google_environments) authorized to manage Firebase Auth users and write Firestore profiles. Keep credentials outside the repository. Replace the project ID and email below. Skip this step for an existing active dispatcher.

```powershell
$env:GCLOUD_PROJECT = 'et4711-project'
$password = Read-Host 'New dispatcher password' -AsSecureString
try {
  $env:ET4711_NEW_USER_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
  node server/scripts/create-user.js dispatcher@example.test "Test Dispatcher" DISPATCHER --cloud
} finally {
  Remove-Item Env:ET4711_NEW_USER_PASSWORD -ErrorAction SilentlyContinue
}
```

4. In the terminal with your separately configured Application Default Credentials, run the following commands. The API uses the process environment. Firebase CLI login alone does not provide ADC. The server defaults to `et4711-project` and refuses demo projects and emulator hosts. The read-only check verifies Auth and Firestore access without creating tickets.

```powershell
npm --prefix server run check:cloud
npm --prefix server run dev
```

5. In another terminal run `npm --prefix web run dev`. Vite proxies `/api/v1` to `http://127.0.0.1:3000`. If the API uses another port, set `API_PROXY_TARGET` in the Vite terminal before startup. Production hosting needs the same path routed to Express.

6. Open the Vite URL, sign in as an active dispatcher and submit the form. Check the returned ID in the default Firestore database under `tickets/{ticketId}` and its `events` subcollection. The server writes both records in one transaction. An OPEN ticket becomes readable by its technician after assignment sets `assignedTo` to that technician's Firebase UID.

## Tests

Run `npm --prefix server test` for local validation and API contract tests. The separate concurrency integration test only runs in an isolated demo emulator environment. The running web app and API use Firebase Cloud.
