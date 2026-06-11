<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b4e61905-a810-431f-af30-08580eb0cefb

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Android App

A React Native (Expo) Android app is in `wellcare-android/`. It uses the same API and MySQL backend.

```powershell
cd wellcare-android
npm install
npx expo start
```

See [wellcare-android/README.md](wellcare-android/README.md) for emulator vs physical phone setup.
