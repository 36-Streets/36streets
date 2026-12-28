# 36 Streets

Redesign of the 36 Streets coffee website, served from `main` (root) by the Cloudflare Worker `36streets` at https://36streetsofficial.com. Every push to `main` deploys.

Single page: Hanoi wall hero (drip logo, swaying leaf shadows, passers-by), menu with cart, the "Our story" storybook, "Come sip with us" (locations, interiors carousel, Instagram wall) and Contact. Plain HTML/CSS/JS, no build step. lottie-web and Google Fonts load from CDNs.

Placeholders still to replace: interior photos, Instagram feed, Kirkland-only menu items, catering packages, Lynnwood phone/hours. Checkout is not connected.

## Contact form

The form posts to `/api/contact`, handled by `worker/index.js`, which emails it through Cloudflare Email Service. `wrangler.jsonc` configures the Worker and `.assetsignore` keeps those files off the public site.

Set up in the Cloudflare dashboard, not in this repo:

1. Onboard `36streetsofficial.com` for Email Sending.
2. Add and verify the owners' inbox as a destination address (the free plan sends only to verified ones).
3. On the `36streets` Worker, add a secret named `CONTACT_TO` with that address. For several, separate them with commas.

Until that is done, the form tells visitors to call instead.
