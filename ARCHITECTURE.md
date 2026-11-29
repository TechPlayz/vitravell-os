# Vitravell OS architecture

React mounts the desktop through `src/main.tsx`. Vite serves and bundles the TypeScript, CSS, and local assets. The OS runs entirely in the browser.

| Area | Responsibility |
| --- | --- |
| `src/desktop/` | Full-viewport desktop shell, workspace, shortcut grid, taskbar, clock display, and desktop context menu |
| `src/windows/` | Shared chrome, workspace window layer, pointer gestures, and bounds calculations |
| `src/applications/` | Window registration and application contents. Material Preview remains the only implemented application. |
| `src/system/` | System services and configuration for preview defaults, fictional shortcuts, and fixed UTC clock/date formatting |
| `src/state/` | In-memory Zustand stores for shell selection, window management, and preview appearance and tint |
| `src/design/` | Shared CSS tokens and reusable materials |
| `src/assets/` | Local fictional assets, including the estuary wallpaper and original shortcut and launcher icons |
| `src/utilities/` | Shared utilities for stable radio option IDs and viewport-bounded menu placement |
| `src/types/` | Shared TypeScript domain definitions |

The shell divides the viewport into a workspace and a 49 px taskbar. The workspace contains the upper-left shortcuts and a clipped window layer. The context menu sits above that layer. The shell records shortcut selection, while the window manager owns application lifecycle.

## Window management

Applications register a launch specification, an icon, and a frame adapter. The adapter supplies content to the reusable `WindowFrame`. The manager is independent of the application registry. Launch specifications supply minimum dimensions and may request a single instance. The taskbar uses the registry and manager to show pinned and running applications, and to open, focus, minimize, or restore their windows.

The Zustand manager keeps an ordered window list. Each record has an ID, application ID, title, normal bounds, minimum size, display mode, and minimized state. Stack order comes from the list and the last non-minimized window is active. Current bounds come from the normal bounds or the active snap mode and the measured workspace. A smaller workspace temporarily caps size and position. Side snapping uses exactly half of the workspace and may take precedence over a preferred minimum size on narrow viewports.

Window frames keep their DOM order during focus changes, with CSS controlling stacking. Pointer capture, a movement threshold, and animation-frame batching drive drag and resize. The manager tracks the transient snap target and captures normal bounds before applying a snap. Minimizing keeps application contents mounted and makes the frame inert. Closing removes the window. Preview appearance and tint remain in their own store and affect presentation while actual focus stays with the window manager. The in-memory stores reset on reload.

The context menu opens on the empty workspace or with the keyboard when the workspace has focus. It measures its bounds before display, repositions on resize, and dismisses on outside pointer input or Escape. Refresh clears transient shortcut selection and preserves windows and preview preferences. The live clock uses a fixed English display format and UTC. Motion remains reserved for future interaction work.

## Planned virtual filesystem

A later phase can introduce a virtual filesystem service that resolves virtual paths and manages a fictional directory tree. Applications will talk to that service through browser-local APIs. IndexedDB is a candidate for persistence under the app's origin. Virtual paths must never resolve to host files or use host filesystem permissions. See [PRIVACY.md](PRIVACY.md).

## Development

Use `npm install --cache .npm` to install declared dependencies and `npm run dev` to start the loopback development server. Run `npm test`, `npm run typecheck`, and `npm run build` to validate the project.
