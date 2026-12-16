---
name: Circulaire Éco-Market
colors:
  surface: '#ebfef4'
  surface-dim: '#ccded5'
  surface-bright: '#ebfef4'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#e5f8ee'
  surface-container: '#e0f2e8'
  surface-container-high: '#daece3'
  surface-container-highest: '#d4e7dd'
  on-surface: '#0f1f19'
  on-surface-variant: '#3e4943'
  inverse-surface: '#24342d'
  inverse-on-surface: '#e3f5eb'
  outline: '#6e7a73'
  outline-variant: '#bdc9c1'
  surface-tint: '#006c4c'
  primary: '#006446'
  on-primary: '#ffffff'
  primary-container: '#087f5b'
  on-primary-container: '#cfffe5'
  inverse-primary: '#78d9af'
  secondary: '#006b55'
  on-secondary: '#ffffff'
  secondary-container: '#6af7cf'
  on-secondary-container: '#007059'
  tertiary: '#7b4d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#9c6300'
  on-tertiary-container: '#fff2e7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#94f6ca'
  primary-fixed-dim: '#78d9af'
  on-primary-fixed: '#002115'
  on-primary-fixed-variant: '#005139'
  secondary-fixed: '#6dfad2'
  secondary-fixed-dim: '#4bddb7'
  on-secondary-fixed: '#002018'
  on-secondary-fixed-variant: '#005140'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#ebfef4'
  on-background: '#0f1f19'
  surface-variant: '#d4e7dd'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  display-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The design system establishes a high-trust, optimistic, and hyper-functional circular economy platform tailored for urban Algerian communities and logistics collectors. The visual style merges **Warm Modernism** with clean **Tactile Minimalism**: approachable, clean, deeply rooted in environmental stewardship without appearing clinical or bureaucratic.

### Target Audience & Tone
- **Citizens (Households & Small Businesses):** Need frictionless listings, clear visual confirmation of pickups, rewarding validation for ecological impact, and accessible bilingual/multilingual navigation (Arabic/French/English).
- **Recycling Collectors (Artisanal & Industrial Recyclers):** Require high-legibility batch details, route efficiency indicators, instant quantity tags, and immediate transaction clarity.
- **Emotional Signature:** Rewarding, community-focused, structured, and modern. It communicates tangible civic pride and resource value.

### Aesthetic Principles
- **Vibrant Civic Ecology:** Balanced tones anchoring deep forest values against refreshing mint highlights.
- **Physical Affordance:** Soft, chunky, tactile surfaces designed for thumb-driven one-handed mobile ergonomics.
- **Micro-Reward Visuals:** Clear, punchy categorization tags and pill badges that turn sorting waste into an intuitive, rewarding habit.

## Colors

The palette is engineered specifically for bright outdoor visibility across mobile viewports, using deep viridian greens to evoke solid environmental infrastructure, paired with energizing mint accents to indicate momentum and trade.

### Palette Architecture
- **Primary Green (`#087F5B`):** Brand anchor. Used for primary CTAs, active states, brand headers, and confirmed status fills.
- **Mint Green (`#42D6B0`):** Kinetic highlight. Applied to interactive focus states, reward counters, dynamic progress indicators, and prominent visual badges.
- **Dark Green (`#172B2A`):** Deep editorial surface and high-contrast text. Ensures legible, ink-rich reading contrast on lighter containers.
- **Canvas & Background (`#F7FAF8`):** Off-white tinted with cool botanical undertones to mitigate screen glare and eliminate eye strain in sunlight.
- **Secondary Text (`#64756D`):** Medium muted slate green for timestamps, collection metadata, weight metrics, and inactive outlines.
- **Alert / Accent Palette:**
  - `Amber / Gold (#F59E0B)`: Monetary exchange indicators, premium commercial scrap lots, and pending verification alerts.
  - `Coral Red (#EF4444)`: Urgent pickups, hazardous or contaminated report states, cancellations, and live expiry alerts.

### Environmental Category Semantic Colors
- **Plastic:** Sky Cobalt (`#0284C7`)
- **Paper & Cardboard:** Kraft Amber (`#D97706`)
- **Metal & Cans:** Slate Steel (`#475569`)
- **Glass:** Emerald Bottle (`#059669`)
- **Textile:** Violet Dusk (`#7C3AED`)
- **Organic:** Warm Olive (`#65A30D`)

## Typography

The typography leverages **Plus Jakarta Sans**, offering geometric clarity, generous x-height, and contemporary friendly curves closely aligned with modern mobile-first applications. 

### Implementation Rules
- **Viewport Targeting:** Proportioned explicitly for an optimal baseline width of 390px (iOS/Android flagships) while scaling smoothly down to 360px without line breaking flaws.
- **Hierarchy & Weight:**
  - `Display & Headlines`: Set in `700` and `600` weight with tighter tracking (`-0.02em` to `-0.01em`) to create dense, confident impact across listing summaries.
  - `Body`: Set in `400` weight at `14px` and `16px` with generous line-height ratios (1.4–1.5x) for rapid parsing of pickup descriptions and addresses.
  - `Badges & Categories`: Set in `Label-Md` and `Label-Sm` in all-caps or structured title case using `600` and `700` weights to ensure glanceable filtering.

## Layout & Spacing

The layout is built upon an 8pt atomic grid adapted for mobile screen real estate, utilizing safe-area dynamic insets and structured vertical cadence.

### Mobile Screen Architecture
- **Screen Margins:** Fixed outer padding of `1.25rem` (20px) on mobile viewports ensures touch targets remain comfortably distanced from device chassis edges.
- **Component Gutters:** `1rem` (16px) separation between cards, multi-column listing grids, and collection feeds.
- **Vertical Ryhthm:**
  - Macro blocks (sections, feed separations) maintain `1.5rem` to `2rem` spacing.
  - Micro relationships (icon-to-label, title-to-subtitle) strictly adhere to `0.25rem` (4px) and `0.5rem` (8px).
- **Navigation Offset:** A mandatory `5.5rem` (88px) clear bottom margin is enforced across all scrollable views to prevent the elevated floating dock from obstructing lower elements.

## Elevation & Depth

Visual hierarchy leverages crisp surface layering combined with organic, tinted shadows rather than sterile grey washes, providing clear separation in outdoor environments.

### Elevation Levels
- **Level 0 (Flat Canvas):** `#F7FAF8` base canvas for all screen screens.
- **Level 1 (Surface Cards & Inputs):** Solid white (`#FFFFFF`) backed by an organic green-tinted shadow: `box-shadow: 0 2px 8px -2px rgba(23, 43, 42, 0.06), 0 1px 3px 0 rgba(23, 43, 42, 0.04)`.
- **Level 2 (Active Cards & Floating Sheet Headers):** `box-shadow: 0 8px 20px -4px rgba(8, 127, 91, 0.12), 0 4px 8px -2px rgba(23, 43, 42, 0.04)`.
- **Level 3 (Floating Elevated Bottom Navigation):** Elevated high-dock bar with blurred underlay: `backdrop-filter: blur(16px); background: rgba(255, 255, 255, 0.92); box-shadow: 0 12px 32px -4px rgba(23, 43, 42, 0.15)`.
- **Level 4 (Modals & Action Drawers):** Backdrop scrim `rgba(23, 43, 42, 0.45)` with interactive panels casting `0 20px 40px -8px rgba(23, 43, 42, 0.25)`.

## Shapes

The design system incorporates an ultra-friendly, continuous-curvature shape identity (Pill / Super-elliptical) that softens technical marketplace interactions and invites tactile engagement.

### Radius Mapping
- **Action Buttons & Chips:** Full pill radius (`9999px` or `rounded-full`).
- **Listing Cards & Modular Containers:** `rounded-2xl` (16px) for compact feeds; `rounded-3xl` (24px) for hero item presentations and collection batch overviews.
- **Floating Bottom Navigation Bar:** Symmetrical pill or `rounded-3xl` (28px) envelope with enclosed inner pill indicator toggles.
- **Text Inputs & Dropdowns:** `rounded-xl` (12px) to maintain structured data-entry lines while complementing circular buttons.

## Components

### Buttons & Interactive Controls
- **Primary Action Button:** Height `52px` to optimize thumb-zone reach. Background `#087F5B`, text `#FFFFFF`, font `label-lg`, `rounded-full`. Provides tactile active feedback (`transform: scale(0.98)`).
- **Secondary / Ghost Button:** Transparent background with an internal 1.5px border in `#087F5B` or `#42D6B0`, label colored `#087F5B`.
- **Floating Quick-Add Listing Button:** Circular `56px` or `60px` floating trigger equipped with a central `+` icon, using `#42D6B0` with `#172B2A` iconography, anchored prominently inside the navigation structure.

### Badges & Filter Chips
- **Transaction Badges (Giveaway vs Sale):**
  - *Giveaway (Don):* Pill shape, `#E6F7F2` background, `#087F5B` label, decorated with a clean leaf or gift glyph.
  - *Sale (Vente):* Pill shape, `#FEF3C7` background, `#D97706` label, paired with dynamic DZD currency values.
- **Material Category Chips:**
  - Height `32px`, horizontal padding `12px`, `rounded-full`.
  - Inactive state: Solid white `#FFFFFF` with border `1px solid #E2E8F0`, text `#64756D`.
  - Active state: Saturated soft tint matched to the material semantic color with a 1.5px matching border and bold text.

### Cards (Recycling Listing & Batches)
- Structured on `#FFFFFF`, `rounded-2xl` or `rounded-3xl` borders, zero explicit hard outlines, reliant on `Level 1` shadows.
- Features integrated top-right giveaway/price pills, visual material category indicators, a 3:2 aspect thumbnail container with `rounded-xl`, clear quantity tags (e.g., "15 kg", "3 Sacs"), and collector proximity ("2.4 km").

### Stepped Progress Bars (Collection Journey)
- Horizontal segmented rail with `rounded-full` height (`6px` to `8px`).
- Inactive segments: `#E2ECE7`. Active segments: Solid `#087F5B` transitioning to `#42D6B0`.
- Accompanied below by `label-sm` step descriptors: *Trié → Publié → Assigné → Collecté*.

### Floating Bottom Navigation Bar
- Floats detached above the bottom screen boundary (`16px` inset from edges, elevated at `Level 3`).
- Houses 4 core views: *Explorer (Market)*, *Collectes (Pickups)*, *Impact (Stats)*, *Profil*.
- Active icon sits inside a muted mint pill container (`#E6FBF5`), activating `#087F5B` stroke weight and an unobtrusive sub-dot indicator.

### Input Fields & Selectors
- Background `#FFFFFF` with `1.5px` border in `#E2ECE7`. Focus state rings smoothly with `2px solid #42D6B0`.
- Integrated suffix unit tags (e.g., "KG", "Unités") rendered in `label-md` `#64756D` to facilitate accurate material reporting.