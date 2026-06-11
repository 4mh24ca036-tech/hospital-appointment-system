# WellCare Hospital — Android App

React Native (Expo) Android app for the WellCare Hospital website. Connects to the same Express + MySQL backend.

## Features

- Patient login & registration (saved to MySQL)
- Browse doctors
- Book appointments
- View and cancel appointments
- Profile & server connection info

## Prerequisites

1. **Node.js** installed
2. **Expo Go** on your Android phone (easiest — no Android Studio needed),  
   **OR** **Android Studio** if you want an on-PC emulator
3. **WellCare backend running** on your PC:
   ```powershell
   cd C:\Users\ACER\OneDrive\Documents\AI\wellcare-hospital-unpacked
   npm.cmd run dev
   ```
4. **MySQL** running (XAMPP/WAMP)

## Install & Run

```powershell
cd C:\Users\ACER\OneDrive\Documents\AI\wellcare-hospital-unpacked\wellcare-android
npm install
npx expo start
```

### Option A — Physical phone (recommended, no SDK install)

1. Install **Expo Go** from Google Play Store on your Android phone.
2. Phone and PC must be on the **same Wi‑Fi**.
3. Start Expo:
   ```powershell
   npx expo start
   ```
4. Scan the **QR code** with Expo Go (do **not** press `a`).
5. In the app, use **Server Connection** on the login screen:
   - Enter `http://YOUR_PC_IP:3000` (from `ipconfig`)
   - Tap **Test Connection** — must say "Connected"
6. If QR scan fails, try tunnel mode:
   ```powershell
   npx expo start --tunnel
   ```

### Option B — Android emulator (requires Android Studio)

Press **`a`** only after installing [Android Studio](https://developer.android.com/studio) and creating a virtual device.  
If you see `adb is not recognized` or `Android SDK path not found`, use Option A instead or install Android Studio and set `ANDROID_HOME`.

## API URL (important)

| Device | API URL |
|--------|---------|
| Android emulator | `http://10.0.2.2:3000` (default) |
| Physical phone | Your PC's LAN IP, e.g. `http://192.168.1.5:3000` |

### Physical phone setup

1. Find your PC IP: `ipconfig` → look for IPv4 (e.g. `192.168.1.5`)
2. Phone and PC must be on the **same Wi‑Fi**
3. In **Terminal 1**, start the backend:
   ```powershell
   cd C:\Users\ACER\OneDrive\Documents\AI\wellcare-hospital-unpacked
   npm.cmd run dev
   ```
4. In **Terminal 2**, start Expo with your PC IP:
   ```powershell
   cd C:\Users\ACER\OneDrive\Documents\AI\wellcare-hospital-unpacked\wellcare-android
   $env:EXPO_PUBLIC_API_URL="http://192.168.1.5:3000"
   npx expo start
   ```
5. Scan the QR code with **Expo Go** (do not press `a`).
6. Allow port 3000 through Windows Firewall if login fails.

## Troubleshooting

| Error | Fix |
|-------|-----|
| `adb is not recognized` | Use Expo Go on phone, or install Android Studio |
| `Android SDK path not found` | Same as above — press `a` needs SDK; QR code does not |
| `Cannot reach the server` | Run `npm run dev`, set `EXPO_PUBLIC_API_URL` to PC IP |
| Package version warnings | Run `npx expo install --fix` in `wellcare-android` |

## Demo accounts

| Email | Password |
|-------|----------|
| john@example.com | password123 |
| jane@example.com | password123 |

## Build APK (optional)

```powershell
npx expo install expo-dev-client
npx eas build --platform android
```

For a local debug APK, use Android Studio after `npx expo prebuild`.
