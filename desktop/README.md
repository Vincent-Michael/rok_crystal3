# Crystal Tech Simulator – Windows 1.0.3

Based on the existing Schema 300 simulator v1.4.188. The website on main is unchanged.

## Windows x64
Download the artifact from the successful **Build Crystal Tech Windows** workflow on this branch. Unzip it and choose either the NSIS installer or portable executable. Both are unsigned; Windows SmartScreen may show a warning. The portable executable does not need installation, but stores plans in the normal user profile (not next to the executable).

## Local build
Requires Windows 10/11 x64, Node.js 24 and internet for the initial build.
Run `npm install`, `npm test`, `npm run stage`, `npm run test:desktop`, then `npm run dist`. Outputs are in dist.

The renderer is isolated and does not request remote HTTP(S) resources. Existing embedded icons are bundled; additional fallback images are fetched at build time where available. See offline-assets-report.json for omissions. Missing images retain the simulator's fallback display. External links open in the system browser. Existing browser plans can be transferred using the original Export/Import function; browser localStorage is not migrated automatically. The application stores local state in its own persistent profile. No automatic updates or code signing in this version.

The original simulator calculations, settings, exports and UI are unchanged except for localization of fallback image references and the desktop-only fullscreen button in the staged copy. Installer and portable version use the same persistent profile.

Use the Fullscreen button in the top-right corner (or F11) to enter and leave native fullscreen.

The native File / View / Help menu bar is removed. The Windows title bar remains; F11, F5, Ctrl+R, Ctrl+Plus/Minus and Ctrl+0 remain available.

The desktop-only Save HTML export and its help text are removed; JSON plan import/export and CSV exports remain available. The website retains its HTML export.
