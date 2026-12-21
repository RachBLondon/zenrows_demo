// scripts/try.ts
//
// Run a recipe from scrape.config.ts and print what ZenRows returns.
//
//   npm run try -- [recipe] [url] [--save]
//
// Only needs ZENROWS_API_KEY. Add --save to also write the row to Supabase.

import { DEFAULT_RECIPE, recipes } from "../scrape.config.js";
import { fetchPage, savePage, ZenRowsError } from "../lib/scrape.js";

const PREVIEW_LENGTH = 2000;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

try {
  process.loadEnvFile(".env"); // Variables that are already set take priority.
} catch {
  // No .env file: fine when the variables are set as Codespaces secrets.
}

const args = process.argv.slice(2);
const save = args.includes("--save");
const [name = DEFAULT_RECIPE, urlArg] = args.filter((arg) => arg !== "--save");

if (!Object.hasOwn(recipes, name)) {
  fail(`No recipe called "${name}". Available: ${Object.keys(recipes).join(", ")}`);
}
const required = ["ZENROWS_API_KEY", ...(save ? ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] : [])];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) fail(`Missing ${missing.join(", ")}. Add it to .env and try again.`);

const recipe = recipes[name];
const url = urlArg ?? recipe.exampleUrl;
console.log(`Running "${name}" on ${url} ...`);
const started = Date.now();

try {
  const { content, credits } = await fetchPage(url, recipe);
  const text = "html" in content ? content.html : JSON.stringify(content.data, null, 2);

  console.log(`\n${text.slice(0, PREVIEW_LENGTH)}`);
  if (text.length > PREVIEW_LENGTH) console.log(`... (${text.length} characters in total)`);
  console.log(
    `\nFormat: ${"html" in content ? "HTML" : "JSON"} | ` +
      `Time: ${((Date.now() - started) / 1000).toFixed(1)}s | Credits: ${credits ?? "unknown"}`,
  );

  if (save) {
    const { data: row, error } = await savePage(url, content);
    if (error) fail(`Supabase insert failed: ${error.message}`);
    console.log(`Saved to Supabase as row ${row.id}`);
  } else {
    console.log("Nothing was saved. Add --save to write this to Supabase.");
  }
} catch (err) {
  fail(err instanceof ZenRowsError ? `${err.message}: ${err.body}` : `Failed: ${String(err)}`);
}
