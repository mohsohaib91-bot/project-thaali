# Thaali: build and publish guide

Thaali is a web app (`www/`) packaged for Android with Capacitor. You build the APK and AAB on your own computer.

## 1. One-time setup on your computer
- Install **Node 20+**, **Android Studio** (it brings the Android SDK and a JDK).
- Unzip this project, open a terminal in the `thaali` folder.

## 2. Try it in a browser first
```
npx serve www
```
Open the address it prints on your phone or computer.

## 3. Create the Android project
```
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
```
Before this, open `capacitor.config.json` and change `appId` to your own, such as `com.yourname.thaali`. It cannot be changed after you publish.

## 4. Allow the camera
Open `android/app/src/main/AndroidManifest.xml` and add these lines inside `<manifest>`, above `<application>`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
```

## 5. Icon and splash
In Android Studio: right-click `app/src/main/res` → New → Image Asset → pick your icon. Use the indigo `#1B2559` as the background colour.

## 6. Test on a phone
```
npx cap open android
```
In Android Studio, plug in a phone with USB debugging on and press Run.

## 7. Build an APK (for testing and sharing)
Android Studio → Build → Build App Bundle(s) / APK(s) → Build APK(s).

## 8. Build the AAB for Google Play
Android Studio → Build → Generate Signed App Bundle / APK → Android App Bundle.
Create a new keystore when asked and **back it up somewhere safe**. If you lose it you cannot update the app.
Raise `versionCode` in `android/app/build.gradle` by 1 for every upload.

## 9. Publish
1. Create a Google Play Developer account (one-time $25).
2. Play Console → Create app → upload the `.aab` to a testing track first.
3. Fill in the store listing (see `STORE_LISTING.md`), the privacy policy URL (see `PRIVACY_POLICY.md`), the Data safety form and the content rating.
4. Personal developer accounts created recently must run a closed test with at least 12 testers for 14 days before applying for production. Check Google's current rules in Play Console.

## The AI photo server
The app never holds your Claude API key. The small server in `server/` does.
```
cd server
ANTHROPIC_API_KEY=sk-ant-xxxx APP_TOKEN=choose-a-secret node server.js
```
Put it on any host that runs Node (Render, Railway, Fly.io, a VPS) behind **HTTPS**. Then in the app: **You → AI photo estimate**, paste the server address and the token.
Without a server, Snap still works by matching the description to the built-in food list.

For a public release, don't ask users to type a server address. Edit `www/app.js`, set `settings` defaults to your server URL and keep the token check on the server. Each photo costs a small amount of API credit, so keep `LIMIT_PER_HOUR` in place and consider sign-in or a paid tier before launch.

## Notes
- Fonts load from Google Fonts when online and fall back to system fonts offline. To bundle them, download the `.woff2` files into `www/fonts/` and add `@font-face` rules.
- Data is stored on the phone (local storage). Uninstalling the app deletes it. Add cloud sync later if you want accounts.
- Calories are estimates, not medical advice. The privacy policy and store text say so.
