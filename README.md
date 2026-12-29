# Hadid · حديد

A gym log for a six-day plan: loads, progressive overload and body weight. Arabic and English. Works offline.

سجل للجيم: الأوزان، التدرج في الحمل، ووزن الجسم. عربي وإنجليزي، ويعمل بدون إنترنت.

- Plain HTML, CSS and JavaScript. No build step, no server, no accounts. Everything logged stays on the phone.
- `js/program.js` is the plan, `js/engine.js` decides the next load, `js/coach.js` runs the guided cardio, `sw.js` keeps the app on the phone.
- After changing any file, raise `VERSION` in `sw.js` so phones pick up the new files.

`npm start` serves it at http://localhost:8080/hadid/. `npm test` checks the numbers, `npm run e2e` drives the app at iPhone size (needs Playwright).

Fonts: Archivo and Alexandria, both under the SIL Open Font License (see `fonts/`).
