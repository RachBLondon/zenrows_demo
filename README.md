# ZenRows + Supabase starter

Scrape a page into a database with one HTTP call, including pages that block
ordinary requests.

This is a forkable template: a single Vercel function that takes a URL, fetches
the page through [ZenRows](https://www.zenrows.com), and saves the result as a row
in a [Supabase](https://supabase.com) table. Save the whole page as HTML, or only
the fields you choose as JSON.

**Experiment in your browser first:**

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/RachBLondon/zenrows_demo)

**Or deploy it as it is:**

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

## Experiment in Codespaces

You only need a ZenRows API key for this. Supabase and Vercel can wait.

1. **Open the Codespace** with the button above. If GitHub offers a field for
   `ZENROWS_API_KEY`, fill it in. Otherwise, add the key to the `.env` file once the
   editor opens.
2. **Run a recipe** in the terminal. This one pulls product names, prices and links
   from a practice shop, and costs 1 credit:

   ```bash
   npm run try -- products
   ```

   It prints what ZenRows returned, how long it took and the credits used. Nothing is
   saved.
3. **Change the recipe** in [`scrape.config.ts`](scrape.config.ts) and run it again.
   Each recipe is a named set of ZenRows options:

   ```ts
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
   ```

   To use another page, add its URL: `npm run try -- products https://example.com`.
   The [ZenRows docs](https://docs.zenrows.com/fetch/api-reference) list every option.
   See [Scrape your own page](#scrape-your-own-page) for the options to start with.
4. **Save a result** once you like it. Create the table (step 1 below), add your
   Supabase values to `.env`, then run `npm run try -- products --save`.
5. **Deploy your version.** Commit your changes, which GitHub saves to your own fork,
   then import that fork at [vercel.com/new](https://vercel.com/new) with the four
   [environment variables](#environment-variables). The Deploy Button deploys the
   original template, not your changes.

The endpoint uses the same recipes, so what you tested is what you deploy.

### Example recipes

Each one is a little harder than the last. Run any of them with
`npm run try -- <name>`:

| Recipe | What it shows | Credits |
|---|---|---|
| `products` | Extracting data from a simple page | 1 |
| `javascript` | Extracting data from a page that needs JavaScript | 5 |
| `protected` | Extracting data from a page that blocks bots | 25 |
| `html` (default) | Saving a whole page | 25 |

### Scrape your own page

Copy a recipe in `scrape.config.ts`, give it a new name, and change `exampleUrl`:

```ts
my_site: {
  exampleUrl: "https://example.com",
  options: {
    js_render: true,
  },
},
```

Save the file and run it by name. Keep the space after the two dashes:

```bash
npm run try -- my_site
```

With no `css_extractor`, you get the page's HTML. Use it to find the selectors you
need, then add them. For `options`, pick one of these:

| Options | When to use them | Credits | Example recipe |
|---|---|---|---|
| `mode: "auto"` | You're not sure what the page needs | 1 to 25 | `products` |
| `js_render: true` | The page is empty until its JavaScript runs | 5 | `javascript` |
| `js_render: true, premium_proxy: true` | The site also blocks bots | 25 | `protected` |

If ZenRows returns a 400 saying the domain needs JavaScript rendering or premium
proxies, move down the table. The error may name only one of them even when the site
needs both, so if one isn't enough, turn on both. Don't combine `mode: "auto"` with the other options, as
ZenRows rejects that.

## Deploy in 5 minutes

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

   Add `recipe=products` to use another recipe.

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
npm run try -- products   # test a recipe
vercel dev                # run the endpoint
```

Then call `http://localhost:3000/api/scrape` as in step 4. Restart `vercel dev`
after changing `.env`.

## API

`GET /api/scrape?url=<page to scrape>&recipe=<name>`

`recipe` is a name from `scrape.config.ts` and defaults to `html`. HTML goes in the
`html` column, and extracted fields go in the `data` column as JSON.

Send your secret in the `x-endpoint-secret` header. `?secret=` also works for quick
tests, but query strings tend to end up in logs, so prefer the header. URL-encode
the target if it has its own query string.

| Status | Meaning |
|---|---|
| 200 | Page fetched and saved |
| 400 | `url` is missing, or the recipe doesn't exist |
| 401 | The secret is wrong or missing |
| 500 | The Supabase insert failed; see `details` |
| 502 | ZenRows couldn't fetch the page; see `status` or `details` |

## Technical decisions

- **One endpoint, no framework.** The code is small enough to read in a few minutes
  and easy to change after forking.
- **Experiment first, deploy second.** Recipes live in one file, and the test command
  and the endpoint share the same code. You can try ideas with only a ZenRows key.
- **Recipes are chosen by name.** Callers can't send their own ZenRows options, so they
  can't switch on expensive ones you didn't plan for.
- **The `html` recipe forces JavaScript rendering and premium proxies.** The Cloudflare
  demo page fails without them. The trade-off is cost: this is ZenRows' top tier, at 25
  credits per request. The `products` recipe uses `mode: "auto"` instead, which only
  pays for what a page needs, and cost 1 credit in testing.
- **A shared secret protects the endpoint.** Without one, anyone who found the URL
  could spend your ZenRows credits.
- **Row level security is on, with no policies.** The public Supabase key can't read
  or change scraped data. The function uses the service role key, which bypasses it.
- **HTML and JSON have separate columns.** HTML works for any page and can be parsed
  later. JSON is smaller and can be queried straight away, but depends on selectors
  that may break if the site changes.

## Challenges

- **Protected pages need the right options.** With default settings, ZenRows returned
  an error saying this domain needs JavaScript rendering or premium proxies.
- **Response times vary.** Successful test requests took 5 to 25 seconds, but one
  failed with a 504 after nearly three minutes, including a retry. Callers should
  allow for slow responses and be ready to try again.
- **Extracted JSON arrived labelled as plain text.** The first version saved it in the
  wrong column, so the code now checks which ZenRows options were used as well.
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

- **Save one row per item**, so each product gets its own row instead of a list of
  names and a list of prices.
- **Scrape in the background** with a queue, so callers don't wait on slow pages.
- **Scrape on a schedule** with Vercel Cron, to track how a page changes.
- **Extract fields without selectors** using ZenRows' `extract` option, which works on
  sites ZenRows has prepared.
- **Validate URLs and handle duplicates**, for example by updating a page's existing
  row instead of adding a new one.
- **Add automated tests** with ZenRows and Supabase mocked.
