# 36 Streets

Redesign of the 36 Streets coffee website, served from `main` (root) by the Cloudflare Worker `36streets` at https://36streetsofficial.com. Every push to `main` deploys.

Single page: Hanoi wall hero (drip logo, swaying leaf shadows, passers-by), menu with cart, the "Our story" storybook, "Come sip with us" (locations, interiors carousel, Instagram wall) and Contact. Plain HTML/CSS/JS, no build step. lottie-web and Google Fonts load from CDNs.

Placeholders still to replace: interior photos, Instagram feed, Kirkland-only menu items, Lynnwood phone/hours. Checkout is not connected.

Catering packages match the shop's ezCater pages and link there to order. Their prices are written in the menu, not read from Clover, so update them when ezCater changes.

## Contact form

The form posts to `/api/contact`, handled by `worker/index.js`, which emails it through Cloudflare Email Service. `wrangler.jsonc` configures the Worker and `.assetsignore` keeps those files off the public site.

Set up in the Cloudflare dashboard, not in this repo:

1. Onboard `36streetsofficial.com` for Email Sending.
2. Add and verify the owners' inbox as a destination address (the free plan sends only to verified ones).
3. On the `36streets` Worker, add a secret named `CONTACT_TO` with that address. For several, separate them with commas.

Until that is done, the form tells visitors to call instead.

## Menu prices from Clover

`/api/menu` (`worker/menu.js`) reads the owners' Clover register, read only, and gives the page prices and sold-out status. The page asks for it after it loads. Names, descriptions, photos and which items appear stay in `menu/menu.js`. Any item without an exact match in Clover keeps its written price, and so does everything until the secrets are set. Changes in Clover show up within a few minutes.

Secrets on the `36streets` Worker, never in this repo:

- `CLOVER_KIR_MERCHANT`, `CLOVER_KIR_TOKEN`: Kirkland's merchant id and an API token with Inventory read only.
- `CLOVER_LYN_MERCHANT`, `CLOVER_LYN_TOKEN`: the same for Lynnwood. If both shops share one Clover account, use the same values.

`worker/menu-map.js` says which Clover item is which. Items it can't match are listed in the Worker's logs; pin them there by Clover item id.
