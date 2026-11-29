# Vitravell OS architecture

React mounts the desktop through `src/main.tsx`. Vite serves and bundles the TypeScript, CSS, and local assets. The OS runs entirely in the browser.

| Area | Responsibility |
| --- | --- |
| `src/desktop/` | Desktop shell, shortcuts, taskbar, Start menu, tray flyouts, session overlays, and shared overlay coordination |
| `src/windows/` | Shared chrome, workspace window layer, pointer gestures, and bounds calculations |
| `src/applications/` | Project-defined application registry, launch routing, window content, and optional static previews |
| `src/system/` | UTC clock and calendar logic, material defaults, and virtual restart |
| `src/state/` | Zustand stores for shell selection, recent applications, windows, notifications, and appearance preferences |
| `src/design/` | Shared CSS tokens and reusable materials |
| `src/assets/` | Local fictional assets, including the estuary wallpaper and original shortcut and launcher icons |
| `src/utilities/` | Shared utilities for stable radio option IDs and viewport-bounded menu placement |
| `src/types/` | Shared TypeScript domain definitions |

The shell divides the viewport into a workspace and a 49 px taskbar. The workspace contains the upper-left shortcuts and a clipped window layer. The context menu sits above that layer. The shell records shortcut selection, while the window manager owns application lifecycle.

## Window management

The application registry defines display names, descriptions, icons, categories, availability, default and minimum window sizes, launch behavior, desktop shortcuts, and pinning. Start, search, desktop shortcuts, and the taskbar use the same records. Available apps supply a frame adapter and may supply a static thumbnail. The manager consumes launch specifications without depending on the registry. Material Preview, Notepad, Calculator, Terminal, and About are single-instance applications. Start's Help entry opens About Vitravell.

The Zustand manager keeps an ordered window list. Each record has an ID, application ID, title, normal bounds, minimum size, display mode, and minimized state. Stack order comes from the list and the last non-minimized window is active. Current bounds come from the normal bounds or the active snap mode and the measured workspace. A smaller workspace temporarily caps size and position. Side snapping uses exactly half of the workspace and may take precedence over a preferred minimum size on narrow viewports.

Window frames keep their DOM order during focus changes, with CSS controlling stacking. Pointer capture, a movement threshold, and animation-frame batching drive drag and resize. The manager tracks the transient snap target and captures normal bounds before applying a snap. Minimizing keeps application contents mounted and makes the frame inert. Closing removes the window. Show Desktop records the IDs of visible windows and restores only those still open. The preview's active/inactive demonstration is independent of managed focus. Tint is shared by the entire shell and both appearance controls.

## Shell overlays and session

The overlay coordinator owns one active surface. Start, the desktop context menu, the three tray flyouts, and taskbar previews share top-level placement and dismissal. A departing surface becomes inert during its short fade. Modal lock and restart surfaces make the workspace and taskbar inert and contain keyboard focus. The Start menu records recent launches within the current virtual session. Refresh only clears shortcut selection.

Appearance preferences store tint, transparency, and optional animation in browser-local storage. Confirmed Virtual Restart clears the windows, Show Desktop snapshot, shortcut selection, recent launches, notifications, and active or departing overlays. It cancels pending overlay work and returns focus to Start. Appearance preferences, saved drafts, and the measured workspace survive. Lock is a presentation-only overlay with a project-defined Guest profile.

The calendar uses UTC date arithmetic and the same fixed English display format as the clock. Notification timestamps use the same timestamp source. Notifications remain session-local.

## Native applications

- Notepad maintains a bounded, window-local edit history and plain-text search. It offers one explicitly saved browser-local draft. The window manager's close guard handles unsaved changes from both window chrome and taskbar previews. Confirmed virtual restart already provides a shared data-loss confirmation.
- Calculator uses an explicit arithmetic reducer and focused keyboard input. Terminal dispatches a fixed command list, keeps command history in memory, and uses the registry and UTC clock for project information. About uses static project metadata.
- App components remain mounted during minimize and Show Desktop. Closing Calculator or Terminal ends their in-memory state. Notepad reloads its saved draft when reopened.

## Planned virtual filesystem

A later phase can introduce a virtual filesystem service that resolves virtual paths and manages a fictional directory tree. Applications will talk to that service through browser-local APIs. IndexedDB is a candidate for persistence under the app's origin. Virtual paths must never resolve to host files or use host filesystem permissions. See [PRIVACY.md](PRIVACY.md).

## Development

Use `npm install --cache .npm` to install declared dependencies and `npm run dev` to start the loopback development server. Run `npm test`, `npm run typecheck`, and `npm run build` to validate the project.
