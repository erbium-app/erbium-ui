# @erbium-ui/fonts

Self-hosted Cal Sans, Paper Mono, and Vazirmatn variable font faces for Erbium UI.

The package owns the WOFF2 files, the shared `@font-face` declarations, and their SIL Open Font License texts. Its `fonts.css` uses relative URLs, so your bundler emits and serves the font files from your own origin. Nothing is requested from `ui.erbium.app`.

## Install

```sh
npm install @erbium-ui/fonts
```

The Erbium `styles` registry item installs this package as a dependency, and `@erbium/ui/globals.css` imports `@erbium-ui/fonts/fonts.css` for you. If you use the font faces with your own stylesheet, import them yourself:

```css
@import "@erbium-ui/fonts/fonts.css";
```

## Exports

| Import | Contents |
| --- | --- |
| `@erbium-ui/fonts/fonts.css` | All script-aware `@font-face` rules |
| `@erbium-ui/fonts/CalSansVF.woff2` | Cal Sans variable, roman |
| `@erbium-ui/fonts/CalSansVF-Italic.woff2` | Cal Sans variable, italic |
| `@erbium-ui/fonts/PaperMonoVF.woff2` | Paper Mono variable, weights 100–800 |
| `@erbium-ui/fonts/Vazirmatn-Arabic-VF.woff2` | Vazirmatn Arabic-script variable subset |
| `@erbium-ui/fonts/OFL.txt` | Cal Sans SIL Open Font License |
| `@erbium-ui/fonts/PaperMono-OFL.txt` | Paper Mono SIL Open Font License |
| `@erbium-ui/fonts/Vazirmatn-OFL.txt` | Vazirmatn SIL Open Font License |

## Loading and preloading

`fonts.css` uses `font-display: block`, so text that needs Cal Sans, Paper Mono, or Vazirmatn never paints in a fallback face and then swaps. That keeps entrance animations from starting in the wrong font. The tradeoff is a short invisible period while the WOFF2 downloads; preload the faces that appear above the fold so that period stays short.

With Vite (or another bundler that supports `?url`), resolve the exact emitted asset URLs from the package exports and add preload links in your document head:

```ts
import calSansUrl from "@erbium-ui/fonts/CalSansVF.woff2?url";
import paperMonoUrl from "@erbium-ui/fonts/PaperMonoVF.woff2?url";
```

```tsx
{
  rel: "preload",
  href: calSansUrl,
  as: "font",
  type: "font/woff2",
  crossOrigin: "anonymous",
}
```

Preload only the faces used on first render. The Vazirmatn face has a `unicode-range` for Arabic-script text, so browsers skip it on Latin-only pages.

If an intro animation should wait for the fonts instead of animating while they block paint, wait for `document.fonts` before adding a readiness class:

```ts
const ready = () => document.documentElement.classList.add("fonts-ready");

const load = () => {
  if (!("fonts" in document)) {
    ready();
    return;
  }

  Promise.all([
    document.fonts.load('400 1em "Cal Sans"'),
    document.fonts.load('400 1em "Paper Mono"'),
  ])
    .then(() => document.fonts.ready)
    .then(ready, ready);
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", load, { once: true });
} else {
  load();
}
```

Gate the initial hidden state behind that class and keep a no-script fallback so content stays visible without JavaScript:

```css
@media (prefers-reduced-motion: no-preference) {
  html:not(.fonts-ready) .hero-title {
    opacity: 0;
  }
}

@media (scripting: none) {
  .hero-title {
    opacity: 1;
  }
}
```

## Licenses

The package’s stylesheet and metadata are MIT licensed; see [LICENSE](./LICENSE). The font files are licensed under the SIL Open Font License 1.1.

Cal Sans 2.0 variable fonts, reused from coss UI’s shared fonts. Upstream: https://github.com/calcom/sans. Unmodified normal and italic WOFF2 files are licensed under the SIL Open Font License 1.1; see [OFL.txt](./OFL.txt).

Vazirmatn’s Arabic variable subset is vendored from Fontsource with its SIL Open Font License; see [Vazirmatn-OFL.txt](./Vazirmatn-OFL.txt).

Paper Mono’s variable WOFF2 is vendored unmodified from [paper-design/paper-mono](https://github.com/paper-design/paper-mono/tree/e6eaeceaef02e77e3db997711e07a16378de2bd7), with weights 100–800 and its SIL Open Font License; see [PaperMono-OFL.txt](./PaperMono-OFL.txt).
