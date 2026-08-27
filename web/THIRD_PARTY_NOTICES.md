# Third-party notices

## React Bits · OceanWay component adaptations

- Source snapshot: React Bits commit `1ba7ecd4e570d20392fb62c923efb00f5b440642`.
  OceanWay adapts the following source patterns:
  [`GlassSurface.jsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Components/GlassSurface/GlassSurface.tsx),
  [`SoftAurora.jsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Backgrounds/SoftAurora/SoftAurora.tsx),
  [`SpotlightCard.jsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Components/SpotlightCard/SpotlightCard.tsx),
  [`ShinyText.jsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/TextAnimations/ShinyText/ShinyText.tsx),
  [`BlurText.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/TextAnimations/BlurText/BlurText.tsx),
  [`ClickSpark.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/ClickSpark/ClickSpark.tsx),
  [`GlareHover.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/GlareHover/GlareHover.tsx),
  [`AnimatedList.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Components/AnimatedList/AnimatedList.tsx),
  [`GradualBlur.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/GradualBlur/GradualBlur.tsx),
  [`PixelSwap.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/PixelSwap/PixelSwap.tsx),
  [`LogoLoop.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/LogoLoop/LogoLoop.tsx),
  [`ScrollExpand.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/ScrollExpand/ScrollExpand.tsx),
  [`CountUp.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/TextAnimations/CountUp/CountUp.tsx),
  [`RotatingText.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/TextAnimations/RotatingText/RotatingText.tsx),
  [`GradientText.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/TextAnimations/GradientText/GradientText.tsx),
  and the viewport-entry behavior from
  [`AnimatedContent.jsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Animations/AnimatedContent/AnimatedContent.tsx).
- The component lab uses an application-owned adaptation of the OGL
  `MoltenMetal` background from the same pinned snapshot:
  [`MoltenMetal.tsx`](https://github.com/DavidHDev/react-bits/blob/1ba7ecd4e570d20392fb62c923efb00f5b440642/src/ts-default/Backgrounds/MoltenMetal/MoltenMetal.tsx).
- `ReactBitsGlassSurface`, `OceanAmbientBackground`, `OceanSpotlight`,
  `OceanTilt`, `OceanMagnetic`, `OceanReveal`, `OceanShinyText`,
  `OceanBlurText`, `OceanClickSpark`, `OceanGlareHover`, `OceanAnimatedList`,
  `OceanGradualBlur`, `OceanPixelSwap`, `OceanLogoLoop`, `OceanScrollExpand`,
  `OceanCountUp`, `OceanRotatingText` and `OceanGradientText` are
  application-owned OceanWay adapters or shader references:
  they preserve the visual idea of the pinned sources while removing global
  keyboard listeners, unbounded delays, and component-level border ownership.
  They are not exported as a standalone React Bits package.
- Original project: [`DavidHDev/react-bits`](https://github.com/DavidHDev/react-bits)
- License: MIT + Commons Clause License Condition v1.0
- Copyright: Copyright (c) 2026 David Haz

OceanWay keeps the pinned source patterns and the MoltenMetal shader in the
application-owned `src/components/ocean` kit and supplies the Ocean Air palette
at the page call site. The local implementations also add lifecycle ownership,
reduced-motion/transparency handling, visibility pausing, bounded values,
pointer routing, accessibility attributes, and WebGL/CSS fallbacks. They are
distributed only as part of the OceanWay application and are not exposed as a
standalone component package. The OceanWay application license and this
third-party notice are separate; this notice does not relicense the upstream
components.

### React Bits license text

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software as part of an
application, website, or product, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

Commons Clause Restriction

You may use this Software, including for any commercial purpose, so long as you
do not sell, sublicense, or redistribute the components themselves-whether
alone, in a bundle, or as a ported version.

No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

This notice is a record of the upstream terms at the pinned snapshot, not legal
advice. Obtain a legal review before distributing the component independently
or packaging it as a reusable library.

## OGL

The workspace uses [`ogl@1.0.11`](https://github.com/oframe/ogl) for both the
home ambient renderer and the adapted MoltenMetal canvas. OGL is distributed
under the Unlicense; see the package metadata in `node_modules` and the lockfile
for the exact resolved version. OGL is a runtime dependency only; its license is
tracked separately from the React Bits source adaptations above.
