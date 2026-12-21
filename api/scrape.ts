// api/scrape.ts
//
// A single endpoint: call it with a target URL, it fetches that page through
// ZenRows (so it works even on pages that block a plain request) and lands
// the result as a row in a Supabase table.
//
// Call it like:
//   GET /api/scrape?url=https://www.scrapingcourse.com/cloudflare-challenge&secret=YOUR_ENDPOINT_SECRET
//
// or with the secret as a header instead of a query param:
//   curl -H "x-endpoint-secret: YOUR_ENDPOINT_SECRET" \
//     "https://your-deployment.vercel.app/api/scrape?url=https://example.com"

import { ZenRows } from "zenrows";
import { createClient } from "@supabase/supabase-js";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // --- Auth: a shared secret so strangers can't hit this and burn your credits ---
    const providedSecret =
      request.headers.get("x-endpoint-secret") ?? url.searchParams.get("secret");
    if (!process.env.ENDPOINT_SECRET || providedSecret !== process.env.ENDPOINT_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // --- Input: which page to scrape ---
    const targetUrl = url.searchParams.get("url");
    if (!targetUrl) {
      return Response.json(
        { error: 'Missing "url" query parameter, e.g. ?url=https://example.com' },
        { status: 400 },
      );
    }

    // --- Fetch the page through ZenRows ---
    // JS rendering and premium proxies are both forced on because the demo
    // target (a Cloudflare challenge page) fails without them. This is ZenRows'
    // most expensive tier (25 credits per request), so drop these options if
    // the pages you scrape don't need them.
    const zenrows = new ZenRows(process.env.ZENROWS_API_KEY!, { retries: 1 });

    let zrResponse: Response;
    try {
      zrResponse = await zenrows.get(targetUrl, {
        js_render: true,
        premium_proxy: true,
      });
    } catch (err) {
      return Response.json(
        { error: "ZenRows request threw", details: String(err) },
        { status: 502 },
      );
    }

    if (!zrResponse.ok) {
      return Response.json(
        { error: "ZenRows request failed", status: zrResponse.status },
        { status: 502 },
      );
    }
    const html = await zrResponse.text();

    // --- Insert the result into Supabase ---
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    const { data, error } = await supabase
      .from("scraped_pages")
      .insert({
        source_url: targetUrl,
        html,
        html_length: html.length,
      })
      .select("id, source_url, html_length, scraped_at")
      .single();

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
