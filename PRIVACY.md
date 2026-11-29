# Vitravell OS privacy

Vitravell is a fictional desktop inside a browser. All visible users, folders, documents, applications, wallpapers, settings, and other system data are created for the project or explicitly supplied by the developer. The OS uses its own theme and does not derive its appearance, locale, username, or content from the host.

The shell loads its interface, wallpaper, application icons, and fictional Guest profile from the project. Window state, recent launches, preview mode, terminal history, and notifications are held in memory. Browser-controlled, origin-scoped local storage is limited to these project keys:

| Key | Purpose |
| --- | --- |
| `vitravell-appearance-v1` | Glass tint, transparency, and animation preferences |
| `vitravell-notepad-draft-v1` | A single plain-text draft explicitly saved by the user. Notepad reads this key when it opens or loads a draft. |

The draft is a browser-local convenience, separate from the future virtual filesystem. Unsaved text stays in memory. When local storage is blocked, appearance still works in memory and Notepad reports a failed draft save. Virtual Restart preserves both keys and leaves unrelated storage untouched.

The taskbar clock and open calendar depend on the current timestamp exposed by the browser's system clock. They read `new Date()` through the shared clock service on mount and once per second. Internal notifications use that service when created and Terminal uses it on the virtual `date` command. Other Date instances convert a known notification timestamp or perform UTC calendar arithmetic. `Intl.DateTimeFormat` uses explicit `en-GB` and `UTC`, with 24-hour time, Latin digits, and the Gregorian calendar. Machine-readable timestamps use `toISOString()`. No feature looks up host timezone, locale, regional settings, location, or identity or accesses a personal calendar.

Window and overlay animations honor reduced motion through CSS. The application does not read or store that preference in JavaScript. The animation toggle records only the choice made within Vitravell.

Search uses only the application registry. Recent applications record only in-session Vitravell launches. Notifications come only from project code. Taskbar thumbnails are React-rendered representations and use no screen capture. Lock and Restart affect only the virtual session. Lock requires no credentials and provides no authentication.

## Runtime API audit

Project runtime source does not use `navigator`, `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, IndexedDB, Geolocation, MediaDevices, Clipboard APIs, File System Access APIs, or host identity and device APIs. Native typing and text editing initiated by the user are allowed. No app retrieves clipboard contents programmatically, invokes a shell, evaluates input as code, or inserts user text as HTML. Project fixtures and assets must remain fictional, and logs must exclude personal information.

React DOM ships an optional bandwidth estimate based on resource timing and browser connection information. Build-time definitions leave its fixed fallback in place and suppress browser identification used for development hints. They do not modify the browser's global objects.

The production HTML carries a content security policy that permits same-origin scripts, styles, and images, blocks script-initiated connections and frames, and excludes inline scripts and dynamic evaluation. Vite emits local SVG files and a local stylesheet. The policy is added only at build time. Vite's development server uses its own asset serving and HMR WebSocket. Package installation and test/build tooling run outside the browser application. The production HTML policy does not provide response-header-only directives such as `frame-ancestors` or protection before the HTML policy is parsed. No deployment header configuration is included.

Future persistence must use browser-controlled storage scoped to the app's origin. Future file operations must work on the virtual filesystem's fictional data or data explicitly supplied by the developer. Host paths and host filesystem permissions are outside the OS boundary.

Development is limited to this repository. Ordinary Node.js, dependency installation, and build operations are allowed for project work. Inspecting unrelated host files, account or device information, credentials, browser data, installed applications, preferences, or unrelated repositories is prohibited. The complete development boundary is in [AGENTS.md](AGENTS.md).
