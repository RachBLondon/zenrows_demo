# ZenRows + Supabase starter

A forkable starting point for developers who want a ready-to-go cloud
environment for scraping a page into a database, without wiring up ZenRows
and Supabase by hand.

One endpoint. You call it with a URL, it fetches that page through ZenRows
(so it works even on pages that block a plain request) and writes the
result as a row in a Supabase table.

**Note: this README is a placeholder.** Still to do:
- Deploy button (needs the real GitHub repo URL once this is pushed)
- The actual 5-minute setup walkthrough
- Technical decisions, challenges, and potential improvements section
- The demo: a plain request failing against the target page, then this
  endpoint succeeding

## Quick reference (to expand into the real walkthrough)

1. Create a Supabase project, grab its URL and service role key
   (Project Settings > API).
2. Run `supabase/schema.sql` in the Supabase SQL editor to create the
   `scraped_pages` table.
3. Get a ZenRows API key from your ZenRows account.
4. Set `ZENROWS_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
   `ENDPOINT_SECRET` (see `.env.example`) as environment variables on Vercel.
5. Deploy. Call the endpoint:

```bash
curl "https://<your-deployment>.vercel.app/api/scrape?url=https://www.scrapingcourse.com/cloudflare-challenge&secret=<ENDPOINT_SECRET>"
```

6. Check the `scraped_pages` table in Supabase for the new row.
