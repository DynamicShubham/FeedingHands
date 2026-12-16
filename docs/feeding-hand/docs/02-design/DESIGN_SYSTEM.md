# Design System (Proposed)

No design system is implemented. This proposal aims for trust, accessibility, simplicity and sustainability. Built on Tailwind and shadcn/ui.

## Brand
Name: **Feeding Hand**. Voice: plain, warm, factual. Never promise food safety.

## Colour
| Token | Light | Use |
|---|---|---|
| `primary` | `#166534` | Main actions, brand |
| `primary-foreground` | `#FFFFFF` | Text on primary |
| `accent` | `#B45309` | Urgency, expiring soon |
| `background` | `#FAFAF7` | Page |
| `surface` | `#FFFFFF` | Cards |
| `foreground` | `#1C1917` | Body text |
| `muted` | `#57534E` | Secondary text |
| `border` | `#D6D3D1` | Dividers |
| `danger` | `#B91C1C` | Errors, destructive |
| `info` | `#1D4ED8` | Information, AI-suggested marker |

Verify contrast (4.5:1 text, 3:1 controls) once built. Dark mode: TBD.

## Typography
Inter with `system-ui, sans-serif` fallback. Sizes: 12, 14, 16 (body), 20, 24, 32 px. Weights 400, 500, 700. Inputs at least 16 px to avoid mobile zoom.

## Spacing, shape, depth
4 px scale: 4, 8, 12, 16, 24, 32, 48. Radius: inputs and buttons 8, cards 12, badges full. Shadows: `sm` cards, `md` menus and dialogs only.

## Components
| Component | Rules |
|---|---|
| Button | Primary, secondary, ghost, danger; min 44 px high; spinner and disabled while pending |
| Card | Listing card: name, portions left, deadline, expiry, diet, allergen status, distance |
| Form | Visible label, help text, inline error linked with `aria-describedby` |
| Navigation | Bottom tabs on mobile, sidebar from `lg` |
| Badge | Text plus icon; never colour alone |
| AI field | `info` outline and "AI suggested" until edited or confirmed |

## Status indicators
| Status | Label | Tone |
|---|---|---|
| `draft` | Draft | muted |
| `pending_confirmation` | Pending confirmation | accent |
| `active` | Active | primary |
| `full` | Fully reserved | muted |
| `reserved` | Reserved | info |
| `pickup_pending` | Awaiting confirmation | accent |
| `collected` | Collected | primary |
| `expired` | Expired | muted |
| `cancelled` | Cancelled | danger |

"Needs clarification" is a form UI state, not a stored status.

## Icons, breakpoints, accessibility, naming
- Icons: `lucide-react`, 20/24 px, labelled when alone.
- Breakpoints: Tailwind `sm 640`, `md 768`, `lg 1024`, `xl 1280`; design first at 360.
- WCAG 2.2 AA target: keyboard operable, visible focus, reduced motion respected.
- Names: `PascalCase` by domain (`ListingCard`, `ClaimStatusBadge`, `PickupQr`); primitives in `components/ui`.
