# 36 Streets

Redesign of the 36 Streets coffee website, served from `main` (root) by the Cloudflare Worker `36streets` at https://36streetsofficial.com. Every push to `main` deploys.

Single page: Hanoi wall hero (drip logo, swaying leaf shadows, passers-by), menu with cart, the "Our story" storybook, "Come sip with us" (locations, interiors carousel, Instagram wall) and Contact. Plain HTML/CSS/JS, no build step. lottie-web and Google Fonts load from CDNs.

Placeholders still to replace: Kirkland-only menu items. The shop photos in `carousel/` are crops (1210x756 WebP) of the owners' own photos. Checkout is not connected.

Catering packages match the shop's ezCater pages and link there to order. Their prices are written in the menu, not read from Clover, so update them when ezCater changes.

## Shop hours

Hours, addresses and phone numbers are written in the Contact cards in `index.html` and match each shop's Google Maps listing as of 2026-12-28. They don't update by themselves yet. A link under each shop opens its Google listing for the latest hours. A holiday line has a `data-until` date (its last day, Seattle time) and disappears after it.

## Contact form

The form posts to `/api/contact`, handled by `worker/index.js`, which emails it through Cloudflare Email Service. `wrangler.jsonc` configures the Worker and `.assetsignore` keeps those files off the public site.

Set up in the Cloudflare dashboard, not in this repo:

1. Onboard `36streetsofficial.com` for Email Sending.
2. Add and verify the owners' inbox as a destination address (the free plan sends only to verified ones).
3. On the `36streets` Worker, add a secret named `CONTACT_TO` with that address. For several, separate them with commas.

Until that is done, the form tells visitors to call instead.

## Homepage pop-ups

Made and scheduled in Studio (`/studio/`, **Website pop-up**). `worker/popups.js` keeps them, with their pictures, in a Durable Object that Cloudflare creates on deploy, so there is nothing to set up for storage. The homepage asks `/api/popups` for the one that is up today and loads `popup/popup.js` only when there is one.

- `popup/fields.js`: the fields and limits of each kind. Studio's form and the Worker's checks both read it.
- `popup/popup.js`, `popup/popup.css`: how a pop-up looks. Studio's preview uses the same files.
- Studio's **Export** panel turns the open pop-up into PNGs or MP4 videos for Instagram, stories and screens (`studio/popup-export.js`). `studio/popup-paint.js` paints the card from `popup.css` as the browser lays it out; a new kind of CSS effect there has to be added to the painter too. `studio/mp4-muxer.js` is a third-party file (MIT). Menus, promos and logo screens export the same way from `studio/index.html` (`exportPNG`, `exportMP4`), drawn with HTML-in-Canvas, which needs a recent Chrome. In a video, anything that moves must take its time from the clock passed to it (`filmClock`), not from `performance.now` or `setTimeout`. `studio/video.js` is the encoder both use.
- Days are Seattle days. If two overlap, the one that starts later shows.

Sign-in is Cloudflare Access, which emails a one-time code. Until it is set up, nobody can save a pop-up, and Studio's other designs stay in the browser they were made in. In the Cloudflare dashboard:

1. Open **Zero Trust** and choose a team name if there isn't one. Under **Integrations > Identity providers**, add **One-time PIN**; new accounts don't have it.
2. Under **Access controls > Applications**, add a **self-hosted** application for `36streetsofficial.com` with the path `api/studio`. Leave the rest of the site out of it.
3. Give it an **Allow** policy that lists the email addresses of the people who may use Studio, with **One-time PIN** as the only login method.
4. On the `36streets` Worker, under **Settings > Variables and secrets**, add `ACCESS_TEAM` (such as `yourteam.cloudflareaccess.com`) and `ACCESS_AUD` (the application's **Application Audience (AUD) Tag**).

`/studio/` itself asks for the sign-in too (`worker/gate.js`). Signing in leaves a cookie that opens the page until the sign-in ends; saving still relies on Access alone. Don't add `/studio` to the Access application: TVs play their links at `/studio/tv`, which has to open without a sign-in and only shows the design in the link. This keeps visitors out of the tool, but its code is public in this repo.

To add or remove a person later, edit the policy. Someone removed can't save from then on, but the page itself may keep opening for them until their sign-in ends. Pull request previews have no sign-in and their own empty storage, so anyone with a preview's address can try things there without touching the real ones.

A promo code on a pop-up or a promo is one object, described at `CODE` in `popup/fields.js`: a typed code or a QR code, and whether it works online, in store or both. QR codes are made in the browser by `popup/qr.js`, which the homepage only loads when today's pop-up has one. It only shows the code; the discount itself is set up in Clover.

## Campaigns

Made in Studio (`/studio/`, **Campaign**): promos in an order, one thing a visit, with a line for people who take a promo and one for people who don't. One campaign is on at a time. It lives beside the pop-ups (`worker/campaigns.js`, same storage and sign-in), and the homepage gets it with them from `/api/popups`.

- `popup/campaign.js`: what a campaign is, its limits and its wording. Studio, the Worker and the homepage all read it.
- `popup/live.js` picks what this visitor sees and `popup/hero.js` shows it, in the hero or as a pop-up. Studio's preview (`popup/hero-preview.html`) uses the same file.
- `studio/campaigns.js`: the editor. It sits in a shadow root, so Studio's styles don't reach it.
- Where a visitor is in the campaign is kept only in their own browser (`camp36` in localStorage), and a visit ends after 30 minutes away. Another device or a cleared browser starts over. A scheduled pop-up goes first, and the campaign waits for the next visit.
- "Takes it" means signed up, tapped the button or copied the code. The site can't see what someone ordered, so "ordered before" always follows No until Clover orders can be read.
- A sign-up code is never in the page. `/api/campaign/join` gives it out once someone leaves an email or phone number. That keeps it from being read off the page, not from being passed on. Studio lists who signed up, and the owners can remove a person there. Phone numbers are only kept; no texts are sent.
- The email step sends one email, right after someone signs up. Cloudflare only delivers to customers on its Workers Paid plan; without it, people still see their code on the page. Previews never send.
- Codes only show. The discounts are set up in Clover, and its own automatic offers, if switched on, come on top of these.

## Promo codes in the cart

The cart's **Promo code** field asks `/api/promo` (`worker/popups.js`), which knows the typed codes on the pop-ups and the campaign that are running today. A code that is only on a promo picture or a flyer isn't in that list. An accepted code stays with the cart and shows the pop-up's discount, small print and last day.

Nothing is taken off the subtotal, because checkout isn't connected: the cart tells people to show the code at the counter, or that an online-only code has to wait. When checkout opens, the discount has to be applied there, and the words in `HOW` in `menu/menu.js` have to change.

## Studio's saved designs

Menus, promos, logo screens and the pictures uploaded for them are kept on the website too, by `worker/designs.js` in a Durable Object of its own, behind the same sign-in. There is nothing extra to set up.

- `studio/cloud.js` keeps a working copy in the browser and sends each change on. With no sign-in or no connection, work stays in the browser and goes up later. That includes designs made before this existed.
- When two people change the same design, both versions are kept: the first one saved keeps the name, the other becomes a second version.
- Uploaded pictures are public to anyone who has their address, so TVs can show them. The address can't be guessed.

## Menu prices from Clover

`/api/menu` (`worker/menu.js`) reads the owners' Clover register, read only, and gives the page prices and sold-out status. The page asks for it after it loads. Names, descriptions, photos and which items appear stay in `menu/menu.js`. Any item without an exact match in Clover keeps its written price, and so does everything until the secrets are set. Changes in Clover show up within a few minutes.

Secrets on the `36streets` Worker, never in this repo:

- `CLOVER_KIR_MERCHANT`, `CLOVER_KIR_TOKEN`: Kirkland's merchant id and an API token with Inventory read only.
- `CLOVER_LYN_MERCHANT`, `CLOVER_LYN_TOKEN`: the same for Lynnwood. If both shops share one Clover account, use the same values.

`worker/menu-map.js` says which Clover item is which. Items it can't match are listed in the Worker's logs; pin them there by Clover item id.

### Where each item is sold

Studio's "Filter by" dropdown (In-store Kirkland, In-store Lynnwood, Online, Catering) reads the labels on the items in Clover, which its API calls tags. Give an item every label that fits, in each shop's Clover:

- `In-store Kirkland`, `In-store Lynnwood`, `Online`, `Catering`. Capitals and extra words don't matter. A plain `In-store` means the shop whose Clover it is in.
- An item without one of these goes by the website's menu: its shops and online, or catering for the catering packages.

The words it looks for are `PLACES` in `worker/menu-map.js`; the dropdown's choices are `menu.places` in the brand pack. The labels only steer Studio, not what the website itself sells.

### The same menu in Studio

Studio (`studio/`) has no item list of its own. It loads `menu/menu.js` for names, pictures, sizes and shops, and `/api/menu` for prices and sold-out marks, so its menu boards, promos, Media and pop-up picker match the website. `studio/brands/36streets/brand.js` only adds the short ingredient lines used on boards.

- Each design shows one shop's prices ("Prices for"). Items that shop doesn't sell are left off its boards.
- A name or price typed in Studio stays until the owner taps **Use it** next to that price. Everything else follows the menu.
- TV screens check for new prices every 5 minutes. "Sold out" shows on TV formats only.
- A price filled in on a pop-up is a copy and doesn't follow later changes.

## Instagram wall

`/api/instagram` (`worker/instagram.js`) reads the latest 24 posts of @36streetsofficial through Meta's official API, read only, and serves small copies of the pictures. New posts show up within about 15 minutes. Until the key is set, the wall shows the placeholder pictures in `ig/`.

One secret on the `36streets` Worker, never in this repo: `INSTAGRAM_TOKEN`. To make it, or to replace it:

1. At https://developers.facebook.com/apps, open the shop's app. If there is none, create one with the use case **Manage messaging & content on Instagram** and connect the shop's business portfolio.
2. Go to **Use cases > Customize > API setup with Unified login**. The first time, select **Create new configuration > Create from template**. Its preview should say that the token never expires.
3. Under **Generate access tokens**, add @36streetsofficial as an Instagram Tester. Accept the invite on instagram.com in a browser: **Settings > Website permissions > Apps and websites > Tester invites**.
4. Select **Generate token** next to the account, choose the shop's portfolio and Instagram account, and copy the token. Meta shows it once.
5. In Cloudflare, open **Workers & Pages > 36streets > Settings > Variables and secrets** and save it as the secret `INSTAGRAM_TOKEN`.

The app can stay in Development mode and needs no App Review, because it only reads the shop's own account. The key stops working if the app is removed from the portfolio or the Instagram account moves to another one. The Worker checks it every Monday and emails `CONTACT_TO` if Meta refuses it.
