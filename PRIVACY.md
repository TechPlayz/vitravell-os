# Vitravell OS privacy

Vitravell is a fictional desktop inside a browser. All visible users, folders, documents, applications, wallpapers, settings, and other system data are created for the project or explicitly supplied by the developer. The OS uses its own theme and does not derive its appearance, locale, username, or content from the host.

The shell loads its interface, wallpaper, and fictional shortcut icons from the project. Shell, window, and preview state remain in memory and reset on reload. The browser runtime does not use telemetry, analytics, fingerprinting, background collection, remote runtime assets, or permissions for location, camera, microphone, clipboard, or filesystem access.

The taskbar clock depends on the current timestamp exposed by the browser's system clock. It calls `new Date()` on mount and once per second. `Intl.DateTimeFormat` uses the explicit `en-GB` locale and `UTC` timezone, with a 24-hour time, Latin digits, and a Gregorian date. The `time` element's machine-readable value is serialized with `toISOString()`. The clock performs no host timezone, locale, regional settings, location, or identity lookup and makes no network request.

Window animations honor reduced motion through a CSS media query. The application does not read or store that preference in JavaScript.

Future persistence must use browser-controlled storage scoped to the app's origin. Future file operations must work on the virtual filesystem's fictional data or data explicitly supplied by the developer. Host paths and host filesystem permissions are outside the OS boundary.

Development is limited to this repository. Ordinary Node.js, dependency installation, and build operations are allowed for project work. Inspecting unrelated host files, account or device information, credentials, browser data, installed applications, preferences, or unrelated repositories is prohibited. The complete development boundary is in [AGENTS.md](AGENTS.md).
