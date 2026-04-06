# Prayer Widget Design System

This document extracts the app's current visual language into a Figma-ready system.

## 1. Foundations

### Color Tokens

The app uses three related palettes: dark glassmorphism for the main UI, warm light mode overrides, and a separate beige mini overlay.

```text
color.bg.gradient.primary = linear-gradient(180deg, #1a2332 0%, #2d3e52 100%)
color.bg.card = rgba(255, 255, 255, 0.08)
color.bg.card.subtle = rgba(255, 255, 255, 0.06)
color.bg.card.soft = rgba(255, 255, 255, 0.04)
color.bg.card.inverse = #d9d5c8

color.text.primary = #ffffff
color.text.secondary = rgba(255, 255, 255, 0.6)
color.text.muted = rgba(255, 255, 255, 0.7)
color.text.dark = #2d3131

color.accent.orange = #f5a623
color.accent.blue = #4a90e2
color.accent.blue.strong = #357abd
color.accent.green = #4caf50
color.accent.red = #e57373

color.border.primary = rgba(255, 255, 255, 0.1)
color.border.secondary = rgba(255, 255, 255, 0.15)
color.border.inverse = rgba(30, 31, 33, 0.16)
```

### Typography Tokens

The main app uses Inter, with occasional serif treatment in the mini overlay and Segoe UI in the shop area.

```text
font.family.primary = Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif
font.family.miniTitle = Georgia, serif
font.family.shop = Segoe UI, sans-serif

type.display.lg = 28-32 / 700 / 1
type.heading.xl = 22-24 / 700 / 1
type.heading.lg = 18-20 / 600 / 1
type.heading.md = 16 / 600 / 1
type.body.lg = 15 / 500-600 / 1.4-1.5
type.body.md = 13-14 / 500 / 1.5
type.caption = 11-13 / 400-600 / 1.2-1.5
type.mini = 24-30 / 600 / 1
```

### Spacing Tokens

The code uses a loose 8px-based rhythm, but many values are still hardcoded.

```text
space.xs = 4
space.sm = 8
space.md = 12
space.lg = 16
space.xl = 24
space.2xl = 32
```

### Radius Tokens

```text
radius.sm = 8
radius.md = 12
radius.lg = 16
radius.xl = 20
radius.pill = 999
radius.round = 50%
```

### Shadow Tokens

```text
shadow.glass = 0 8px 24px rgba(0, 0, 0, 0.18)
shadow.overlay = 0 16px 36px rgba(0, 0, 0, 0.36)
shadow.glow.orange = 0 8px 24px rgba(245, 166, 35, 0.2)
shadow.glow.blue = 0 0 30px rgba(74, 144, 226, 0.1)
shadow.glow.purple = 0 0 8px rgba(169, 136, 227, 0.4)
```

### Motion Tokens

```text
motion.quick = 0.1s ease
motion.standard = 0.2s ease
motion.slow = 0.6s ease
```

## 2. Component Inventory

The UI is built from CSS classes rather than a formal component library, but the following patterns are stable enough to convert into Figma components.

### Primary Components

- Header action button
- Next prayer card
- Prayer item row
- Prayer carousel card
- Circular progress ring
- Analytics card and bar chart
- Settings section card
- Auth modal card
- Support modal
- Pricing modal and premium gate
- Bottom navigation bar
- Mini overlay card
- Shop item card

### Button System

The current app has fragmented button styling. In Figma, normalize it into one component with variants.

Recommended variants:

```text
Button / Size = sm | md | lg
Button / Style = solid | subtle | ghost | icon
Button / State = default | hover | active | disabled | locked
```

Observed button patterns in the app:

- header icon buttons
- circular carousel arrows
- prayer action buttons
- settings buttons and primary gradient variant
- auth submit button
- bottom nav buttons
- mini overlay toggle buttons

### Card System

Use one base card component and vary fill, radius, and padding.

Recommended variants:

```text
Card / Tone = glass | subtle | inverse | warm
Card / Radius = md | lg | xl
Card / Elevation = none | soft | overlay
```

### Form Components

- Text input
- Select dropdown
- Toggle switch
- Prayer checkbox
- Search/filter input

### Navigation Components

- Bottom navigation item
- Locked navigation item
- Floating or overlay action button

### Display Components

- Circular progress ring
- Status pill / badge
- Calendar progress tile
- Analytics bar

## 3. Figma File Structure

Recommended top-level pages for a Figma file:

1. Foundations
2. Primitives
3. Components
4. Patterns
5. Screens
6. Mini Overlay
7. Light Mode

### Foundations Page

Include:

- color styles
- text styles
- spacing notes
- radius styles
- shadow styles
- motion notes

### Components Page

Build one master component for each repeated UI pattern listed above, then expose variants for:

- size
- state
- tone
- disabled/locked
- active/inactive

### Patterns Page

Group the recurring application patterns:

- prayer overview card stack
- list row layout
- bottom navigation layout
- modal shell
- dashboard analytics block
- auth flow shell

### Mini Overlay Page

Treat the mini overlay as a separate subsystem because it uses a different visual language:

- warm beige background
- dark text
- serif title treatment
- inset shadow and softer radius

## 4. Key File References

- Main dark theme and card styling: [src/index.css](../src/index.css)
- Main UI structure and templates: [index.html](../index.html)
- Renderer behavior and template switching: [src/renderer.js](../src/renderer.js)
- Mini overlay styling: [src/index.css](../src/index.css)

## 5. Recommended Figma Tokens

If you recreate this in Figma, start with these token groups:

- `color.bg.*`
- `color.text.*`
- `color.accent.*`
- `color.border.*`
- `font.family.*`
- `type.*`
- `space.*`
- `radius.*`
- `shadow.*`
- `motion.*`

## 6. Observed System Issues

The current codebase has a strong visual identity, but it is not yet fully systematized.

- Many rgba colors are repeated inline instead of being tokenized.
- Button styles are fragmented across several classes.
- Some card styles are duplicated across sections.
- The mini overlay is visually separate from the main app.
- Light mode uses large override blocks instead of shared tokens.

## 7. Figma Recreation Plan

1. Create the token set first.
2. Build base components for buttons, cards, inputs, nav items, and badges.
3. Define variants for tone, state, and size.
4. Rebuild the main dashboard, auth, settings, shop, and mini overlay as separate screens.

## 8. Exact Token Tables

Use these as the first pass when creating Figma styles or variables.

### Color Tokens

| Token                      |                                               Value | Source                            |
| -------------------------- | --------------------------------------------------: | --------------------------------- |
| `color.bg.app`             | `linear-gradient(180deg, #1a2332 0%, #2d3e52 100%)` | [src/index.css](../src/index.css) |
| `color.bg.card`            |                         `rgba(255, 255, 255, 0.08)` | [src/index.css](../src/index.css) |
| `color.bg.card.subtle`     |                         `rgba(255, 255, 255, 0.06)` | [src/index.css](../src/index.css) |
| `color.bg.card.soft`       |                         `rgba(255, 255, 255, 0.04)` | [src/index.css](../src/index.css) |
| `color.bg.overlay.dark`    |                                `rgba(0, 0, 0, 0.6)` | [src/index.css](../src/index.css) |
| `color.bg.overlay.strong`  |                                `rgba(0, 0, 0, 0.7)` | [src/index.css](../src/index.css) |
| `color.bg.mini`            |                                           `#d9d5c8` | [src/index.css](../src/index.css) |
| `color.text.primary`       |                                           `#ffffff` | [src/index.css](../src/index.css) |
| `color.text.secondary`     |                          `rgba(255, 255, 255, 0.7)` | [src/index.css](../src/index.css) |
| `color.text.muted`         |                          `rgba(255, 255, 255, 0.6)` | [src/index.css](../src/index.css) |
| `color.text.inverse`       |                                           `#2d3131` | [src/index.css](../src/index.css) |
| `color.accent.orange`      |                                           `#f5a623` | [src/index.css](../src/index.css) |
| `color.accent.blue`        |                                           `#4a90e2` | [src/index.css](../src/index.css) |
| `color.accent.blue.strong` |                                           `#357abd` | [src/index.css](../src/index.css) |
| `color.accent.green`       |                                           `#4caf50` | [src/index.css](../src/index.css) |
| `color.accent.red`         |                                           `#e57373` | [src/index.css](../src/index.css) |
| `color.border.card`        |                          `rgba(255, 255, 255, 0.1)` | [src/index.css](../src/index.css) |
| `color.border.card.strong` |                         `rgba(255, 255, 255, 0.25)` | [src/index.css](../src/index.css) |
| `color.border.input`       |                         `rgba(255, 255, 255, 0.15)` | [src/index.css](../src/index.css) |
| `color.border.inverse`     |                            `rgba(30, 31, 33, 0.16)` | [src/index.css](../src/index.css) |

### Type Tokens

| Token                   |                                                            Value | Source                                  |
| ----------------------- | ---------------------------------------------------------------: | --------------------------------------- |
| `type.family.base`      | `Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif` | [src/index.css](../src/index.css#L9)    |
| `type.family.miniTitle` |                                `Georgia, Times New Roman, serif` | [src/index.css](../src/index.css#L2330) |
| `type.family.shop`      |                                    `Segoe UI, Arial, sans-serif` | [src/index.css](../src/index.css#L2368) |
| `type.display.lg`       |                                                   `32 / 800 / 1` | [src/index.css](../src/index.css#L2835) |
| `type.heading.xl`       |                                                   `24 / 700 / 1` | [src/index.css](../src/index.css#L60)   |
| `type.heading.lg`       |                                                   `22 / 700 / 1` | [src/index.css](../src/index.css#L2434) |
| `type.heading.md`       |                                                   `18 / 600 / 1` | [src/index.css](../src/index.css#L2434) |
| `type.body.lg`          |                                                 `15 / 600 / 1.4` | [src/index.css](../src/index.css#L716)  |
| `type.body.md`          |                                              `13-14 / 500 / 1.5` | [src/index.css](../src/index.css)       |
| `type.caption`          |                                          `11-12 / 500 / 1.2-1.5` | [src/index.css](../src/index.css)       |
| `type.mini.lg`          |                                                `24-30 / 600 / 1` | [src/index.css](../src/index.css#L2330) |

### Spacing Tokens

| Token      | Value | Source use                        |
| ---------- | ----: | --------------------------------- |
| `space.1`  |   `4` | micro gaps, labels                |
| `space.2`  |   `8` | small button padding, header gaps |
| `space.3`  |  `10` | card gaps, list spacing           |
| `space.4`  |  `12` | section padding, row gaps         |
| `space.5`  |  `14` | prayer rows, form spacing         |
| `space.6`  |  `16` | card padding, modal content       |
| `space.7`  |  `20` | section margins, overlay padding  |
| `space.8`  |  `24` | modal/header spacing              |
| `space.9`  |  `28` | pricing modal padding             |
| `space.10` |  `32` | auth card padding                 |

### Radius Tokens

| Token          | Value | Source                                     |
| -------------- | ----: | ------------------------------------------ |
| `radius.sm`    |   `8` | header buttons, settings buttons           |
| `radius.md`    |  `10` | inputs, selects, auth buttons              |
| `radius.lg`    |  `12` | prayer items, nav buttons, analytics cards |
| `radius.xl`    |  `14` | carousel cards, settings sections          |
| `radius.2xl`   |  `16` | next prayer card, pricing cards            |
| `radius.3xl`   |  `20` | bottom nav, support/premium panels         |
| `radius.pill`  | `999` | switch track                               |
| `radius.round` | `50%` | checkboxes, circular buttons               |

### Shadow Tokens

| Token                |                                     Value | Source                  |
| -------------------- | ----------------------------------------: | ----------------------- |
| `shadow.glass`       |          `0 8px 24px rgba(0, 0, 0, 0.18)` | main card pattern       |
| `shadow.overlay`     |         `0 16px 36px rgba(0, 0, 0, 0.36)` | mini overlay            |
| `shadow.inset.light` | `inset 0 1px 0 rgba(255, 255, 255, 0.25)` | mini overlay            |
| `shadow.glow.orange` |      `0 8px 24px rgba(245, 166, 35, 0.2)` | character/progress glow |
| `shadow.glow.blue`   |        `0 0 30px rgba(74, 144, 226, 0.1)` | premium pricing card    |
| `shadow.glow.purple` |        `0 0 8px rgba(169, 136, 227, 0.4)` | shop equipped state     |

### Motion Tokens

| Token                   |       Value | Source                                 |
| ----------------------- | ----------: | -------------------------------------- |
| `motion.fadeIn`         | `0.6s ease` | [src/index.css](../src/index.css#L28)  |
| `motion.popupIn`        | `0.2s ease` | [src/index.css](../src/index.css#L956) |
| `motion.standard`       | `0.2s ease` | buttons, inputs, nav                   |
| `motion.cardTransition` | `0.3s ease` | carousel cards                         |
| `motion.ring`           | `0.6s ease` | progress ring                          |

## 9. Component Variant Matrix

### Buttons

| Figma Component | Variants | Source class |
| --------------- | -------- | ------------ | ----------------- | ------ | ----- | --------------------- | ----- | ------ | -------- | ------- | ----------------------------------------------------------------------------------------------- |
| `Button`        | `size=sm | md           | lg`, `style=solid | subtle | ghost | icon`, `state=default | hover | active | disabled | locked` | `.header-btn`, `.mark-btn`, `.settings-btn`, `.auth-submit-btn`, `.nav-btn`, `.mini-toggle-btn` |

Suggested mapping:

- `size=sm`: 8px vertical padding, used for header and settings actions.
- `size=md`: 10-12px vertical padding, used for auth and primary CTAs.
- `size=lg`: full-width or card-width actions.
- `style=icon`: circular or square icon-only controls.
- `state=locked`: reduced opacity plus lock treatment for gated areas.

### Cards

| Figma Component | Variants    | Source class |
| --------------- | ----------- | ------------ | ------- | ----------------- | --- | -------------------- | ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Card`          | `tone=glass | subtle       | inverse | warm`, `radius=md | lg  | xl`, `elevation=none | soft | overlay` | `.next-prayer-card`, `.carousel-card`, `.prayer-item`, `.analytics-card`, `.settings-section`, `.pricing-card`, `.support-modal-content`, `.mini` |

### Inputs

| Figma Component | Variants   | Source class |
| --------------- | ---------- | ------------ | ------------------------- | ----- | ----- | --------- | ------------------------------------------------------------------------------------- |
| `Input`         | `type=text | select       | textarea`, `state=default | focus | error | disabled` | `.auth-field input`, `.auth-field select`, `.auth-field textarea`, `.settings-select` |
| `Switch`        | `state=off | on`          | `.settings-switch`        |
| `Checkbox`      | `state=off | on`          | `.prayer-checkbox`        |

### Navigation

| Figma Component   | Variants       | Source class |
| ----------------- | -------------- | ------------ | ------ | ----------------- | ---- | ------------------------------------------------ |
| `Bottom Nav Item` | `state=default | hover        | active | locked`, `icon=on | off` | `.nav-btn`, `.nav-btn.active`, `.nav-btn.locked` |

### Display

| Figma Component        | Variants       | Source class          |
| ---------------------- | -------------- | --------------------- | ------------ | ------------------------------------------ | ----------------------------------------------------------------- | ----- | ----------------------------------------- |
| `Prayer Row`           | `state=default | dimmed                | hover        | checked`                                   | `.prayer-item`, `.prayer-item-dimmed`, `.prayer-checkbox.checked` |
| `Prayer Carousel Card` | `state=default | active`, `prayer=fajr | dhuhr        | asr                                        | maghrib                                                           | isha` | `.carousel-card`, `.carousel-card.active` |
| `Progress Ring`        | `state=base    | active                | complete`    | `.progress-ring-bg`, `.progress-ring-fill` |
| `Analytics Tile`       | `state=default | locked                | highlighted` | `.analytics-card`, `.analytics-locked`     |

## 10. Figma Naming Convention

Use a consistent naming pattern so the component library stays navigable:

```text
Foundations / Color / bg / app
Foundations / Type / heading / xl
Components / Button / size=md / style=solid / state=default
Components / Card / tone=glass / radius=lg
Patterns / Bottom Nav / active
Screens / Main / Dashboard
Screens / Mini Overlay / Default
```

## 11. Figma Build Order

1. Create the foundation styles.
2. Build button, card, input, and nav components.
3. Add prayer rows, carousel cards, and analytics tiles.
4. Add modal shells for auth, support, pricing, and premium gate.
5. Put the mini overlay on a separate page.
6. Recreate the main screens from the component library.
