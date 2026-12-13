# uniDev Studio

## Reference and scope

The desktop view of [108 Supply](https://108.supply/) on December 13, 2026 showed a rounded full-height feature, a left-aligned two-line caption and a lower-left filmstrip. The centered navigation joins a wordmark, a link rail, search and an accent action. Hovering Web expanded a panel directly under the rail. Scrolling to the light catalog changed the navigation material. The catalog arranged three previews per row with names and actions below each image.

The browser reported Diatype 400, 14.49px navigation, 21.735px leading and −0.008em tracking at 1475px. Firecrawl also identified Geist Mono in secondary UI. The reference's exact motion curves and font files were unavailable. The new interface uses locally installed Diatype with the site's Inter fallback. To ship identical type across browsers, supply a web-licensed Diatype Regular WOFF2 and add its URL to the font face in showcase.css.

## Visual choices

- Ink #101216, paper #FFFFFF, mint #ACFFDF, sky #78BAFF, lilac #BBA5FF and ice #EDFFFA.
- A dark gutter frames the hero. The four miniatures switch between Fennec, Vela, Kora and M Snack. Each scene uses real screens from the project's public/previews folder. Vela uses public/hero/walnut-2400.webp. The design grid opens playable builds from public/apps.
- [ShaderGradient](https://shadergradient.co/) inspired the plane motion. The existing LilacShader renderer uses the project's Three.js version. A CSS still covers small screens, reduced motion, low-power hardware, data saving and unavailable WebGL.
- ScrollSmoother runs on wide screens with a fine pointer. ScrollTrigger assembles public/home/l0.png through l6.png. LOOP (Parresseux) uses a jointed block model in loopModel.ts, drawn with a depth buffer in voxel.ts. The original stills in public/studio/loop provide the fallback. Activate the mascot with a tap, click, Enter or Space to cycle through a backflip, double spin, laptop kickflip and barrel roll. Reduced motion toggles sunglasses instead. Loop3D.tsx pauses rendering outside the viewport. New scenes use GSAP contexts for teardown.
- Get started opens /studio. Use design carries a reference to /studio?design=… and the composer opens the design board at /studio/new. Account, generation and billing services are unchanged.
- The homepage reads pricing and FAQ text from the home document. The other new sections are React components. The previous visual editor still renders the earlier layout.
