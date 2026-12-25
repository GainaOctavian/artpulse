---
name: "Grădina de Vară — Asociația Artpulse"
description: "Cultural poster and botanical pastel design system inspired by summer evenings in the garden of Casa Filipescu-Cesianu."
---

## Overview

Grădina de Vară captures the warmth and spontaneity of open-air summer concerts under the linden trees of Calea Victoriei 151. Expressive poster typography, organic botanical sage, sunlit peach, and wisteria lavender pastel blocks replace rigid grids with a vibrant cultural festival atmosphere.

## Colors

Botanical sage (`#376847`, `#B9EFC4`), warm terracotta-peach (`#8C4E2D`, `#FFDBCB`), and wisteria lavender (`#64568A`, `#E8DDFF`) create expressive color-blocked sections over a sunlit linen-white canvas (`#F9FAF5`).

```yaml
colors:
  botanical-mint: "#D8F0DC"
  sunlit-peach: "#FFE2D1"
  wisteria-lavender: "#EAE3FA"
  butter-cream: "#FBF3D5"
  light:
    primary: "#376847"
    on-primary: "#FFFFFF"
    primary-container: "#B9EFC4"
    on-primary-container: "#01391C"
    secondary: "#8C4E2D"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFDBCB"
    on-secondary-container: "#532205"
    tertiary: "#64568A"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#E8DDFF"
    on-tertiary-container: "#352859"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    background: "#F9FAF5"
    on-background: "#191C19"
    surface: "#F9FAF5"
    surface-container-low: "#F3F4EF"
    surface-container: "#EDEEE9"
    surface-container-high: "#E7E9E4"
    surface-container-highest: "#E1E3DE"
    on-surface: "#191C19"
    on-surface-variant: "#414941"
    outline: "#717971"
    outline-variant: "#C1C9BF"
```

## Typography

**Rozha One**, a fat-face with the thick and thin strokes of old theatre bills, for headlines, dates and the big figures; **Poppins** for everything else, labels included. Two families, no more. Rozha One has one weight: never bold or italic, and not under 20 px. Labels are written in sentence case, not capitals.

```yaml
typography:
  display-lg:
    fontFamily: "Rozha One"
    fontSize: 72px
    fontWeight: 400
    lineHeight: 72px
    letterSpacing: -0.9px
  display-lg-mobile:
    fontFamily: "Rozha One"
    fontSize: 37px
    fontWeight: 400
    lineHeight: 37px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Rozha One"
    fontSize: 42px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Rozha One"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Rozha One"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-md:
    fontFamily: "Poppins"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Asymmetric poster composition with overlapping organic pastel blocks, generous vertical breathing room, and a central monthly/seasonal visual calendar paired with a rich event spotlight panel.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 56px
```

## Elevation & Depth

Color-blocked depth using distinct botanical pastel surfaces (`botanical-mint`, `sunlit-peach`, `wisteria-lavender`) with soft organic framing—no heavy drop shadows. One exception: the framed poster of the next event, which hangs on the page.

## Shapes

Generous, organic rounded corners (`16px` to `28px`) for poster blocks and detail panels, combined with pill-shaped (`9999px`) interactive date markers and filter buttons.

On touch screens the small controls (theme buttons, menu, copy buttons, footer links) are about 44 px tall. Rules that change a colour on `:hover` go inside `@media (hover: hover)`: on touch the colour would stay after the tap. In the footer the chosen theme is the light button, the others are outlines.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 28px
  full: 9999px
```

## Motion & Micro-interaction

Gentle, organic transitions on event selection and filter switching, respecting `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 160ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  river: # entering the site, another page, other colours
    duration: 1000ms
    timingFunction: cubic-bezier(0.6, 0.05, 0.4, 0.95)
  arrive: # a section on scroll, the first screen, the event chosen in the calendar
    from: 44px lower, transparent
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

The site moves like a river. Bands of water in the theme's glass colours (`glass`, then `--primary`), held by pale lines like the panes of the posters and sliding along their own shores, cross the whole screen and leave the next view behind them: to the left when going forward in the menu, to the right when going back. The menu stays still above the water and the poster you click floats on it to its place on the event page. Inside a page things rise into place, one after the other. The logo and the beating pulse open the site once per visit, while it loads, and the logo then flies to its place in the menu. The mark of the current page glides along the menu. Behind every page a pale river in the block colours (`.stream`) winds down as you scroll; text may stand on it, so it keeps to the block colours. Months and lists in the calendar come in from the side they belong to. No other kind of entrance. Where the device or the connection cannot carry this, pages fade into each other and nothing else moves.

### Theme decor

- The corner is a stained glass window, taken from the round emblem: rings of colour cut into panes, with the paper showing between them. The rings come out from one light (the sun, a spotlight, the moon, the record), and one subject stands in front of it, cut by nothing important.
- Each theme has its own window and frieze: opera (singer on stage, velvet curtain, valance), recital (piano), garden (sunset, lights, plants), autumn (music stand, maple leaves), winter (moon, bells, snowy houses), electric (record, equalizer).
- Every pane plays a note of the theme. The margin pieces are few, at most three on a side.
- They live only in empty space, never over a photo or text. Desktop and tablet: the corner above the headline block, plus the frieze above the coloured band or footer. Phone: in the date band of the next event's poster, plus a lower frieze. Side margins only from 1360 px.
- Everything answers to the pointer; sound comes only from the visitor's own click or tap.
- Sounds stay in the background: quiet, equally loud, and heard at once with the click.
- "Oprește animațiile și sunetele" sits in the footer with the theme switcher. With reduced motion the drawings are still.

## Voice & Content Strategy

Joyful, poetic, and welcoming Romanian. Highlights open-air accessibility, youth energy, and the historic garden setting on Calea Victoriei 151.

## Poster language

- **Pulse:** one continuous line with one beat, drawn by `js/art.js`. The beat has the shape of the theme's motif. It appears in the home hero and the footer; do not add it anywhere else.
- **Logo:** the association's own, never redrawn or recoloured. The round emblem (`assets/favicon.svg`) goes in the header and the browser tab; the whole logo (`assets/images/logo-artpulse.webp`) has white letters, so it only goes on dark backgrounds, now in the footer.
- **Posters:** an event without its own photo gets a generated poster: one big object cut from stained glass on plain paper (botanical: harp or songbird; winter: bell; autumn: violin; opera: mask or fan; recital: grand piano; modern: headphones or microphone). The object is always whole, never cropped, with nothing else around it. A poster always wears its event's colours, whatever the site theme is.
- **Next event:** the poster hangs in a white mat with the date in a dark band, only on the home page and only for the next event.
- **Overlap:** a pastel block sits over the edge of a photo or poster (home hero, story, artists, about). One such pair per section. Over a drawing the overlap is only a touch (14 px on phones), so the object stays whole.
- **Dates are the display type:** the day in Rozha One at poster size, the month and year small next to it.
- **One loud section per page:** the solid primary band is kept for 3,5% support.
- The theme switcher sits in the footer, so the header belongs to the brand.
