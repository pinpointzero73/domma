# Self-hosted Roboto

🔒 **Privacy**

*   `domma.css` no longer loads Roboto from Google Fonts. The same Roboto weights (300, 400, 500, 700 and 900, plus italics) ship inside the package as woff2 files under `dist/fonts/roboto/`, with the font's OFL licence, so a Domma page sends no visitor IPs to Google and needs no `fonts.googleapis.com` or `fonts.gstatic.com` CSP exception. Serve `dist/fonts/` beside `domma.css`; the CSS bundles, preset archives, kickstart files and `domma` CLI scaffolding already include it.

<!-- website -->

Domma now carries its own copy of Roboto, so pages look the same but no longer send visitor IPs to Google Fonts.
