# Learning Analytics: student mobile app

An Expo (React Native) app for students. It shows their quizzes and assessments, lets them take them under a timer, and shows results with topic recommendations. Instructors and admins use the web app.

It talks to the Next.js server's mobile API (`/api/mobile/...`), so the server must be running.

## Run it

1. Start the web app and its database first (see the main README, steps 3 to 5).
2. Find this computer's address on your Wi-Fi (on Windows, `ipconfig`, the IPv4 address). Put it in `mobile/.env`:
   ```
   EXPO_PUBLIC_API_URL=http://<that address>:3000
   ```
3. `cd mobile`, then `npm install`, then `npx expo start`.
4. On a phone with **Expo Go** installed, on the same Wi-Fi, scan the QR code. Or press `w` to open the browser preview.

Windows Firewall may ask to allow Node.js on private networks. Allow it, or the phone cannot reach the server.

Sign in with a student account from the main README (for example `student@demo.test` and the `DEMO_PASSWORD`).

## What the app does

- **Sign in** for students. Instructors and admins are refused, with a message to use the web app.
- **My assessments:** quizzes and assessments in two sections, with the ones to take listed first. Pull down to refresh.
- **Take an assessment:** start it once. The countdown continues if you leave the app, and it re-reads the server's time when you return. Answers are saved as you choose them. Submitting asks for confirmation, and the test submits itself when time runs out.
- **Results:** score, pass or not, topic breakdown, what to study next, and each answer with its explanation. Shown only after the instructor releases results.

## Notes

- The sign-in token is kept in secure storage on the phone (browser storage in the web preview).
- The app checks types (`npx @expo/agent-cli typecheck`) and lint (`npx @expo/agent-cli lint`).
- Building installable Android or iOS packages needs an Expo account and EAS (`npx eas-cli@latest build`). This has not been done yet.
- Tested in a phone-sized browser through the web preview. Not yet tested on a real phone or an emulator.
