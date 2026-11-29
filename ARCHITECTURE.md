# Vitravell OS architecture

React mounts the desktop through `src/main.tsx`. Vite serves and bundles the TypeScript, CSS, and local assets. The OS runs entirely in the browser.

| Area | Responsibility |
| --- | --- |
| `src/desktop/` | Full-viewport desktop shell, workspace, shortcut grid, taskbar, clock display, and desktop context menu |
| `src/windows/` | Window frame and title-bar controls. The window manager belongs here when introduced. |
| `src/applications/material-preview/` | Temporary Phase 1 controls for frame appearance and glass tint |
| `src/system/` | System services and configuration for preview defaults, fictional shortcuts, and fixed UTC clock/date formatting |
| `src/state/` | In-memory Zustand stores for shell selection and application visibility, and for preview appearance and tint |
| `src/design/` | Shared CSS tokens and reusable materials |
| `src/assets/` | Local fictional assets, including the estuary wallpaper and original shortcut and launcher icons |
| `src/utilities/` | Shared utilities for stable radio option IDs and viewport-bounded menu placement |
| `src/types/` | Shared TypeScript domain definitions |

The shell divides the viewport into a workspace and a 49 px taskbar. The workspace places the shortcuts along the upper-left edge and reserves space for the preview. The shell store begins with the preview closed. Activation opens it, and the pinned taskbar button opens, hides, or restores it. A hidden preview retains its running indicator. The preview store retains appearance and tint while the window is hidden, and the frame exposes those settings to the material CSS through data attributes. Both stores reset on browser reload.

The context menu opens on the empty workspace or with the keyboard when the workspace has focus. It measures its bounds before display, repositions on resize, and dismisses on outside pointer input or Escape. Refresh clears transient shortcut selection while preserving application visibility and preview preferences. The live clock uses a fixed English display format and UTC. Motion is a declared dependency reserved for future interaction work.

## Planned virtual filesystem

A later phase can introduce a virtual filesystem service that resolves virtual paths and manages a fictional directory tree. Applications will talk to that service through browser-local APIs. IndexedDB is a candidate for persistence under the app's origin. Virtual paths must never resolve to host files or use host filesystem permissions. See [PRIVACY.md](PRIVACY.md).

## Development

Use `npm install --cache .npm` to install declared dependencies and `npm run dev` to start the loopback development server. Run `npm run typecheck` and `npm run build` to validate the project.
