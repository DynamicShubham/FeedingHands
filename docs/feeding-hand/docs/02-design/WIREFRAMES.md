# Wireframe Descriptions

Text descriptions of **proposed** screens, not screenshots. Loading and error conventions are in [UI/UX](UI_UX_GUIDELINES.md).

```mermaid
flowchart LR
  L[Landing] --> S[Sign up / Login]
  S --> D[Donor home]
  S --> C[Explore]
  S --> A[Admin home]
  D --> N[Compose] --> R[Review] --> M[Map] --> ML[My listings]
  D --> V[Verify pickup]
  C --> LD[Listing detail] --> RS[Reserve] --> Q[Claim and QR]
```

| Screen (route) | Purpose and layout (top to bottom) | Actions | Data | Validation and states |
|---|---|---|---|---|
| Landing `/` | Intro: headline, two buttons, 3-step explainer | Go to sign up/login | None | Static |
| Sign up `/signup` | Role cards, name, email, password | Create account | Auth | Email format, password rules; verify notice |
| Login `/login` | Email, password | Sign in | Auth | Generic failure, rate limit notice |
| Donor home `/donor` | Metric tiles, incoming claims, listings | Create, open claim | Dashboard | Skeleton; empty prompt |
| Compose `/donor/new` | Text area (max 1,000 chars), Extract, Enter manually | Extract | Message | Non-empty; "AI unavailable" banner |
| Review `/donor/new/review` | Questions, field form, expiry and deadline, allergens | Edit, confirm | Extraction result | BR-01/02; inline errors |
| Map `/donor/listings/:id/location` | Address search, map, pin, confirm, publish | Drag, confirm | Listing, Maps | Geocode failure message |
| My listings `/donor/listings` | Cards with status and remaining/total | Edit, cancel | Listings | Confirm dialog on cancel |
| Incoming claims `/donor/claims` | Claim rows with quantity and status | Verify, confirm | Claims | Empty state |
| Verify `/donor/verify` | Camera view, paste field, result panel | Scan, confirm handover | Claim | Invalid/expired result panel |
| Explore `/claimer` | Filter bar, listing cards | Filter, open | Active listings | Pagination; empty state |
| Listing detail `/listings/:id` | Food, diet, allergens, expiry, deadline, area, quantity stepper | Reserve | Listing | 1 to remaining; 409 handling |
| My claim `/claimer/claims/:id` | Status, address and pin, QR, countdown | Get code, cancel, confirm receipt | Claim | Expired code; confirm dialog |
| History `/history` | List with status filter | Open item | Claims/listings | Empty state |
| Profile `/profile` | Details, verification badge, request review | Save, submit | Profile | Field errors |
| Admin home `/admin` | Counts | Open queues | Dashboard | Forbidden for non-admin |
| Verifications `/admin/verifications` | Table and detail panel | Approve, reject with note | Verifications | Note required on reject |
| Reports `/admin/reports` | Table and context | Resolve, dismiss | Reports | Empty state |
| Audit log `/admin/audit` | Filterable read-only table | Filter | Audit logs | Pagination |
