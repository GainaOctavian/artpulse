// Run: node tools/build.mjs after editing data/ by hand. Writes the calendar feeds, sitemap.xml and e/<event>.html, in both languages.
// /admin/ does the same thing when it publishes. The preview pictures (e/<event>.jpg) are drawn only by /admin/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
(0, eval)(read("js/utils.js"));
const files = globalThis.ArtpulseUtils.generatedFiles(JSON.parse(read("data/events.json")), JSON.parse(read("data/site.json")), JSON.parse(read("data/en.json")));
mkdirSync(new URL("e/", root), { recursive: true });
for (const [path, content] of Object.entries(files)) writeFileSync(new URL(path, root), content);
console.log(`${Object.keys(files).length} files written`);
