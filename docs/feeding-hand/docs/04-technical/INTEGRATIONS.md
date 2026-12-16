# Integrations (Planned; none implemented)

Check provider documentation for current quotas and prices; none are quoted here.

## OpenAI API
- **Purpose:** Extract listing fields from donor text.
- **Data:** Message, current time and timezone out; structured fields back. No account data.
- **Auth/config:** `OPENAI_API_KEY`, `OPENAI_MODEL` (TBD), server only.
- **Failure:** 10 s timeout, one retry on transient errors, then manual form.
- **Limits/cost:** Per-user limit, input cap, budget alert.
- **Risks:** Prompt injection; donors typing personal data.
- **Fallback:** Manual entry. Strict structured output requires every property in `required` and `additionalProperties: false`; nullable fields use a null type.

## Google Maps Platform
- **Purpose:** Place suggestions, geocoding, map and pin confirmation.
- **Data:** Address text and coordinates.
- **Auth/config:** Browser key (referrer and API restricted) and server key (API restricted); map ID.
- **Failure:** Keep address, listing stays unpublished.
- **Limits/cost:** Billing account required; set quotas and alerts; use autocomplete sessions.
- **Risks:** Key theft, wrong geocode.
- **Fallback:** Manual pin placement. Use the current Places (New) and advanced marker APIs rather than legacy `Autocomplete` and `Marker`.

## Supabase
- **Purpose:** Database, authentication, verification email, optional realtime and storage.
- **Data:** All application data.
- **Auth/config:** Project URL, publishable key (browser), secret key (server). Legacy `anon`/`service_role` keys are being deprecated by the end of 2026, so do not use them.
- **Failure:** Show outage message; no offline writes.
- **Limits/cost:** Plan limits, including auth email sending; configure custom SMTP before real users.
- **Risks:** Missing RLS or grants, leaked secret key.
- **Fallback:** None for the database.

## QR libraries (`qrcode`, `html5-qrcode`)
- **Purpose:** Render and scan in the browser.
- **Data:** Opaque payload only; no network calls intended.
- **Failure:** Paste-code field when camera is denied or unsupported.
- **Cost:** Open source.
- **Risks:** Check maintenance status of `html5-qrcode` before adopting.
- **Fallback:** Manual code entry.

## Authentication and notifications
Email and password through Supabase Auth; no social login planned. No notification service: in-app status only.
