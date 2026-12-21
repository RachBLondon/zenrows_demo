// lib/scrape.ts
//
// The fetch and save steps, shared by the deployed endpoint (api/scrape.ts) and
// the local experiment command (scripts/try.ts), so both behave the same way.

import { ZenRows } from "zenrows";
import { createClient } from "@supabase/supabase-js";
import type { Recipe } from "../scrape.config.js";

/** HTML recipes fill `html`; recipes that return JSON fill `data`. */
export type PageContent = { html: string } | { data: unknown };

/** ZenRows options that make it return JSON instead of the page's HTML. */
const JSON_OPTIONS = ["css_extractor", "extract", "outputs", "json_response"];

export class ZenRowsError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`ZenRows returned ${status}`);
  }
}

export async function fetchPage(
  url: string,
  recipe: Recipe,
): Promise<{ content: PageContent; credits: string | null }> {
  const zenrows = new ZenRows(process.env.ZENROWS_API_KEY!, { retries: 1 });
  const response = await zenrows.fetch(url, recipe.options);
  const body = await response.text();
  if (!response.ok) throw new ZenRowsError(response.status, body);

  // ZenRows doesn't reliably label extracted data as JSON in the content type,
  // so check which options were used as well.
  const isJson =
    JSON_OPTIONS.some((option) => recipe.options[option]) ||
    response.headers.get("content-type")?.includes("application/json");
  return {
    content: isJson ? { data: JSON.parse(body) } : { html: body },
    credits: response.headers.get("x-request-credits"),
  };
}

export async function savePage(sourceUrl: string, content: PageContent) {
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const table = supabase.from("scraped_pages");

  return "html" in content
    ? table
        .insert({ source_url: sourceUrl, html: content.html, html_length: content.html.length })
        .select("id, source_url, html_length, scraped_at")
        .single()
    : table
        .insert({ source_url: sourceUrl, data: content.data })
        .select("id, source_url, data, scraped_at")
        .single();
}
