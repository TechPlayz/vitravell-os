# Vitravell OS design

## Visual identity

Vitravell is an independent fictional desktop. Aero informs its layered glass and tactile controls. Spatial computing informs how materials respond to the scene behind them. Keep layouts compact and functional, with readable text and a clear hierarchy between desktop, window frame, and application surface.

Use slate, pine, and warm amber drawn from natural light, stone, water, and foliage. The Phase 1 wallpaper depicts a fictional mountain estuary. Use local project assets and an explicit light project theme.

## Materials and geometry

- Build glass depth from a tinted backdrop, controlled blur and saturation, directional specular highlights, a reflective inner edge, and distinct inner and outer shadows.
- Give active frames stronger reflections and a deeper shadow. Reduce saturation, reflection, and shadow on inactive frames while keeping title text readable. Keep keyboard focus visible when window chrome receives it.
- Use denser variants of the shared environmental glass for the taskbar, Start menu, context menu, and tray flyouts. Keep lists and application content on opaque, readable surfaces.
- Keep frame corners moderate and controls nearly square. The baseline frame radius is 9 px, the control radius is 4 px, and content controls are 29 px high.
- Use a compact, explicit Arial-based sans-serif stack. The baseline is 13 px for UI text and 12 px for tactile controls. Use weight and spacing to distinguish labels from values.
- Use changes in light, border, and shadow for hover and press. Selected and disabled controls retain distinct states. Reserve a visible outline for keyboard focus.

## Design tokens

Define shared values in `src/design/tokens.css`. Use `src/design/materials.css` for the reusable glass base, window variants, menu and taskbar presets, content surfaces, and tactile controls. Consume the shared typography, spacing, radii, control dimensions, duration, and easing tokens in component styles. Use the glass tokens for tint, alpha, blur, saturation, reflections, and shadows. Use the content and control tokens for surfaces and interaction states.

Gradients must describe material, reflected light, illumination, or depth. Keep highlights subtle. Preserve readability when backdrop filtering is unavailable. Keep window transitions short and disable them under CSS reduced motion. Use a restrained rectangular overlay for snap targets.

Anchor Start to the launcher and keep its two columns compact. Use a light application list and glass profile column. Keep tray controls rectangular, align flyouts to their taskbar anchors, and limit each surface to one backdrop filter. Thumbnail artwork should represent the app without mounting a second copy.

Use shared window chrome for native applications. Notepad uses traditional menus and a plain paper-like editor. Calculator pairs a recessed numerical display with tactile keys. Terminal uses a dark slate content surface and a restrained monospace stack. About uses a compact information layout and local branding.

Explorer uses a compact navigation strip, fixed virtual locations, and an opaque scrollable file pane. Reuse folder and document artwork in file dialogs. Keep selection easy to distinguish and show destructive confirmations inside the parent window.

## Prohibited patterns

- Generic AI-generated SaaS styling, generic shadcn-style interfaces, dashboard cards, and landing-page sections.
- Purple or violet neon gradients, cyberpunk styling, decorative glowing blobs or floating orbs, excessive glow, arbitrary gradients, and flat translucent rectangles used as glass.
- Excessive pill-shaped controls, oval containers, capsule navigation, and excessively rounded rectangles.
- Emojis, oversized marketing typography, excessive whitespace, and unnecessary headings, subtitles, or descriptions.
