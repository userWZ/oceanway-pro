# OceanWay Liquid Workspace Design System

Status: selected implementation baseline.
Visual truth: `/Users/wangzihao/.codex/generated_images/01a018f9-0d33-7071-9caa-2bccacebd929/exec-ed03bad3-c3f0-45f2-a949-af00a3bcc623.png`.

## Direction

OceanWay is a full-viewport Web creative workspace. It borrows the spatial calm,
continuous corners, typography and adaptive material hierarchy of macOS without
imitating native window chrome. There are no traffic-light controls, desktop
wallpaper, browser chrome or top product navigation. The left workspace
navigation remains the stable orientation anchor.

The selected workspace uses a live Canvas particle-ocean layer above the
project-owned fallback asset at
`/oceanway-workspace/particle-wave-premium.webp`. The live layer supplies slow
wave strands and drifting particles so Liquid Glass has changing optical
context without a busy photographic background. The still asset is only the
fallback for reduced-motion, hidden tabs and unsupported conditions. The
existing dark Canvas remains an immersive editing surface and uses the same
tokens at lower luminance. Functionality, routes, permissions and server-owned
data continue to come from VOZEB; this document only governs presentation and
interaction.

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

Adopted: neutral typography, a small graphical blue accent, inset floating
sidebar, media-first workbench, one prominent Agent composer, thin separators,
spring motion, live particle motion and responsive recomposition. Rejected:
blue display/body/navigation text, marketing hero sections, teal page washes,
window traffic lights, generic glass on every card, card-in-card stacks, neon
glow, heavy blur, fake metrics and decorative dashboards.

## Foundation Tokens

### Typography

```text
Family  system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text",
        "PingFang SC", "Helvetica Neue", Arial, sans-serif
Display system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Display",
        "PingFang SC", sans-serif

Prompt     25 / 1.36 / 420 / -0.025em
Title L    20 / 1.30 / 650 / -0.018em
Title M    17 / 1.35 / 650 / -0.018em
Body       15 / 1.55 / 420 / -0.006em
UI         13 / 1.35 / 540 / -0.004em
Caption    12 / 1.45 / 480 / 0
Micro      11 / 1.35 / 520 / 0.005em
```

Use the 420–650 range shown above; avoid 700+ display weights. Primary hierarchy
comes from size, contrast and spacing, not heavy boldness. Numbers use tabular
figures where values align.

### Color

```text
Light canvas        #E9EDF3
Light content       #F8FAFC
Light elevated      rgba(248,250,253,.62)
Light label         #171A1F
Light secondary     #4F5661
Light hairline      rgba(26,34,46,.11)
Light glass edge    rgba(255,255,255,.72)

Dark canvas         #11151C
Dark content        #1A1F27
Dark elevated       rgba(27,33,42,.68)
Dark label          #F5F5F7
Dark secondary      #B0B4BC
Dark hairline       rgba(255,255,255,.11)

Action blue         #2F7FD3
Action hover        #286DB5
Action dark         #0A84FF
Focus ring          rgba(0,122,255,.30)
Success             #34C759
Warning             #FF9F0A
Danger              #FF3B30
```

Blue is never used for readable text. It is reserved for the OceanWay mark,
small selected icons, focus indication and primary-action backgrounds. Labels,
links, tabs and hover text remain neutral ink/graphite (or white on a dark
primary background). Cyan/violet may occur only as faint optical refraction at
an active glass edge, never as a page wash.

### Spacing and Corners

Structural spacing uses 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40.

```text
Icon button           14px continuous corner, 36–42px target
Input/control         15px continuous corner, min 40px target
Segmented container   20px continuous corner
Sidebar selection     14px continuous corner
Media/card            20px continuous corner
Panel                 28px continuous corner
Agent composer        32px continuous corner
Floating sidebar      34px continuous corner
True capsule          999px (status, segmented selection, send)
```

Nested shapes remain concentric: inner radius equals outer radius minus visual
padding. Do not mix square rows with rounded parents. On mobile, full-width
content panels reduce to 24px; the drawer retains 24px exposed corners.

## Liquid Glass Material

Liquid Glass is limited to the sidebar, Agent composer, utility status cluster,
drawers/popovers and small floating control groups. Dense lists, media cards,
tables and editor nodes use opaque or near-opaque content surfaces.

Base glass recipe:

```text
background       rgba(244,247,251,.48) light / rgba(20,25,33,.52) dark
backdrop filter  blur(34px) saturate(134%) contrast(103%)
border           1px solid the theme glass edge
inner highlight  inset 0 1px 0 rgba(255,255,255,.82)
inner shade      inset 0 -1px 0 rgba(17,24,39,.09)
elevation        0 24px 68px rgba(24,37,56,.15)
```

Only one backdrop-filter layer may exist in a local stacking context. Do not
overlap glass surfaces. Larger/more active glass has slightly stronger edge
contrast and shadow, not more blur. Content underneath provides color; glass
does not manufacture large decorative gradients. If backdrop-filter is absent,
fall back to an 94% opaque surface with the same border and shadow.

## Layout

- Desktop ≥ 1180px: floating sidebar 248px wide with 34px outer corners and
  20px page inset. Main workspace is a two-column grid: flexible creation area
  plus a 360–400px context rail.
- The workspace header is utility-only: page identity at left; status,
  notifications and account at right. It is not product navigation.
- The Agent composer is the highest-priority surface and stays above the fold.
  Recent canvases appear directly below; project and material context occupy the
  right rail.
- 768–1179px: the sidebar becomes the existing drawer; the context rail moves
  below the Agent/recent area as a two-column row.
- < 768px: one-column internal scroll, 14px gutters, 24px panels, 40–44px touch
  targets; the Agent toolbar scrolls horizontally while send remains visible.
- Canvas/project detail routes that intentionally run full-screen keep their
  existing shell behavior.

## Components and States

- Sidebar: active item uses a neutral glass selection with a 1px highlight; no
  active rail. Only the selected icon may use action blue; the label stays
  neutral ink. Icons and text move together by at most 1px.
- Agent composer: real textarea, mode selection, example/quick actions,
  attachment path and send behavior remain functional. The home composer
  directly reuses VOZEB's proven four-mode hierarchy (Agent / image / video /
  audio), examples-before-toolbar rhythm, circular submit affordance, 4000
  character ceiling and Enter-to-send / Shift+Enter-to-wrap behavior. Empty
  submit focuses the textarea. Focus energizes the edge, never the whole
  background.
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

- UI controls animate only transform, opacity and selection state. Do not
  animate `backdrop-filter`, large shadows, width or layout during steady use.
- The decorative ocean layer uses one transparent Canvas, no React state per
  frame, a 42fps ceiling, deterministic particles and a capped device-pixel
  ratio (1.5 desktop / 1.15 compact). Desktop uses 138 particles; compact uses 64. It pauses when the tab is hidden and renders one still frame when
  `prefers-reduced-motion` is enabled.
- One spring-like curve: `cubic-bezier(.16,1,.3,1)`; micro feedback uses ease-out.
- Respect `prefers-reduced-motion`: remove transforms, parallax and morphing;
  keep immediate state changes.
- Avoid nested filters and fixed full-screen blurred pseudo-elements. Glass
  surfaces receive containment; long lists use content visibility where
  appropriate. Reduced-motion and low-support conditions keep the generated
  light-blue particle-wave asset as a stable fallback. The light workspace uses
  the original `particle-wave.webp`; the darker premium asset is not used in
  light mode.

## Explicit Prohibitions

- No top product menu, traffic-light buttons or native-window imitation.
- No teal/cyan full-page tint, neon aura, giant gradient orb or excessive glow.
- No glass on tables, text-heavy editor nodes, every card or glass-on-glass.
- No custom hand-drawn icons, emoji as icons, placeholder boxes or CSS-drawn
  media. Use the existing icon library and real raster assets.
- No business data in browser storage and no visual-only replacement for an
  existing functional control.
