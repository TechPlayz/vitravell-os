# Vitravell OS privacy

Vitravell is a fictional desktop inside a browser. All visible users, folders, documents, applications, wallpapers, settings, and other system data are created for the project or explicitly supplied by the developer. The OS uses its own theme and does not derive its appearance, locale, username, or content from the host.

The shell loads its interface, wallpaper, application icons, and fictional Guest profile from the project. Window state, recent launches, preview mode, and notifications are held in memory. The only persisted data are the project's glass tint, transparency, and animation preferences in browser-controlled, origin-scoped local storage. If storage is unavailable, appearance controls continue to work for the current page. The runtime does not use telemetry, analytics, fingerprinting, background data collection, remote runtime assets, or browser permission requests.

The taskbar clock and open calendar depend on the current timestamp exposed by the browser's system clock. They read `new Date()` through the shared clock service on mount and once per second. Internal notifications use that service when created. `Intl.DateTimeFormat` uses explicit `en-GB` and `UTC`, with 24-hour time, Latin digits, and the Gregorian calendar. Machine-readable timestamps use `toISOString()`. Calendar navigation uses UTC date arithmetic. No feature looks up host timezone, locale, regional settings, location, or identity or accesses a personal calendar.

Window and overlay animations honor reduced motion through CSS. The application does not read or store that preference in JavaScript. The animation toggle records only the choice made within Vitravell.

Search uses only the application registry. Recent applications record only in-session Vitravell launches. Notifications come only from project code. Taskbar thumbnails are React-rendered representations and use no screen capture. Lock and Restart affect only the virtual session. Lock requires no credentials and provides no authentication.

Future persistence must use browser-controlled storage scoped to the app's origin. Future file operations must work on the virtual filesystem's fictional data or data explicitly supplied by the developer. Host paths and host filesystem permissions are outside the OS boundary.

Development is limited to this repository. Ordinary Node.js, dependency installation, and build operations are allowed for project work. Inspecting unrelated host files, account or device information, credentials, browser data, installed applications, preferences, or unrelated repositories is prohibited. The complete development boundary is in [AGENTS.md](AGENTS.md).
