# TrạmLink · ET4711 Field Service

TrạmLink helps a dispatcher send a technician to a maintenance site and review the completed work. A technician can check in and record evidence where coverage is poor. The phone queues work locally and sends it when connectivity returns. GPS checks and in-app photos help the dispatcher assess whether the work happened at the assigned site.

[Open the dispatcher website](https://et4711-project.web.app/) · [Download Android APK](https://et4711-project.web.app/downloads/TramLink.apk) · [Show download QR code](https://et4711-project.web.app/downloads/TramLink.svg)

**Android 1.0.0** · Android 7.0+ · 133 MB · [Installation instructions](#5-publish-and-install-the-apk)

SHA-256 for the original 1.0.0 APK is `84b8d7ebed7f5ab1cd534ab5aed1395f413dfae6ffcb3a90ae89f71a14a20f89`.

[Use the apps](#use-the-apps) · [Run locally](#run-locally) · [Deploy](#deploy) · [Test a release](#test-a-release)

## Use the apps

| Role | Where to sign in | What to do |
| --- | --- | --- |
| Dispatcher | Website | Create a ticket, choose the site on the map, set the deadline and assign an on-duty technician. Review the report and approve it or explain what needs rework. |
| Technician | Android APK | Sign in online, start a shift and open the assigned job. Allow location and camera access. Enable notifications for assignments and rework. |

1. **Dispatch.** Enter the device name and fault description. The default deadline is 120 minutes. If a notification is missed, open the job list while online.
2. **Check in.** At the site, wait for a GPS fix within 100 m of the ticket location with reported accuracy of 50 m or better. Start work. The API repeats the distance check when it receives the request.
3. **Document the work.** Take 1–5 photos each for `BEFORE` and `AFTER` with the in-app camera. Add notes about the repair or materials and submit. If offline, keep the app installed and its data intact. Reopen it online and check the queue until the report reaches review.
4. **Review.** Compare photos, times, locations and flags. Approval locks the ticket. Rejection requires a reason and allows another submission. Dispatchers can also start a private text conversation with a technician.

```text
OPEN → ASSIGNED → IN_PROGRESS → PENDING_REVIEW → APPROVED
  ↓                                  ↓     ↑
ARCHIVED                          REJECTED ┘
```

Only an unassigned `OPEN` ticket can be archived. Load jobs before leaving coverage. New assignments require connectivity, and Android may stop synchronization when the app is closed. The mobile app uses in-memory authentication, so a fresh launch may require another online sign-in. The design includes optional signatures, but the current mobile submission flow supports photos and notes.

## Repository

| Path | Responsibility |
| --- | --- |
| [web/](web/) | React and Vite dispatcher dashboard with Leaflet maps |
| [mobile/](mobile/) | React Native, Expo SDK 58, Android camera and GPS, SQLite sync queue |
| [server/](server/) | Express API under `/api/v1`, Firebase Admin SDK, permissions, ticket transitions, evidence verification and FCM |
| [firebase/](firebase/) | Firestore indexes, Firestore and Storage rules, emulator tests |
| [docs/](docs/) | [Scenarios and settings](docs/01-overview.md), [data](docs/02-data-model.md), [lifecycle](docs/03-ticket-lifecycle.md), [API](docs/04-api-contract.md), [access](docs/05-permission.md), [offline protocol](docs/06-offline-sync.md) |

Both clients use Firebase Authentication and read Firestore under security rules. The phone uploads photos to Storage. Express verifies the caller and handles ticket changes and report acceptance. Keep Firebase Admin credentials on the server side.

## Run locally

Use Node.js 24 LTS, npm, Git, PowerShell, the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) and an Android phone. Run commands from the repository root unless shown otherwise.

```powershell
npm --prefix server ci
npm --prefix web ci
npm --prefix mobile ci
npm --prefix firebase ci
```

### Prepare Firebase

The full API requires **Firebase Cloud**, even on localhost. Use a separate test project for sample tickets. For a new project, complete the Firebase setup and rules steps under [Deploy](#deploy) first. The isolated [chat demo](docs/01-overview.md#local-demo) uses emulators and skips the API.

Register a Firebase **web app**. Copy its client settings into the following local files. Replace angle-bracket values throughout this guide. Keep local files out of Git. Values prefixed with `VITE_` and `EXPO_PUBLIC_` are visible to users.

**`web/.env.local`**

```dotenv
VITE_FIREBASE_PROJECT_ID=<project-id>
VITE_FIREBASE_API_KEY=<web-api-key>
VITE_FIREBASE_STORAGE_BUCKET=<bucket-name-without-gs-prefix>
```

**`mobile/.env.local`**

```dotenv
EXPO_PUBLIC_FIREBASE_PROJECT_ID=<project-id>
EXPO_PUBLIC_FIREBASE_API_KEY=<web-api-key>
EXPO_PUBLIC_FIREBASE_APP_ID=<firebase-web-app-id>
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=<bucket-name-without-gs-prefix>
EXPO_PUBLIC_API_URL=https://<cloud-run-host>
```

For LAN development only, omit `EXPO_PUBLIC_API_URL` to let the development client infer port 3000 from Expo's private IPv4 address. Use the hosted HTTPS API for mobile data or a standalone APK.

### Start the services

In the API terminal, use [Application Default Credentials](https://firebase.google.com/docs/admin/setup) authorized for the selected project. For example, use a service account you have permission to impersonate. Clear any Auth and Firestore emulator variables first.

```powershell
$env:GCLOUD_PROJECT = '<project-id>'
$env:FIREBASE_STORAGE_BUCKET = '<bucket-name>'
gcloud auth login
gcloud auth application-default login --impersonate-service-account="<authorized-account-email>"
npm --prefix server run check:cloud
npm --prefix server run dev
```

Open `http://localhost:3000/health`. In another terminal run `npm --prefix web run dev` and open the printed URL. Vite proxies `/api/v1` to port 3000. Use `API_PROXY_TARGET` in the web terminal to override it.

For local Android development, install Android Studio, configure the SDK and connect a phone with USB debugging enabled. From `mobile/`, run `npx expo run:android` for the initial native build, then `npx expo start --dev-client` for later JavaScript sessions. Use a physical device with the Firebase Android configuration described below for push tests. Expo Go skips device registration.

### Create the first accounts

With the same project and authorized credentials as the API, run this once from the root in a separate terminal.

```powershell
$env:GCLOUD_PROJECT = '<project-id>'
node server/scripts/invite-dispatcher.js --cloud
```

Share the single-use code privately. The dispatcher has 24 hours to register on the website. An active dispatcher can then create a technician on the web and share the credentials privately. Creating only a Firebase Auth user leaves the role claim and active profile missing.

## Deploy

The live deployment uses Firebase project `et4711-project`, [Cloud Run in Singapore](https://tramlink-api-olxtscbnha-as.a.run.app/health) and Firebase Hosting. The Android build uses the Hosting URL as its API base. Hosting forwards `/api/v1/**` to Cloud Run. The instructions below also cover setting up a separate project.

| Share with | Address after deployment |
| --- | --- |
| Dispatchers | `https://<project-id>.web.app/` |
| Technicians | `https://<project-id>.web.app/downloads/TramLink.apk` |

The download is public. Access to work data still requires an active account. Use private distribution if the installer itself must be restricted.

### 1. Set up the cloud project

In the [Firebase console](https://console.firebase.google.com/), select the intended project. Enable [Blaze billing](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024), set budget alerts, enable Email/Password authentication, create the default Firestore database and provision the default Storage bucket. The repository specifies `asia-southeast1` for Firestore. Confirm the actual bucket name. Budget alerts do not cap spending.

Register the web app and configure both clients as above. Register an Android app in the same project using **`com.et4711.fieldservice.dev`**, the package in [mobile/app.config.js](mobile/app.config.js). If choosing a permanent package name, change it there before registration and the first distributed build. Keep that identity for updates.

Use an authorized deployment account. Keep these PowerShell variables in the same session through deployment.

```powershell
$project = '<project-id>'
$bucket = '<bucket-name>'
$region = 'asia-southeast1'
$site = "https://$project.web.app"
$account = "tramlink-api@$project.iam.gserviceaccount.com"
gcloud auth login
npx -y firebase-tools@latest login
npx -y firebase-tools@latest projects:list
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com fcm.googleapis.com --project $project
```

Run the rules tests with Java 21 installed. Review changes to existing live rules and indexes before deploying. Wait for indexes to finish building.

```powershell
npx -y firebase-tools@latest emulators:exec --project demo-et4711 --only "firestore,storage" "npm --prefix firebase test"
npx -y firebase-tools@latest deploy --project $project --only "firestore:rules,firestore:indexes,storage"
```

### 2. Deploy Express to Cloud Run

Create a dedicated runtime identity once. These predefined roles cover database operations, account provisioning, push delivery and read access to the evidence bucket. Review them against your project's IAM policies. The build identity separately needs [Cloud Run Builder permissions](https://cloud.google.com/run/docs/deploying-source-code).

```powershell
gcloud iam service-accounts create tramlink-api --project $project
foreach ($role in 'roles/datastore.user','roles/firebaseauth.admin','roles/firebasecloudmessaging.admin') {
  gcloud projects add-iam-policy-binding $project --member="serviceAccount:$account" --role=$role
}
gcloud storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$account" --role=roles/storage.objectViewer
```

For a new project using the default Compute Engine build account, an IAM administrator can grant the builder role as follows. If Cloud Build uses a custom account, grant the role to that account instead. The deployer also needs permission to act as the runtime account.

```powershell
$number = gcloud projects describe $project --format="value(projectNumber)"
gcloud projects add-iam-policy-binding $project --member="serviceAccount:$number-compute@developer.gserviceaccount.com" --role=roles/run.builder
```

Deploy a clean copy of the reviewed, committed server source. The following commands use Git HEAD and omit local files. Cloud Run supplies `PORT` and credentials. The public endpoint lets clients reach Express, which validates Firebase tokens on protected routes.

```powershell
$stage = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
git archive --format=zip -o "$stage/api.zip" HEAD:server index.js package.json package-lock.json src
Expand-Archive "$stage/api.zip" -DestinationPath "$stage/api"
gcloud run deploy tramlink-api --source "$stage/api" --project $project --region $region --service-account $account --allow-unauthenticated --set-env-vars "GCLOUD_PROJECT=$project,FIREBASE_STORAGE_BUCKET=$bucket,WEB_ORIGIN=$site"
$api = gcloud run services describe tramlink-api --project $project --region $region --format="value(status.url)"
Invoke-RestMethod "$api/health"
```

Expect `status` to equal `OK`. Save the HTTPS value of `$api` for EAS. Health only checks that Express is running. Test an authenticated operation after deploying the website.

### 3. Publish the dispatcher website

The [firebase.json](firebase.json) file includes this Hosting configuration. Keep the [Cloud Run rewrite](https://firebase.google.com/docs/hosting/cloud-run) before the React fallback so API calls reach Express.

```json
{
  "hosting": {
    "public": "web/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [{
      "source": "/downloads/TramLink.apk",
      "headers": [
        { "key": "Content-Type", "value": "application/vnd.android.package-archive" },
        { "key": "Content-Disposition", "value": "attachment; filename=TramLink.apk" },
        { "key": "Cache-Control", "value": "no-cache" }
      ]
    }],
    "rewrites": [
      { "source": "/api/v1/**", "run": { "serviceId": "tramlink-api", "region": "asia-southeast1" } },
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
```

Confirm the web build uses the selected project's client settings. Stop if a build or test fails.

```powershell
npm --prefix web run lint
npm --prefix web run build
npx -y firebase-tools@latest deploy --project $project --only hosting
```

Open the Hosting URL printed by the CLI. [Create the first accounts](#create-the-first-accounts), sign in, refresh a dashboard route and verify that a ticket can be created. The APK path becomes usable after step 5.

### 4. Build a signed Android APK

The first release uses a local Android signing key. For an update, reuse that key, keep `com.et4711.fieldservice.dev` and increase the Android version code above the installed version. Back up the keystore and its password privately. Never include signing material in the repository or Hosting directory.

The following EAS workflow is an alternative to the local Gradle build. For this application, import the original signing key before building an update. Only generate a new key for a new installation identity.

Obtain the Android **client** configuration outside the repository. Use the Android app ID from the list, distinct from the web app ID used by the JavaScript client.

```powershell
npx -y firebase-tools@latest apps:list --project $project
npx -y firebase-tools@latest apps:sdkconfig ANDROID "<android-app-id>" --project $project --out "$stage/google-services.json"
Set-Location mobile
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build:configure --platform android
```

Link the correct Expo project. If EAS cannot update dynamic config, put the project UUID under `expo.extra.eas.projectId` in `mobile/app.json`. The existing config spreads those settings. Merge the following into `mobile/eas.json`, preserving any other profiles.

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "field": {
      "distribution": "internal",
      "environment": "preview",
      "autoIncrement": true,
      "android": { "buildType": "apk" }
    }
  }
}
```

In the Expo project's **Environment variables**, select **preview**. Add all five `EXPO_PUBLIC_*` entries from the mobile example as plain text. Set `EXPO_PUBLIC_API_URL` to the exact Cloud Run HTTPS URL in `$api`. The app adds `/api/v1`. Add **`ET4711_PUSH_GOOGLE_SERVICES_FILE`** as a **file** variable and upload the downloaded Android client JSON. Never upload a Firebase Admin private key to the client build. See [EAS environment variables](https://docs.expo.dev/eas/environment-variables/manage/).

```powershell
npx eas-cli@latest build --platform android --profile field
Set-Location ..
```

For the first release, let EAS generate the Android keystore or use your existing signing key. Back it up securely. Keep the same key and package and increase the version code on each update. Download the completed [APK](https://docs.expo.dev/build-reference/apk/) from the EAS build page. An AAB cannot be installed directly.

### 5. Publish and install the APK

Save the signed artifact and its QR code outside Git as `TramLink.apk` and `TramLink.svg` in the same folder. The QR code encodes the permanent APK URL. Build the website **before** copying the files. Vite clears `web/dist` on rebuild, so repeat this copy on every Hosting release, including web-only updates.

```powershell
$apk = '<absolute-path-to-signed-TramLink.apk>'
npm --prefix web run build
if ($LASTEXITCODE -ne 0) { throw 'Web build failed' }
New-Item -ItemType Directory -Force web/dist/downloads | Out-Null
Copy-Item -LiteralPath $apk -Destination web/dist/downloads/TramLink.apk -ErrorAction Stop
Copy-Item -LiteralPath (Join-Path (Split-Path $apk) 'TramLink.svg') -Destination web/dist/downloads/TramLink.svg -ErrorAction Stop
Get-FileHash $apk -Algorithm SHA256
npx -y firebase-tools@latest deploy --project $project --only hosting
Invoke-WebRequest "$site/downloads/TramLink.apk" -OutFile "$stage/published.apk"
Get-FileHash "$stage/published.apk" -Algorithm SHA256
```

Compare both hashes before sharing the link or a QR code. A missing APK may return the React page with HTTP 200. Keep a copy of each verified APK, its hash, the Hosting release and the corresponding Cloud Run revision.

On a compatible Android phone, open the HTTPS download link, tap the downloaded APK and follow Android's installer prompts. If permitted, allow installation from that browser temporarily and turn it off afterward. Install updates over the existing app to preserve queued work. A differently signed development build may conflict with installation. Sync outstanding work before removing any build.

Device policy, Android version and [Android developer verification](https://developer.android.com/developer-verification) can restrict direct installation. FCM also requires compatible Google Play services. For broad distribution and automatic updates, consider a separate Google Play release.

## Test a release

```powershell
npm --prefix server test
node --test "mobile/tests/*.test.mjs"
npm --prefix mobile run lint
npm --prefix mobile exec -- tsc --noEmit -p mobile/tsconfig.json
```

Use test accounts and sample evidence. Turn off the development server, put the phone on mobile data and open the hosted site on a separate network.

- Assign a ticket and verify both the job list and notification. Confirm an off-duty technician cannot be assigned.
- Check that work stays locked outside the geofence. Move inside, obtain a good GPS fix and check in.
- Enable airplane mode, capture both photo phases and submit. Reconnect, reopen the app and verify one report arrives with all photos.
- Reject with a reason, resubmit and approve. Confirm previous attempts remain visible and the approved ticket is locked.
- Install the next signed APK over the previous release and verify sign-in and queue recovery. Record failures before expanding the rollout.
