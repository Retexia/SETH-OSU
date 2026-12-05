# Storefront website

A simple, static website that reads products and business details **live** from Supabase.
Every change in the database shows on the site the next time a page is opened. No rebuild needed.

## Links

| Page | URL |
|---|---|
| Store (all products + contact) | `https://YOUR-DOMAIN/<customer_id>` |
| Product page | `https://YOUR-DOMAIN/<customer_id>/<product_id>` |
| Privacy policy (for Meta ads) | `https://YOUR-DOMAIN/<customer_id>/privacy` |
| Terms & delivery | `https://YOUR-DOMAIN/<customer_id>/terms` |

`customer_id` is `feeder.customers.user_id`. `product_id` is `lingo_feeder.products.product_id`.

## Where the data comes from

- Business name, phone, address, location, call hours, delivery days, about → `feeder.customers`
  (if `business_name` is empty, the customer's `name` is used)
- Product name, descriptions, picture, ingredients, how to use, precautions, benefits, FAQs, delivery fee → `lingo_feeder.products`
- Price → `feeder.customer_products.price` for that customer if set, otherwise `lingo_feeder.products.price`
- Store page lists the customer's own products (`feeder.customer_products`); if they have none, all active products.
- Inactive products (`active = false`) are not shown.

The browser calls three read-only functions (`public.storefront_business`, `storefront_products`,
`storefront_product`, see `../supabase/migrations/`). They return only public fields, so the
publishable key in `assets/config.js` cannot read the tables directly.

## Deploy (pick one, all free)

The site needs "send every path to index.html", which is already configured:

- **Vercel**: import this repo, set *Root Directory* to `site`, framework "Other", no build command. (`vercel.json`)
- **Netlify**: new site from Git, *Base directory* `site`, no build command, publish directory `site`. (`_redirects`)
- **Cloudflare Pages**: build output directory `site`, no build command (it serves `index.html` for unknown paths automatically).

Then add your own domain in the host's settings if you want one.

## Run locally

Any static server that falls back to `index.html`, e.g. `npx serve -s site`.
