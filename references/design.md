---
name: "Image Manager"
description: "Warm, editorial-clean light-mode design system for Image Manager, a Cloudinary media workspace built around a strict cream, sunlit yellow, and terracotta-red palette."
---

## Overview

Image Manager is a calm, orderly, and trustworthy desktop-first web application for uploading, organizing, previewing, and managing images stored in Cloudinary. Its visual language avoids generic dark-mode or blue-accented admin templates in favor of a warm editorial studio feel: soft cream paper (`#FFFDF5`) as the canvas, crisp white (`#FFFFFF`) cards with gentle borders, sunlit yellow (`#FFF9D8` and `#F5EEA0`) for upload zones and secondary highlights, and a confident terracotta red (`#BE4948`) reserved strictly for primary actions, active navigation indicators, and critical states.

## Colors

The palette strictly adheres to the six specified colors, supplemented only by warm neutral grays for subtle borders and secondary metadata text, and a deeper red hover state (`#A73838`) derived from the primary red. **Do not introduce saturated blues, purples, or greens.**

- **Rojo principal (`#BE4948`)**: Primary buttons, active navigation indicator, key icons, and error states.
- **Amarillo (`#F5EEA0`)**: Tags, subtle badges, secondary highlights, and completed/active status pills.
- **Amarillo claro (`#FFF9D8`)**: Drag-and-drop upload zone background, highlighted callout areas, and soft hover fills.
- **Fondo general (`#FFFDF5`)**: Main application canvas and sidebar background.
- **Superficies (`#FFFFFF`)**: Cards, panels, modals, and input fields.
- **Texto (`#343434`)**: Primary headings, body copy, and high-contrast labels.

```yaml
colors:
  rojo-principal: "#BE4948"
  amarillo: "#F5EEA0"
  blanco: "#FFFFFF"
  texto: "#343434"
  fondo-general: "#FFFDF5"
  amarillo-claro: "#FFF9D8"
  primary: "#BE4948"
  on-primary: "#FFFFFF"
  primary-hover: "#A73838"
  primary-soft: "#FFEDEB"
  on-primary-soft: "#862023"
  secondary: "#F5EEA0"
  on-secondary: "#343434"
  highlight: "#FFF9D8"
  on-highlight: "#343434"
  background: "#FFFDF5"
  on-background: "#343434"
  surface: "#FFFFFF"
  on-surface: "#343434"
  surface-muted: "#F3F0F0"
  on-surface-muted: "#5F5E5E"
  outline: "#E4E2E1"
  outline-strong: "#C8C6C6"
  error: "#BE4948"
  on-error: "#FFFFFF"
```

## Typography

A clean, contemporary sans-serif pairing balances geometric clarity in headings with effortless readability in dense file metadata: **Alatsi** for display and section headings, **Instrument Sans** for body copy, controls, and UI labels, and **Source Code Pro** for file sizes, formats, and dates (`tabular-nums`).

```yaml
typography:
  headline-lg:
    fontFamily: "Alatsi"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alatsi"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first application shell with a compact, fixed-width left sidebar (`240px`) on desktop, collapsing to a compact rail or top header drawer on tablet and mobile. The main content area uses a generous `32px` page padding on desktop (`16px` on mobile) with a `1200px` max-width container and a strict `8px` spacing grid (`4px` half-step for micro-adjustments).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
```

## Elevation & Depth

Hierarchy is achieved through clean tonal contrast between the `#FFFDF5` background and `#FFFFFF` cards, paired with hairline `#E4E2E1` borders and ultra-subtle ambient shadows (`0 2px 8px rgba(52, 52, 52, 0.04)`). Avoid heavy drop shadows, glassmorphism, backdrop blurs, or decorative gradients.

## Shapes

Soft, approachable corners across all interactive and containment elements: `8px` default for buttons and inputs, `12px` for cards and panels, `16px` for the primary upload dropzone and modals, and `9999px` for status pills and badges.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp, understated, and purposeful—never decorative. Interactive controls respond within `150ms` using `ease-out` on color, border, and subtle opacity changes. Never animate layout geometry.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All interface copy is in clear, natural Spanish. Tone is calm, direct, and helpful—no technical jargon or marketing fluff.
- **Capitalisation**: Sentence case for all headings, navigation items, buttons, and labels (e.g., `Panel de imágenes`, `Subir imágenes`, `Ver galería completa`).
- **Action labels**: Verb-first and specific (`Subir imágenes`, `Seleccionar archivos`, `Retirar`, `Ver imagen`).
- **Metadata**: Consistent concise formatting—file size in `KB` or `MB`, format uppercase (`JPG`, `PNG`, `WEBP`), dates in `DD MMM YYYY` (e.g., `10 dic 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`

## Do's and Don'ts

- **Do**: Keep `#FFFDF5` as the general page background, `#FFFFFF` for cards and panels, `#FFF9D8` for the upload dropzone and highlighted areas, `#F5EEA0` for tags/badges, `#BE4948` for primary buttons and active nav indicators, and `#343434` for primary text.
- **Don't**: Never introduce saturated blues, purples, or greens. Never use gradients, heavy shadows, `backdrop-blur`, or generic admin charts.
