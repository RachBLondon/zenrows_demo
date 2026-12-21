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

  john_lewis: {
    exampleUrl : "https://www.johnlewis.com/browse/electricals/hi-fi-audio-speakers/speakers/_/N-5dgy#intcmp=ic_20241025_speakersnavblock_sc_ele_a_navb_",
    options: { js_render: true, },
  }
};
