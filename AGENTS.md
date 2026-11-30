# Vitravell OS development instructions

## Workspace and privacy

- Work exclusively in the Vitravell OS repository. Inspect only this repository before initializing or changing the project. Never inspect, enumerate, read, copy, modify, or delete files outside it, and never access unrelated repositories.
- Never inspect the host desktop, documents, downloads, pictures, home directory, or personal folders. Never retrieve the host username, account information, hostname, personal identity, or device information.
- Never inspect installed applications, browser history, cookies, credentials, environment secrets, SSH keys, registry entries, or system preferences. Do not run system discovery or hardware enumeration commands.
- Do not take screenshots of the host desktop or unrelated applications. Do not use the host appearance, wallpaper, icons, settings, or personal files as inspiration. Never import or reproduce the user's personal data.
- Do not request elevated privileges or unrestricted filesystem access. If an operation requires access beyond these boundaries, stop and request explicit approval before proceeding. Never silently bypass a restriction.
- Ordinary project development operations such as running Node.js, installing declared dependencies, and executing project builds are permitted for project work. Never use these operations to discover unrelated host information. Keep project outputs and npm cache files inside the repository.
- Do not implement telemetry, analytics, fingerprinting, or background data collection. Never request browser permissions for location, camera, microphone, clipboard, or filesystem access.
- Never integrate directly with the host filesystem or shell, enumerate host devices, or perform device profiling. Never read or write the host clipboard programmatically. Native editing initiated by the user is allowed.
- Virtual applications may execute only project-defined behavior. Never evaluate user input as JavaScript, HTML, shell commands, or executable expressions. Render supplied text as text.
- Bundle runtime assets locally. Never introduce external runtime connections, remote fonts, CDN assets, or external embeds. Keep production content security policy separate from development HMR.
- Do not place personal information in source, fixtures, logs, generated assets, or diagnostics. Access only explicit Vitravell storage keys and never clear unrelated browser storage.
- Keep virtual file operations behind the IndexedDB filesystem service. Prohibit host file inputs, drag-and-drop import, native file and directory pickers, downloads, host path discovery, and executable file content. Keep the file clipboard limited to virtual IDs in app memory.
- Never adapt the interface automatically to the host theme, username, locale, or appearance. Apply the explicit project theme.
- All displayed users, folders, documents, applications, wallpapers, settings, and other system data must be fictional, created for Vitravell, or explicitly provided by the developer. Future filesystem features must operate in a sandboxed browser virtual filesystem with browser-controlled storage.

## Design and scope

- Follow [DESIGN.md](DESIGN.md), including the prohibited visual patterns and centralized tokens. Preserve Vitravell's original visual identity and avoid unsolicited redesigns.
- Preserve the existing Git repository, README, gitignore, and functionality. Never commit or push without explicit permission.
- Implement only the explicitly requested phase. Phase 1 includes a desktop canvas, an original local scenic SVG, a temporary material preview, and supporting project files. Disable controls whose actions the requested phase does not implement.
- Defer the full desktop, taskbar, Start menu, window dragging and resizing, File Explorer, virtual filesystem, application suite, login screen, boot animation, Settings application, spatial overview, virtual desktops, backend services, and deployment until explicitly requested.
- Use React, TypeScript, Vite, Zustand, custom CSS, Motion for future interface animations, and Lucide for small utility symbols. Avoid prebuilt UI libraries, unnecessary dependencies, and premature abstractions. Keep the OS browser-only, without a backend, authentication service, or external database.
- Keep desktop, window management, applications, system services, state, design, assets, utilities, and types modular. Maintain [ARCHITECTURE.md](ARCHITECTURE.md) and [PRIVACY.md](PRIVACY.md) when responsibilities or privacy behavior change.
- Run the build and TypeScript checks and fix errors introduced by your work. Review the result against the privacy and visual requirements. Report changed files, installed dependencies, design decisions, validation results, privacy measures, limitations, architectural changes, and the development command.
