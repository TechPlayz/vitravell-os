# Vitravell OS privacy

Vitravell is a fictional desktop inside a browser. All visible users, folders, documents, applications, wallpapers, settings, and other system data are created for the project or explicitly supplied by the developer. The OS uses its own theme and does not derive its appearance, locale, username, or content from the host.

The shell loads its interface, wallpaper, and fictional shortcut icons from the project. Shell and preview state remain in memory and reset on reload. The taskbar clock formats the current instant using a fixed English format and UTC, independent of host locale and timezone settings. The browser runtime does not use telemetry, analytics, fingerprinting, background collection, remote runtime assets, or permissions for location, camera, microphone, clipboard, or filesystem access.

Future persistence must use browser-controlled storage scoped to the app's origin. Future file operations must work on the virtual filesystem's fictional data or data explicitly supplied by the developer. Host paths and host filesystem permissions are outside the OS boundary.

Development is limited to this repository. Ordinary Node.js, dependency installation, and build operations are allowed for project work. Inspecting unrelated host files, account or device information, credentials, browser data, installed applications, preferences, or unrelated repositories is prohibited. The complete development boundary is in [AGENTS.md](AGENTS.md).
