import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const distDir = path.resolve(process.cwd(), "dist");

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const files = walk(distDir);
const fontFiles = files.filter((file) => /\.(woff|woff2)$/i.test(file));
if (fontFiles.length > 3) {
  console.error(`Expected at most 3 self-hosted font files in dist/, found ${fontFiles.length}`);
  process.exit(1);
}

for (const file of files) {
  if (!/\.(js|css|html|txt)$/i.test(file)) continue;
  const content = readFileSync(file, "utf8");
  const rel = path.relative(process.cwd(), file);

  if (/styleguide/i.test(content)) {
    console.error(`Forbidden dev-only reference "styleguide" found in production bundle: ${rel}`);
    process.exit(1);
  }
  if (/fonts\.googleapis|fonts\.gstatic/i.test(content)) {
    console.error(`Forbidden external font reference found in production bundle: ${rel}`);
    process.exit(1);
  }
}

console.log(
  `Production bundle audit passed (${files.length} files, ${fontFiles.length} self-hosted fonts, 0 styleguide references).`
);
