# OceanWay Liquid Workspace Design System

Status: selected implementation baseline.
Visual truth: `/Users/wangzihao/.codex/generated_images/01a018f9-0d33-7071-9caa-2bccacebd929/exec-ed03bad3-c3f0-45f2-a949-af00a3bcc623.png`.

## Direction

OceanWay is a full-viewport Web creative workspace. It borrows the spatial calm,
continuous corners, typography and adaptive material hierarchy of macOS without
imitating native window chrome. There are no traffic-light controls, desktop
wallpaper, browser chrome or top product navigation. The left workspace
navigation remains the stable orientation anchor.

The selected light workspace uses the generated particle-wave asset at
`/oceanway-workspace/particle-wave.webp` so Liquid Glass has optical context
without a busy photographic background. It is the default home language. The existing dark
canvas remains an immersive editing surface and uses the same tokens at lower
luminance. Functionality, routes, permissions and server-owned data continue to
come from VOZEB; this document only governs presentation and interaction.

## Design Evidence

- Primary: Apple reference system — SF-like optical typography, restrained
  system blue, photographic content, low-noise elevation and continuous corner
  rhythm.
- Secondary: Raycast — compact desktop-productivity density, hairlines,
  keyboard-visible interaction and restrained shadows.
- Secondary: Figma — canvas/workbench information hierarchy, media-first
  previews and clear selected-object states.
- Liquid Glass behavior follows Apple's public macOS 26 principles: glass is a
  distinct navigation/control layer above content, adapts to the content below,
  avoids glass-on-glass overlap and uses concentric shapes.

Adopted: single blue accent, inset floating sidebar, media-first workbench,
one prominent Agent composer, thin separators, spring motion and responsive
recomposition. Rejected: marketing hero sections, teal page washes, window
traffic lights, generic glass on every card, card-in-card stacks, neon glow,
heavy blur, fake metrics and decorative dashboards.

## Foundation Tokens

### Typography

```text
Family  system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text",
        "PingFang SC", "Helvetica Neue", Arial, sans-serif
Display system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Display",
        "PingFang SC", sans-serif

Title XL   30 / 1.20 / 600 / -0.022em
Title L    20 / 1.30 / 600 / -0.015em
Title M    16 / 1.35 / 600 / -0.010em
Body       15 / 1.55 / 400 / -0.006em
UI         14 / 1.35 / 510 / -0.004em
Caption    12 / 1.45 / 400 / 0
Micro      11 / 1.35 / 510 / 0.005em
```

Use only weights 400, 510/500 and 600. Primary hierarchy comes from size and
spacing, not boldness. Numbers use tabular figures where values align.

### Color

```text
Light canvas        #F5F5F7
Light content       #FFFFFF
Light elevated      rgba(255,255,255,.78)
Light label         #1D1D1F
Light secondary     #6E6E73
Light tertiary      #8E8E93
Light hairline      rgba(29,29,31,.10)
Light glass edge    rgba(255,255,255,.82)

Dark canvas         #121317
Dark content        #1C1D21
Dark elevated       rgba(35,37,43,.72)
Dark label          #F5F5F7
Dark secondary      #A1A1A6
Dark hairline       rgba(255,255,255,.11)

Action blue         #007AFF
Action hover        #0066D6
Action dark         #0A84FF
Focus ring          rgba(0,122,255,.30)
Success             #34C759
Warning             #FF9F0A
Danger              #FF3B30
```

Blue is reserved for primary action, focus and selection. Cyan/violet may occur
only as a faint optical refraction at an active glass edge, never as a page wash.

### Spacing and Corners

Structural spacing uses 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40.

```text
Icon button           12px continuous corner, 36–40px target
Input/control         14px continuous corner, min 40px target
Sidebar selection     14px continuous corner
Media/card            18px continuous corner
Panel                 24px continuous corner
Agent composer        26px continuous corner
Floating sidebar      28px continuous corner
True capsule          999px (status, segmented selection, send)
```

Nested shapes remain concentric: inner radius equals outer radius minus visual
padding. Do not mix square rows with rounded parents. On mobile, full-width
content panels may reduce to 18px; the drawer retains 24px exposed corners.

## Liquid Glass Material

Liquid Glass is limited to the sidebar, Agent composer, utility status cluster,
drawers/popovers and small floating control groups. Dense lists, media cards,
tables and editor nodes use opaque or near-opaque content surfaces.

Base glass recipe:

```text
background       rgba(255,255,255,.62) light / rgba(28,30,36,.62) dark
backdrop filter  blur(22px) saturate(145%)
border           1px solid the theme glass edge
inner highlight  inset 0 1px 0 rgba(255,255,255,.78)
inner shade      inset 0 -1px 0 rgba(29,29,31,.05)
elevation        0 18px 48px rgba(31,46,70,.09)
```

Only one backdrop-filter layer may exist in a local stacking context. Do not
overlap glass surfaces. Larger/more active glass has slightly stronger edge
contrast and shadow, not more blur. Content underneath provides color; glass
does not manufacture large decorative gradients. If backdrop-filter is absent,
fall back to an 94% opaque surface with the same border and shadow.

## Layout

- Desktop ≥ 1180px: floating sidebar 204px wide with 28px outer corners and
  24px page inset. Main workspace is a two-column grid: flexible creation area
  plus a 360–400px context rail.
- The workspace header is utility-only: page identity at left; status,
  notifications and account at right. It is not product navigation.
- The Agent composer is the highest-priority surface and stays above the fold.
  Recent canvases appear directly below; project and material context occupy the
  right rail.
- 768–1179px: the sidebar becomes the existing drawer; the context rail moves
  below the Agent/recent area as a two-column row.
- < 768px: one-column internal scroll, 16px gutters, 18px panels, 44px touch
  targets; the Agent toolbar scrolls horizontally while send remains visible.
- Canvas/project detail routes that intentionally run full-screen keep their
  existing shell behavior.

## Components and States

- Sidebar: active item uses a softly tinted blue glass selection with a
  1px highlight; no active rail. Icons and text move together by at most 1px.
- Agent composer: real textarea, mode selection, example/quick actions,
  attachment path and send behavior remain functional. Empty submit focuses the
  textarea. Focus energizes the edge, never the whole background.
- Recent canvas/media: real image assets, `object-fit: cover`, 14–16px image
  clipping, concise title/time metadata. Loading uses neutral skeletons; empty
  state provides one useful action; errors offer retry.
- Status: success uses a small green dot and quiet text. Process states use
  light semantic fills, never black badges.
- Hover: 120–180ms color/elevation response. Selected/morphing surfaces use
  360–460ms `cubic-bezier(.16,1,.3,1)`.
- Press: scale to .985 for primary glass controls only.
- Focus: visible 2px blue outline with 2px offset. No state relies on color alone.

## Motion and Performance

- Animate only transform, opacity and the shared selection indicator. Do not
  animate `backdrop-filter`, large shadows, width or layout during steady use.
- One spring-like curve: `cubic-bezier(.16,1,.3,1)`; micro feedback uses ease-out.
- Respect `prefers-reduced-motion`: remove transforms, parallax and morphing;
  keep immediate state changes.
- Avoid nested filters and fixed full-screen blurred pseudo-elements. Glass
  surfaces receive `contain: paint`; long lists use content visibility where
  appropriate. Mobile and low-support browsers receive the opaque fallback.

## Explicit Prohibitions

- No top product menu, traffic-light buttons or native-window imitation.
- No teal/cyan full-page tint, neon aura, giant gradient orb or excessive glow.
- No glass on tables, text-heavy editor nodes, every card or glass-on-glass.
- No custom hand-drawn icons, emoji as icons, placeholder boxes or CSS-drawn
  media. Use the existing icon library and real raster assets.
- No business data in browser storage and no visual-only replacement for an
  existing functional control.
