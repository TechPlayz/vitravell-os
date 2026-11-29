# Vitravell OS architecture

React mounts the desktop through `src/main.tsx`. Vite serves and bundles the TypeScript, CSS, and local assets. The OS runs entirely in the browser.

| Area | Responsibility |
| --- | --- |
| `src/desktop/` | Full-viewport desktop shell and wallpaper composition |
| `src/windows/` | Window frame and title-bar controls. The window manager belongs here when introduced. |
| `src/applications/material-preview/` | Temporary Phase 1 controls for frame appearance and glass tint |
| `src/system/` | System services and shared configuration. Currently supplies preview defaults and tint options. |
| `src/state/` | In-memory Zustand state and preview actions |
| `src/design/` | Shared CSS tokens and reusable materials |
| `src/assets/` | Local fictional assets, including the estuary wallpaper |
| `src/utilities/` | Shared utilities such as stable radio option IDs |
| `src/types/` | Shared TypeScript domain definitions |

The desktop mounts one preview. The preview updates Zustand state and passes the current settings to the window frame. The frame exposes the selected appearance and tint through data attributes consumed by the material CSS. The store resets on reload. Motion is a declared dependency reserved for future interaction work.

## Planned virtual filesystem

A later phase can introduce a virtual filesystem service that resolves virtual paths and manages a fictional directory tree. Applications will talk to that service through browser-local APIs. IndexedDB is a candidate for persistence under the app's origin. Virtual paths must never resolve to host files or use host filesystem permissions. See [PRIVACY.md](PRIVACY.md).

## Development

Use `npm install --cache .npm` to install declared dependencies and `npm run dev` to start the loopback development server. Run `npm run typecheck` and `npm run build` to validate the project.
