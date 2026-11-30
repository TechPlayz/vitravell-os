# Vitravell OS privacy

Vitravell is a fictional desktop inside a browser. All visible users, folders, documents, applications, wallpapers, settings, and other system data are created for the project or explicitly supplied by the developer. The OS uses its own theme and does not derive its appearance, locale, username, or content from the host.

The shell loads its interface, wallpaper, application icons, and fictional Guest profile from the project. Window state, recent launches, preview mode, terminal history, and notifications are held in memory. Browser-controlled, origin-scoped local storage is limited to these project keys:

| Key | Purpose |
| --- | --- |
| `vitravell-appearance-v1` | Glass tint, transparency, and animation preferences |
| `vitravell-notepad-draft-v1` | A single plain-text draft explicitly saved by the user. Notepad reads this key when it opens or loads a draft. |

The draft is separate from virtual files. Unsaved text stays in memory. If local storage is blocked, appearance still works in memory and Notepad reports a failed draft save. Virtual Restart preserves both keys and leaves unrelated storage untouched.

## Virtual disk and clipboard

The application opens IndexedDB database `vitravell-filesystem-v1`, schema version **1**. Its stores are:

| Store | Records |
| --- | --- |
| `entries` | Files and directories with ID, parent ID, name, type, timestamps, byte size, revision, and optional text content, extension, MIME type, protection flag, and Recycle Bin metadata |
| `metadata` | The virtual entry ID sequence |

The disk persists across refresh, window close, virtual lock, and Virtual Restart under the same origin. The browser can block, clear, evict, or quota-limit storage. Failures surface in the calling app. The disk has no app-level encryption or real authentication. The disk is capped at 1,000 entries, 8 MiB of UTF-8 text content, 100,000 UTF-16 code units per file, and 32 directory levels. The app does not query host disk capacity.

The virtual clipboard stores entry IDs and copy/cut mode in memory. It resets on page refresh and Virtual Restart. The virtual disk has no direct host filesystem or clipboard access, native pickers, file inputs, imports, export, downloads, host path discovery, or executable files. Notepad and Terminal render file contents as text.

The taskbar clock and open calendar depend on the current timestamp exposed by the browser's system clock. They read `new Date()` through the shared clock service on mount and once per second. Internal notifications use that service when created and Terminal uses it on the virtual `date` command. Other Date instances convert a known notification timestamp or perform UTC calendar arithmetic. `Intl.DateTimeFormat` uses explicit `en-GB` and `UTC`, with 24-hour time, Latin digits, and the Gregorian calendar. Machine-readable timestamps use `toISOString()`. No feature looks up host timezone, locale, regional settings, location, or identity or accesses a personal calendar.

Window and overlay animations honor reduced motion through CSS. The application does not read or store that preference in JavaScript. The animation toggle records only the choice made within Vitravell.

Search uses only the application registry. Recent applications record only in-session Vitravell launches. Notifications come only from project code. Taskbar thumbnails are React-rendered representations and use no screen capture. Lock and Restart affect only the virtual session. Lock requires no credentials and provides no authentication.

## Runtime API audit

Project runtime source does not use `navigator`, `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, Geolocation, MediaDevices, Clipboard APIs, File System Access APIs, or host identity and device APIs. User-initiated native editing is allowed. Apps render user text as text and never invoke a host shell or dynamically execute input.

IndexedDB opens the named disk and makes local transactions. BroadcastChannel sends only the fixed invalidation message `change` on `vitravell-filesystem-changes-v1` to same-origin Vitravell views. TextEncoder measures UTF-8 byte sizes, and timestamps use the existing UTC clock. These features make no external runtime requests.

React DOM ships an optional bandwidth estimate based on resource timing and browser connection information. Build-time definitions leave its fixed fallback in place and suppress browser identification used for development hints. They do not modify the browser's global objects.

The production HTML carries a content security policy that permits same-origin scripts, styles, and images, blocks script-initiated connections and frames, and excludes inline scripts and dynamic evaluation. Vite emits local SVG files and a local stylesheet. The policy is added only at build time. Vite's development server uses its own asset serving and HMR WebSocket. Package installation and test/build tooling run outside the browser application. The production HTML policy does not provide response-header-only directives such as `frame-ancestors` or protection before the HTML policy is parsed. No deployment header configuration is included.

Persistence uses browser-controlled storage scoped to the app's origin. File operations use fictional or explicitly supplied Vitravell data.

Development is limited to this repository. Ordinary Node.js, dependency installation, and build operations are allowed for project work. Inspecting unrelated host files, account or device information, credentials, browser data, installed applications, preferences, or unrelated repositories is prohibited. The complete development boundary is in [AGENTS.md](AGENTS.md).
