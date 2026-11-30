# Hotspot — landing page

A conversion-focused marketing site for a hotspot / ISP billing platform (MikroTik & Ruijie
provisioning, vouchers, PPPoE billing, Mobile Money payments, free SMS & USSD, white-label portals).

Built as a dependency-free static site:

- `index.html` — full single-page site (hero with live dashboard mock, offer marquee, advantages,
  **interactive USSD simulator**, feature suite, white-label portal preview, coverage, pricing,
  testimonials, referral, FAQ, lead-capture form, footer)
- `styles.css` — design system (dark "network ops" theme, lime/teal accents), fully responsive
- `app.js` — scroll reveals, animated counters, chart draw-in, mobile nav, pricing toggle,
  lead form validation, and the USSD demo state machine

## Run locally

```bash
python3 -m http.server 4173 --bind 0.0.0.0
# open http://localhost:4173
```

No build step and no dependencies.
