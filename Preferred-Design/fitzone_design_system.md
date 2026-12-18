---
name: "FitZone — High-Voltage Athletic Luxury"
description: "An ultra-dark, high-contrast fitness brand design system pairing obsidian surfaces (#0A0A0A, #151515) with electric neon green (#C6FF00), oversized Bebas Neue display typography, and crisp Inter body text."
---

## Overview

FitZone embodies an international, high-voltage athletic luxury identity. Designed for serious strength athletes, transformation seekers, and modern gym operators, the interface pairs obsidian dark surfaces with razor-sharp neon green accents to evoke raw power, precision engineering, and nocturnal energy.

The design language is **High-Contrast / Bold** with disciplined **Modern** structure: oversized condensed uppercase headlines (`Bebas Neue`) command immediate attention over moody, dramatic fitness photography, while clean `Inter` typography and generous negative space keep membership plans, calculators, checkout flows, and analytics dashboards effortlessly scannable.

## Colors

The color system is built on a pure dark-first foundation. Deep obsidian (`#0A0A0A`) serves as the primary canvas, stepping up to charcoal (`#151515`) and graphite (`#1C1B1B`) for cards, modals, and elevated dashboard panels. Electric Neon Green (`#C6FF00`) is reserved strictly for primary calls to action, active navigation states, key performance indicators, and recommended plan highlights.

- **Primary / Accent:** Neon Green (`#C6FF00`) with deep obsidian text (`#0A0A0A`) for maximum legibility and energy.
- **Surfaces:** `#0A0A0A` primary background, `#151515` secondary card surface, `#1C1B1B` elevated container surface.
- **Text Hierarchy:** Pure white (`#FFFFFF`) for primary headings and data, light gray (`#ADABAA`) for secondary labels and descriptions.
- **Semantic Status:** Reserved exclusively for payment states, membership validity, and form feedback.

```yaml
colors:
  primary: "#C6FF00"
  on-primary: "#0A0A0A"
  primary-hover: "#D9FF78"
  primary-container: "#273500"
  on-primary-container: "#D9FF78"
  surface: "#0A0A0A"
  on-surface: "#FFFFFF"
  surface-secondary: "#151515"
  on-surface-secondary: "#ADABAA"
  surface-elevated: "#1C1B1B"
  on-surface-elevated: "#FFFFFF"
  outline: "#313030"
  outline-subtle: "#222222"
  text-muted: "#787776"
  success: "#8FB900"
  on-success: "#0A0A0A"
  warning: "#F59E0B"
  on-warning: "#0A0A0A"
  error: "#FF5449"
  on-error: "#0A0A0A"
```

## Typography

FitZone uses a high-impact dual-font pairing: **Bebas Neue** delivers condensed, athletic authority for all display and section headlines, while **Inter** provides crisp geometric clarity for body copy, form controls, pricing tables, and dashboard metrics. **JetBrains Mono** is used for transaction IDs and receipt numbers.

```yaml
typography:
  display-xl:
    fontFamily: "Bebas Neue"
    fontSize: 80px
    fontWeight: 400
    lineHeight: 80px
    letterSpacing: 1.5px
  display-xl-mobile:
    fontFamily: "Bebas Neue"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 1px
  display-lg:
    fontFamily: "Bebas Neue"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 60px
    letterSpacing: 1.2px
  display-lg-mobile:
    fontFamily: "Bebas Neue"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 0.8px
  headline-lg:
    fontFamily: "Bebas Neue"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: 1px
  headline-lg-mobile:
    fontFamily: "Bebas Neue"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0.8px
  headline-md:
    fontFamily: "Bebas Neue"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 0.8px
  headline-sm:
    fontFamily: "Bebas Neue"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0.6px
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.2px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.6px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Marketing pages use a centered 12-column container (`max-w-7xl`, 1280px) with generous vertical section rhythm (`64px`–`96px`). Dashboards use a persistent `260px` left sidebar on desktop that collapses into a clean mobile drawer/header below `lg`, paired with a fluid main workspace. A strict 4px/8px spacing grid keeps all cards, inputs, and tables aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and **Subtle Low-Contrast Outlines** (`1px solid #313030`) rather than heavy drop shadows. Cards sit on `#151515` over `#0A0A0A` ground. Primary neon green buttons and recommended membership cards carry a controlled neon outer glow (`0 0 24px rgba(198, 255, 0, 0.25)`) to draw immediate focus without visual clutter.

## Shapes

Cards, modals, and dashboard panels use modern rounded corners (`16px`–`24px`), while buttons, inputs, and badges use crisp `8px`–`12px` radii or full pill shapes (`9999px`) for status chips.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel snappy and athletic. Hover states on buttons and cards transition `transform`, `opacity`, and `background-color` within `150ms`–`200ms` with `ease-out`. Cards lift subtly (`-translate-y-1`) on hover, and primary CTA buttons intensify their neon glow.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Bold, direct, motivating, and authoritative — never fluffy or generic.
- **Capitalisation:** `Bebas Neue` display headings are naturally uppercase; `Inter` subheadings, buttons, and labels use crisp Title Case or Sentence case.
- **Numbers & Currency:** All membership prices and revenue figures use Indian Rupee formatting (`₹499`, `₹2,994`, `₹5,988`, `₹14,82,450`) with `tabular-nums` alignment.
- **Action Labels:** Direct verb phrases (`Join Now`, `Buy Membership`, `Proceed to Pay`, `Download Receipt`, `Renew Membership`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
