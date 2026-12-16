# Design System

Status: **Implemented Across Whole App** (`src/app/globals.css`, `src/components/ui/Clay.tsx`, `src/components/*`, and all `src/app/**` pages).

## Brand & Aesthetic
Name: **Feeding Hand**. Aesthetic: **Claymorphism** with a bold framed hero canvas inspired by the reference screenshot, paired with warm food-rescue badges. Voice: plain, warm, factual. Never promise food safety.

## Colour Tokens (`src/app/globals.css`)
| Token | Value | Use |
|---|---|---|
| `--fh-frame` | `#3B1AF5` | Outer hero frame backdrop |
| `--fh-hero-canvas` | `#22D3F8` → `#1BC3EB` | Floating rounded hero surface |
| `--fh-primary` | `#3B1AF5` (`#2D12C7` hover) | Primary clay CTA & interactive accent |
| `--fh-primary-fg` | `#FFFFFF` | Text on primary CTA |
| `--fh-bg` | `#F4F6FF` | Page background |
| `--fh-surface` | `#FFFFFF` | Claymorphic cards |
| `--fh-fg` | `#141B29` | Primary headings & body ink (high contrast on `#22D3F8` and `#FFFFFF`) |
| `--fh-muted` | `#475569` | Secondary text |
| `--fh-border` | `#DBE3F4` | Subtle dividers |
| `--fh-eco` | `#166534` (`#DCFCE7` soft) | Sustainability / active / vegetarian status |
| `--fh-accent` | `#B45309` | Urgency, expiring soon |
| `--fh-danger` | `#B91C1C` | Errors, destructive |
| `--fh-info` | `#1D4ED8` | Information, AI-suggested marker |

## Typography
Display & UI font stack: `"Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.
- Hero display headline: `36px` mobile (`360px`) → `54px` desktop, `800` weight, `1.06` line-height, `-0.025em` tracking.
- Body & inputs: `16px` minimum to prevent mobile zoom.

## Spacing, Shape & Clay Shadows
- **Radii**: `--fh-radius-shell: 28px` (hero canvas), `--fh-radius-card: 22px` (clay cards), `--fh-radius-btn: 12px` (clay buttons), `9999px` (pills & checkmark badges).
- **Clay Shadows**:
  - `--fh-shadow-clay-hero`: `0 24px 48px -16px rgba(15, 10, 80, 0.38), inset 0 3px 8px rgba(255, 255, 255, 0.45), inset 0 -8px 16px rgba(14, 116, 144, 0.18)`
  - `--fh-shadow-clay-card`: `0 18px 36px -14px rgba(31, 41, 90, 0.16), inset 0 2px 4px rgba(255, 255, 255, 0.92), inset 0 -5px 10px rgba(59, 26, 245, 0.06)`
  - `--fh-shadow-clay-btn`: `0 10px 22px -6px rgba(59, 26, 245, 0.45), inset 0 2px 3px rgba(255, 255, 255, 0.28), inset 0 -3px 6px rgba(15, 10, 70, 0.25)`

## Reusable Clay Components (`src/components/ui/Clay.tsx`)
- `ClayBanner`: Indigo-framed (`#3B1AF5`) cyan hero/subpage header (`#22D3F8`) with clay elevation.
- `ClayCard`: Elevated sculpted white card container.
- `ClayButton`: `primary` (`#3B1AF5`) and `secondary` (`#FFFFFF` + clay pill shadow) variants, `min-h-[46px]`.
- `CheckBullet`: White sculpted checkmark circle + feature copy.
- `HeroIllustration` (`src/components/HeroIllustration.tsx`): Original food-rescue counter + meal packs + QR pass SVG (zero scooter/delivery/price art).

## Accessibility & Responsiveness
- Designed from `360px` single-column mobile up to `lg` (`1024px+`) two-column hero.
- Visible `3px solid #141B29` keyboard `:focus-visible` outlines.
- `@media (prefers-reduced-motion: reduce)` disables hover transforms and transitions.
