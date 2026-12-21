// api/scrape.ts
//
// A single endpoint: call it with a target URL, it fetches that page through
// ZenRows (so it works even on pages that block a plain request) and lands
// the result as a row in a Supabase table.
//
// What gets fetched is decided by the recipes in scrape.config.ts.
//
//   curl -H "x-endpoint-secret: YOUR_ENDPOINT_SECRET" \
//     "https://your-deployment.vercel.app/api/scrape?recipe=products&url=https://www.scrapingcourse.com/ecommerce/"

import { DEFAULT_RECIPE, recipes } from "../scrape.config.js";
import { fetchPage, savePage, ZenRowsError } from "../lib/scrape.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // --- Auth: a shared secret so strangers can't hit this and burn your credits ---
    const providedSecret =
      request.headers.get("x-endpoint-secret") ?? url.searchParams.get("secret");
    if (!process.env.ENDPOINT_SECRET || providedSecret !== process.env.ENDPOINT_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // --- Input: which page to scrape, and which recipe to use ---
    const targetUrl = url.searchParams.get("url");
    if (!targetUrl) {
      return Response.json(
        { error: 'Missing "url" query parameter, e.g. ?url=https://example.com' },
        { status: 400 },
      );
    }
    const recipeName = url.searchParams.get("recipe") ?? DEFAULT_RECIPE;
    if (!Object.hasOwn(recipes, recipeName)) {
      return Response.json(
        { error: `Unknown recipe "${recipeName}"`, available: Object.keys(recipes) },
        { status: 400 },
      );
    }

    // --- Fetch the page through ZenRows ---
    let page: Awaited<ReturnType<typeof fetchPage>>;
    try {
      page = await fetchPage(targetUrl, recipes[recipeName]);
    } catch (err) {
      return err instanceof ZenRowsError
        ? Response.json(
            { error: "ZenRows request failed", status: err.status },
            { status: 502 },
          )
        : Response.json(
            { error: "ZenRows request threw", details: String(err) },
            { status: 502 },
          );
    }

    // --- Insert the result into Supabase ---
    const { data, error } = await savePage(targetUrl, page.content);
    if (error) {
      return Response.json(
        { error: "Supabase insert failed", details: error.message },
        { status: 500 },
      );
    }

    // --- Short JSON summary ---
    return Response.json({ ok: true, row: data });
  },
};
