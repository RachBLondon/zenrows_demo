# ZenRows + Supabase starter

Scrape a page into a database with one HTTP call, including pages that block
ordinary requests.

This is a forkable template: a single Vercel function that takes a URL, fetches
the page through [ZenRows](https://www.zenrows.com), and saves the HTML as a row
in a [Supabase](https://supabase.com) table.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FRachBLondon%2Fzenrows_demo&env=ZENROWS_API_KEY,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ENDPOINT_SECRET&envDescription=API%20keys%20and%20a%20secret%20you%20make%20up%20yourself&envLink=https%3A%2F%2Fgithub.com%2FRachBLondon%2Fzenrows_demo%23environment-variables&project-name=zenrows-supabase-starter&repository-name=zenrows-supabase-starter)

## See the difference

The demo target is
[scrapingcourse.com/cloudflare-challenge](https://www.scrapingcourse.com/cloudflare-challenge),
a practice page protected by a Cloudflare challenge. A plain request is blocked:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://www.scrapingcourse.com/cloudflare-challenge
# 403
```

The same page through this endpoint:

```json
{
  "ok": true,
  "row": {
    "id": "…",
    "source_url": "https://www.scrapingcourse.com/cloudflare-challenge",
    "html_length": 4283,
    "scraped_at": "2026-12-21T20:37:53.455896+00:00"
  }
}
```

The saved HTML contains "You bypassed the Cloudflare challenge! :D".

## Set up in 5 minutes

You need free accounts with Vercel and Supabase, and a ZenRows API key.

1. **Create the table.** Create a Supabase project, open its SQL Editor, paste in
   [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. "Success. No
   rows returned" means it worked.
2. **Collect your keys**, listed under [Environment variables](#environment-variables).
3. **Deploy.** Click the button above and fill in the four variables.
4. **Call your endpoint:**

   ```bash
   curl -H "x-endpoint-secret: YOUR_ENDPOINT_SECRET" \
     "https://YOUR_DEPLOYMENT.vercel.app/api/scrape?url=https://www.scrapingcourse.com/cloudflare-challenge"
   ```

5. **Check the result.** Open `scraped_pages` in the Supabase Table Editor to see
   the new row.

### Environment variables

| Variable | Where to find it |
|---|---|
| `ZENROWS_API_KEY` | Your [ZenRows dashboard](https://app.zenrows.com) |
| `SUPABASE_URL` | Supabase project settings, in the form `https://<project>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project settings, under API keys. It bypasses row level security, so keep it on the server. |
| `ENDPOINT_SECRET` | Make one up, for example with `openssl rand -hex 32` |

## Run it locally

Requires Node 20+ and the [Vercel CLI](https://vercel.com/docs/cli).

```bash
npm install
cp .env.example .env   # then fill in the four values
vercel dev
```

Then call `http://localhost:3000/api/scrape` as in step 4. Restart `vercel dev`
after changing `.env`.

## API

`GET /api/scrape?url=<page to scrape>`

Send your secret in the `x-endpoint-secret` header. `?secret=` also works for quick
tests, but query strings tend to end up in logs, so prefer the header. URL-encode
the target if it has its own query string.

| Status | Meaning |
|---|---|
| 200 | Page fetched and saved |
| 400 | `url` is missing |
| 401 | The secret is wrong or missing |
| 500 | The Supabase insert failed; see `details` |
| 502 | ZenRows couldn't fetch the page; see `status` or `details` |

## Technical decisions

- **One endpoint, no framework.** The logic fits in [`api/scrape.ts`](api/scrape.ts),
  so it is quick to read and easy to change after forking.
- **JavaScript rendering and premium proxies are always on.** The demo page fails
  without them. The trade-off is cost: this is ZenRows' top tier, at 25 credits per
  request. For easier pages, remove `js_render` and `premium_proxy` in
  `api/scrape.ts`.
- **A shared secret protects the endpoint.** Without one, anyone who found the URL
  could spend your ZenRows credits.
- **Row level security is on, with no policies.** The public Supabase key can't read
  or change scraped data. The function uses the service role key, which bypasses it.
- **Raw HTML is stored, not parsed fields.** The template works for any page, and you
  can parse later without paying to scrape again.

## Challenges

- **Protected pages need the right options.** With default settings, ZenRows returned
  an error saying this domain needs JavaScript rendering or premium proxies.
- **Response times vary.** Successful test requests took 5 to 25 seconds, but one
  failed with a 504 after nearly three minutes, including a retry. Callers should
  allow for slow responses and be ready to try again.
- **Concurrency limits apply.** Running several test requests at once led to a 429
  from ZenRows. Space out bulk jobs to fit your plan.
- **Most setup problems were configuration.** A wrong key, URL or missing table each
  fails at a different step, so the endpoint reports ZenRows and Supabase errors
  separately.
- **Working locally didn't mean working in production.** The endpoint ran under
  `vercel dev` but crashed once deployed, because `package.json` was missing
  `"type": "module"`. Testing the real deployment, not only the local server,
  caught it.

## Potential improvements

- **Lower the cost per page** with ZenRows' `mode: "auto"`, which starts with the
  cheapest setup and escalates only when needed. It also passed the demo page in a
  single test.
- **Scrape in the background** with a queue, so callers don't wait on slow pages.
- **Scrape on a schedule** with Vercel Cron, to track how a page changes.
- **Extract structured data** such as prices or titles alongside the HTML.
- **Validate URLs and handle duplicates**, for example by updating a page's existing
  row instead of adding a new one.
- **Add automated tests** with ZenRows and Supabase mocked.
