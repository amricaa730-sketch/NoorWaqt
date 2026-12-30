---
name: "NoorWaqt Design System"
description: "Calm, spacious, and dignified Islamic companion design system in warm parchment, deep emerald, and brushed gold with bilingual English (LTR) and Urdu (RTL) plus Arabic script support."
---

## Overview

NoorWaqt is a premium Islamic companion website for Muslims worldwide, offering daily prayer times, Quran reading, masail, calculators, and an AI assistant without requiring public accounts. The visual direction is calm, elegant, and spacious—anchored by warm parchment surfaces (`#FAF7F0`), crisp white cards (`#FFFFFF`), deep sanctuary emerald (`#0F5C4D`), and refined brushed gold (`#C9A24B`) accents. Subtle geometric Islamic line patterns frame key hero moments without visual clutter. Human and animal imagery are strictly omitted throughout.

## Colors

The palette preserves NoorWaqt's exact brand colors while providing tonal companions for subtle containers, borders, and accessible text pairings.

- **Primary (`#0F5C4D`) & Dark (`#0B1F1A`):** Deep emerald tones used for primary solid buttons, active navigation states, and sanctuary headers.
- **Gold Accent (`#C9A24B`):** Used for secondary outline buttons, active indicators, Qibla compass accents, and subtle geometric borders.
- **Background (`#FAF7F0`) & Surface (`#FFFFFF`):** Warm parchment canvas paired with elevated white cards for effortless reading.
- **Text (`#1C2421`), Muted (`#66736E`), & Error (`#B3261E`):** High-legibility charcoal ink for body copy, muted sage-gray for secondary metadata, and crimson for validation and alerts.

```yaml
colors:
  primary: "#0F5C4D"
  on-primary: "#FFFFFF"
  primary-container: "#E9F3EE"
  on-primary-container: "#00382D"
  primary-hover: "#005143"
  sanctuary-dark: "#0B1F1A"
  on-sanctuary-dark: "#FAF7F0"
  gold-accent: "#C9A24B"
  on-gold-accent: "#1C2421"
  gold-container: "#FFEFD4"
  on-gold-container: "#402D00"
  gold-text: "#795902"
  background: "#FAF7F0"
  on-background: "#1C2421"
  surface: "#FFFFFF"
  on-surface: "#1C2421"
  surface-container: "#F3F0E6"
  on-surface-container: "#1C2421"
  muted: "#57605D"
  muted-soft: "#66736E"
  outline: "#DCE5DF"
  outline-strong: "#BFC9C4"
  error: "#B3261E"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690003"
  success: "#0F5C4D"
  on-success: "#FFFFFF"
```

## Typography

NoorWaqt pairs **Inter** for clean English UI, **Noto Nastaliq Urdu** for right-to-left Urdu interface and translations, and **Amiri** for classical Arabic Quranic and dua script. Every typography level above `32px` defines a `-mobile` counterpart.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  arabic-lg:
    fontFamily: "Amiri"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: 0px
  arabic-md:
    fontFamily: "Amiri"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: 0px
  urdu-md:
    fontFamily: "Noto Nastaliq Urdu"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
```

## Layout & Spacing

NoorWaqt uses an **8px spacing grid** with a 4px half-step for tight icon-label pairs. Desktop layouts (`1440px` target) center content within a `max-w-7xl` (`1280px`) container with `32px` outer margins and a persistent top navigation bar (`Home`, `Prayer`, `Quran`, `Masail`, `Tools`, `AI Assistant`) plus English/Urdu toggle and Settings button. Mobile layouts (`390px` target) use single-column fluid stacks with `16px` horizontal padding and a fixed bottom navigation bar (`Home`, `Prayer`, `Quran`, `AI`, `More`).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

## Elevation & Depth

Surfaces rely on warm tonal contrast (`#FAF7F0` canvas beneath `#FFFFFF` cards) paired with soft, diffused ambient shadows (`0 4px 20px -2px rgba(11, 31, 26, 0.06)`) and delicate `1px` `#DCE5DF` borders. Backdrop blur and glassmorphism are avoided to preserve crisp legibility.

## Shapes

Cards use a generous `16px` (`rounded-lg`) corner radius, buttons and inputs use `12px` (`rounded-md`), and pills/badges use `9999px` (`rounded-full`). Modals and drawers inherit `16px`–`24px` radii.

```yaml
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are calm, deliberate, and understated. Interactive state changes (button hover, toggle switches) respond quickly, while modals and drawers enter with a smooth deceleration curve.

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

Copy is respectful, clear, and concise.
- **Terminology:** Use consistent Islamic terms (`Fajr`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`, `Sehri`, `Iftar`, `Hijri`, `Fiqh`, `Qibla`).
- **Religious Text Integrity:** Never invent Quran verses, hadith, rulings, or fatwas. Always use clearly labelled sample placeholders (e.g., `[Sample Dua Placeholder — Verify with authentic source]`).
- **States:** Every interactive view supports calm loading skeletons, helpful empty states, and actionable error/permission states (e.g., location-denied or sensor-unavailable).
- **No Public Accounts:** Never show Sign Up, Login, or user profile avatars in the public interface.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
