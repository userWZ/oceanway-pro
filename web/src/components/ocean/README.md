# OceanWay component kit

This directory is the reusable presentation layer for the OceanWay workspace.
It keeps the React Bits-inspired interaction primitives separate from page
data, routes, and model/credit behavior.

## Composition

```text
OceanAmbientBackground  one page-wide OGL SoftAurora-inspired field + CSS fallback
MoltenMetal              React Bits OGL snapshot adapted for the component lab
OceanAgentComposer      reusable multimodal prompt surface (Agent/image/video/audio)
OceanGlassCard          static CSS-only glass surface for panels, cards and controls (optional material overrides)
OceanGlassSurface       active React Bits GlassSurface adapter for one focal surface
OceanWorkspaceShell     slot-based viewport/background/sidebar/content frame
OceanSidebar             desktop destination shell + neutral sidebar link
OceanMobileDrawer       mobile navigation Drawer adapter
OceanDialog/Drawer/Popover  Ant lifecycle + one Ocean material owner
OceanFilterBar          keyboard-friendly neutral filter group
OceanDataTable          Ant Table adapter with explicit loading/empty/error state
OceanUtilityControl     icon/segment/secondary action control
OceanContentCard        recent canvas/project/media content card
OceanContextRail        bounded project/asset/notice auxiliary rail
OceanStatusCluster      text-backed health and operation summary
OceanNotice             inline success/warning/error/permission notice
OceanTooltip            CSS-first hover/focus contextual hint
OceanSwitch             accessible setting toggle
OceanCheckbox           native checkbox with indeterminate fallback
OceanRangeField         token-backed native range with value output
OceanSegmentedControl   single-select segmented control with roving focus
OceanPagination         bounded page navigation with explicit current semantics
OceanVideoQualityField  preset/custom quality preference field
OceanSuggestedPositiveIntegerField  preset/custom positive integer field
OceanPositiveNumberField open positive number preference field
OceanSwitchPreference   compact preference row built on OceanSwitch
OceanPromptCard         prompt view-model card with explicit open/preview/action callbacks
OceanPromptDetail       prompt detail surface; modal, clipboard and persistence stay outside
OceanMediaBrowser       responsive image/video/audio/document rail with controlled selection
OceanLoadingShell       final-geometry loading placeholder
OceanCanvasStage        visual canvas viewport/toolbar contract
OceanCanvasKit           stage + node shell + control dock view-model composition
OceanDramaEditor         scene rail + storyboard + script summary view-model composition
OceanAuthKit             login/register/reset fields + policy/MFA/security states
OceanInstallWizardKit    three-step install shell + checks/client-memory token/action slots
OceanAssetPicker         selection-only asset context surface
OceanWorkGallery         work collection states + WorkCard composition
OceanAdminTable/DetailDrawer  semantic admin table + controlled read-only detail surface
MediaFrame                 explicit image/video/audio/document preview surface
OceanSpotlight          pointer radial light, CSS variables only
OceanTilt               low-amplitude media tilt, CSS variables only
OceanMagnetic           small pointer attraction for actions
OceanReveal             viewport entry transition with IntersectionObserver
OceanShinyText          decorative gradient sweep for short labels
OceanBlurText           short-title blur reveal with grapheme-safe text
OceanClickSpark         event-driven one-shot action feedback
OceanGlareHover         media-only pointer sheen, CSS variables only
OceanAnimatedList       short-list stagger entrance with bounded delay
OceanCountUp             non-financial KPI count-up with static fallback
OceanGradientText        short token-bound gradient label
OceanGradualBlur         local scroll-edge blur veil
OceanLogoLoop            CSS-only brand/model marquee
OceanPixelSwap           media-only layered thumbnail swap
OceanRotatingText        short rotating copy with static first item
OceanScrollExpand        native scroll-timeline media reveal
```

The home workspace is the first consumer. Future pages should compose these
primitives instead of adding another page-specific glass or pointer effect.

## Theme modes

Every shared primitive reads semantic `--ocean-air-*` and `--ocean-glass-*`
variables, so the same component contract works in both Ocean Air (light) and
Abyss (dark) mode. The desktop workspace exposes the theme control in the
existing left sidebar; compact layouts expose the same control through the
mobile utility actions. The control updates the persisted theme and the CSS
`color-scheme`, while the ambient field updates its shader uniforms without
creating a second WebGL context.

Do not add `dark:` color literals to a reusable component. Add a semantic role
to the Ocean palette only when the role is genuinely new, then consume that
role through a CSS variable (or the matching `oceanAirPalette` value for a
renderer such as OGL).

The live showcase is available at `/components`. It exposes the four material
controls, the input/browsing controls, extracted generation preference fields,
the motion playground, the shared Foundation contracts and a no-op Agent
composer so visual tuning can be done without triggering a real generation or
billing operation. Source-catalog entries that are not yet safe to share remain
visible as candidate/domain/controller/legacy/planned records; they are not
silently replaced by old page UI.

The same route also mounts the shared UI foundation and the exhaustive VOZEB
source catalog. Components that are not yet safe to share are intentionally
shown as `candidate`, `domain`, `controller`, `legacy`, or `planned` entries;
they remain visible until their view-model contracts are extracted. The source
analysis and migration map live in
`docs/oceanway/VOZEB-COMPONENT-INVENTORY-01.md`.

The product kits (`OceanAssetPicker`, `OceanWorkGallery`, `OceanAdminTable`,
`OceanAdminDetailDrawer`, `OceanCanvasKit`, `OceanDramaEditor`, `OceanAuthKit`,
and `OceanInstallWizardKit`) are visual candidate contracts, not business implementations. They accept narrow view
models and callbacks; they do not read stores, call APIs, create tasks, mutate
billing, or persist Canvas/Drama state. The component lab uses synthetic
fixtures to show ready, loading, refreshing, empty, forbidden, error,
locked, submitting, selected, processing, preview, and mobile fallback states. Their `built`
manifest label therefore means “implemented visual candidate”; it does not
mean the target route has been migrated or that Gate 1 has passed.

`OceanAuthKit` mirrors the original VOZEB gates for registration availability,
first-admin setup, email verification, MFA, invite errors and policy consent.
`OceanInstallWizardKit` deliberately does not accept an install-token value as
a prop: when `showInstallToken` is enabled, the field is held in component
memory and emitted only through `onInstallTokenChange`. This keeps a server
rendered adapter from accidentally serializing a long-lived secret; the page
adapter remains responsible for validation and the actual install request.

`MediaFrame` accepts an explicit `kind` (`image`, `video`, `audio`, or
`document`) plus optional `src`, `poster`, and player controls. Collection kits
use that kind rather than guessing from a URL, so audio and document entries
keep a truthful thumbnail/label and video entries do not become broken images.
`OceanAssetPicker` can receive `selectedItems` for selections that are on a
different page; IDs remain the authoritative selection contract.

`OceanPromptCard`, `OceanPromptDetail`, and `OceanMediaBrowser` are the first
low-level Prompt/Media view-model surfaces. Their props contain only
serializable display data and callbacks: date formatting, signed URL creation,
permission checks, clipboard, save/insert actions, downloads, and persistence
remain in a page adapter. `OceanPromptCard` uses a keyboard-operable body
action instead of nesting buttons; `OceanPromptDetail` is deliberately not a
dialog; `OceanMediaBrowser` exposes an explicit media kind and active item,
uses poster/thumbnail sources without starting video thumbnails, and keeps
selection controlled or local without mutating external state.

Each inventory entry also renders a non-functional contract preview generated
from its layer/readiness. It shows the expected visual boundary without
instantiating store, API, permission, or Canvas state; it is not evidence that
the domain component is already implemented.

Material controls stay renderer-neutral and are available from the package
entry point:

```tsx
<OceanGlassSurface
    material={{
        blurAmount: 0.55,
        saturation: 112,
        chromaticAberration: 0.12,
        elasticity: 0.2,
    }}
    enableDistortion={false}
>
    {children}
</OceanGlassSurface>
```

`enableDistortion` is an explicit opt-in for the React Bits SVG channel split.
The default CSS path keeps neutral OceanWay surfaces stable in Safari, Firefox
and large translucent panels; the chromatic value is still exposed for a
purposeful focal-surface treatment.

## Performance contract

- The ambient field owns the page-wide WebGL context. The component lab uses
  an application-owned `MoltenMetal` adaptation based on the pinned React Bits
  snapshot and the existing `ogl` dependency, and only mounts it when
  motion/transparency preferences allow a renderer. Its host always has a CSS
  fallback.
- Pointer effects write CSS custom properties in a `requestAnimationFrame`
  batch; they do not update React state on every pointer event.
- The background pauses when the document is hidden or the user requests
  reduced motion/transparency. A moving CSS gradient remains as the lightweight
  fallback when WebGL is unavailable.
- Motion components are decorative enhancements. Content remains readable and
  interactive when effects are disabled. BlurText and Reveal switch to a static
  render for either reduced-motion or reduced-transparency; ClickSpark is
  event-driven, bounded to twelve short-lived DOM nodes, and uses the target
  center for keyboard activation.
- GlareHover and AnimatedList are local-root adapters, not page-wide effects:
  GlareHover is limited to media previews and never owns a border or shadow;
  AnimatedList is limited to short Asset/Notice/Work lists, caps the animated
  window and total delay, and never installs global keyboard handlers.
- CountUp, RotatingText and LogoLoop are bounded, opt-in effects. They are not
  valid for prices, wallet balances, usage ledgers or other product facts that
  must not be visually interpolated. Every adapter keeps a static accessible
  representation and stops for reduced motion/transparency or forced colors.
- GradualBlur, PixelSwap and ScrollExpand are CSS/local DOM adapters. They do
  not create a renderer, and each has a static layout fallback when the related
  CSS feature is unavailable.
- The component lab's React Bits shelf records additional options
  (GradualBlur, PixelSwap, LogoLoop, ScrollExpand, CountUp, RotatingText,
  SlicedWaves and GradientText) with their runtime cost and fallback. The
  lightweight adapters have real lab previews but stay candidate-only until a
  page-specific owner and performance evidence exist; SlicedWaves remains a
  WebGL research candidate.
- Static cards own one hairline and one shadow. No component adds an inset rim,
  second border, or fixed upper-left highlight. Overlay focus, portal and
  dismissal semantics remain owned by Ant Design.

## Example

```tsx
<OceanGlassCard as="section" variant="panel">
    <OceanSpotlight>
        <OceanReveal>
            <OceanShinyText tone="quiet">OCEANWAY AI STUDIO</OceanShinyText>
        </OceanReveal>
    </OceanSpotlight>
</OceanGlassCard>
```

React Bits source attribution and license terms are recorded in
`../../../THIRD_PARTY_NOTICES.md`.
