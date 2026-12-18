# rajguptacode.github.io

Personal portfolio of **Raj Gupta** — self-taught cloud engineer in Bhilai, India.

Static site, no build step. Open `index.html` or serve the folder:

```bash
python3 -m http.server 4173
```

## Stack

- Hand-written HTML, CSS and vanilla JS
- Self-hosted fonts (Sora, Inter, JetBrains Mono, Instrument Serif)
- No trackers, no third-party requests

## Motion

- Scroll reveals, masked headings and a timeline scroll-fill
- Pointer spotlight, parallax, card tilt and magnetic buttons on fine pointers
- Small in-mock animations: sparkline draw, waveform, metric bars and scanline
- Hero aurora drift and slow dashed ring, a staggered YAML code-card boot sequence with a final-line flash, and staggered project copy
- Scroll parallax on hero decor, project mockups and the contact monogram, plus a Dhan balance count-up and bar fill
- Everything respects `prefers-reduced-motion`; no motion is required to read the site

## Structure

```
index.html            # all content
assets/css/style.css  # design system + layout
assets/css/fonts.css  # @font-face declarations
assets/js/main.js     # clock, menu, nav state, reveals, motion, copy email
assets/fonts/         # woff2 files
assets/og.png         # 1200x630 social preview
assets/favicon.svg    # RG monogram
```

Deployed with GitHub Pages from `main`.
