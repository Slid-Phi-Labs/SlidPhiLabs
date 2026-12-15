import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { BUILD_MARK, header as shellHeader, dialog as shellDialog, footer as shellFooter, assets as shellAssets } from "./site-shell.mjs";

// The shared header now comes from content/truth.json through
// scripts/build-site.mjs (lib/site-shell.mjs is generated). Pages built
// from the truth file already carry it and are served untouched. Kept app
// pages (sign-in, payment, project homes) get the same header, guide
// dialog and stylesheet added here, so every page shares one look.
export const header = shellHeader;

export function renderLabPage(html) {
  if (!/<body\b/i.test(html) || !/<\/head>/i.test(html) || /<meta\b[^>]*http-equiv=["']refresh/i.test(html)) return html;
  if (html.includes(BUILD_MARK)) return html;
  const landing = /<header class="mast">[\s\S]*?<\/header>/i;
  const branded = landing.test(html)
    ? html.replace(landing, () => shellHeader)
    : html.replace(/<body\b[^>]*>/i, (tag) => tag + "\n" + shellHeader);
  // Kept pages also get the shared footer (with #ImpressiveCompression and @slidphilabs),
  // unless the page already carries it.
  const withFooter = branded.includes('class="sp-footer"') ? branded : branded.replace(/<\/body>/i, shellFooter + "\n</body>");
  return withFooter.replace(/<\/head>/i, shellAssets + "</head>").replace(/<\/body>/i, shellDialog + "\n</body>");
}

export function readSiteFile(file) {
  const data = readFileSync(file);
  return extname(file).toLowerCase() === ".html" ? Buffer.from(renderLabPage(data.toString("utf8"))) : data;
}
