// scrape.config.ts
//
// This is the file to experiment with. Each recipe is a named set of ZenRows
// options. Try one without saving anything:
//
//   npm run try -- products
//   npm run try -- products https://www.scrapingcourse.com/ecommerce/page/2/
//
// The deployed endpoint uses the same recipes: /api/scrape?recipe=products&url=...
//
// To scrape your own page, copy a recipe, rename it and change exampleUrl. Then
// pick ONE of these for its options:
//
//   mode: "auto"                              ZenRows decides what the page needs
//   js_render: true                           The page needs JavaScript (5 credits)
//   js_render: true, premium_proxy: true      The page also blocks bots (25 credits)
//
// If ZenRows says "this domain needs JavaScript rendering or premium proxies",
// move down this list. Never combine mode: "auto" with the other two.
//
// All available options: https://docs.zenrows.com/fetch/api-reference

import type { ZenRows } from "zenrows";

export type ZenRowsOptions = NonNullable<Parameters<ZenRows["fetch"]>[1]>;

export interface Recipe {
  /** The page `npm run try` uses when you don't give it a URL. */
  exampleUrl: string;
  options: ZenRowsOptions;
}

export const DEFAULT_RECIPE = "html";

export const recipes: Record<string, Recipe> = {
  // The whole page as HTML. JS rendering and premium proxies are both forced on
  // because this Cloudflare challenge page fails without them. This is ZenRows'
  // most expensive tier (25 credits per request).
  html: {
    exampleUrl: "https://www.scrapingcourse.com/cloudflare-challenge",
    options: {
      js_render: true,
      premium_proxy: true,
    },
  },

  // Only the fields you name, as JSON. Each value is a CSS selector; add
  // "@href" (or any attribute) to get the attribute instead of the text.
  // mode "auto" starts cheap and only adds rendering or proxies if needed, so
  // don't combine it with js_render or premium_proxy.
  products: {
    exampleUrl: "https://www.scrapingcourse.com/ecommerce/",
    options: {
      mode: "auto",
      css_extractor: JSON.stringify({
        names: ".product .product-name",
        prices: ".product .product-price",
        links: ".product a.woocommerce-LoopProduct-link @href",
      }),
    },
  },

  // A page that is empty until its JavaScript runs. js_render opens it in a real
  // browser, and wait_for holds on until the first product name has appeared.
  // If a site still blocks you, add premium_proxy: true below js_render.
  javascript: {
    exampleUrl: "https://www.scrapingcourse.com/javascript-rendering",
    options: {
      js_render: true,
      wait_for: ".product-name",
      css_extractor: JSON.stringify({
        names: ".product-name",
        prices: ".product-price",
      }),
    },
  },

  // A page that blocks bots. It needs both options: js_render to run the
  // challenge in a real browser, and premium_proxy to look like a home visitor.
  // The same page as html above, but keeping one field instead of everything.
  protected: {
    exampleUrl: "https://www.scrapingcourse.com/cloudflare-challenge",
    options: {
      js_render: true,
      premium_proxy: true,
      css_extractor: JSON.stringify({
        message: "#challenge-title",
      }),
    },
  },
};
