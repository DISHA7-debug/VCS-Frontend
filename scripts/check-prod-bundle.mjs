import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const distDir = path.resolve(process.cwd(), "dist");

// Production bundle budgets (enforced in CI via `npm run check:prod-bundle`)
const BUDGETS = {
  maxEntryJsBytes: 400 * 1024,
  maxEntryJsGzipBytes: 135 * 1024,
  maxLazyChunkBytes: 120 * 1024,
  maxTotalJsBytes: 750 * 1024,
  maxTotalCssBytes: 60 * 1024,
};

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
  console.error(
    `Expected at most 3 self-hosted font files in dist/, found ${fontFiles.length}`
  );
  process.exit(1);
}

let totalJsBytes = 0;
let totalCssBytes = 0;

for (const file of files) {
  const rel = path.relative(process.cwd(), file);

  if (/\.js$/i.test(file)) {
    const raw = readFileSync(file);
    const size = statSync(file).size;
    const gzSize = gzipSync(raw).byteLength;
    totalJsBytes += size;
    const base = path.basename(file);
    const isEntry = /^index-.*\.js$/.test(base);

    if (isEntry) {
      if (size > BUDGETS.maxEntryJsBytes) {
        console.error(
          `Entry JS chunk ${rel} (${(size / 1024).toFixed(1)} kB) exceeds budget (${(BUDGETS.maxEntryJsBytes / 1024).toFixed(1)} kB)`
        );
        process.exit(1);
      }
      if (gzSize > BUDGETS.maxEntryJsGzipBytes) {
        console.error(
          `Entry JS chunk ${rel} gzip (${(gzSize / 1024).toFixed(1)} kB) exceeds budget (${(BUDGETS.maxEntryJsGzipBytes / 1024).toFixed(1)} kB)`
        );
        process.exit(1);
      }
    } else if (size > BUDGETS.maxLazyChunkBytes) {
      console.error(
        `Lazy JS chunk ${rel} (${(size / 1024).toFixed(1)} kB) exceeds budget (${(BUDGETS.maxLazyChunkBytes / 1024).toFixed(1)} kB)`
      );
      process.exit(1);
    }
  }

  if (/\.css$/i.test(file)) {
    totalCssBytes += statSync(file).size;
  }

  if (!/\.(js|css|html|txt)$/i.test(file)) continue;
  const content = readFileSync(file, "utf8");

  if (/styleguide/i.test(content)) {
    console.error(
      `Forbidden dev-only reference "styleguide" found in production bundle: ${rel}`
    );
    process.exit(1);
  }
  if (/fonts\.googleapis|fonts\.gstatic/i.test(content)) {
    console.error(`Forbidden external font reference found in production bundle: ${rel}`);
    process.exit(1);
  }
}

if (totalJsBytes > BUDGETS.maxTotalJsBytes) {
  console.error(
    `Total JS (${(totalJsBytes / 1024).toFixed(1)} kB) exceeds budget (${(BUDGETS.maxTotalJsBytes / 1024).toFixed(1)} kB)`
  );
  process.exit(1);
}

if (totalCssBytes > BUDGETS.maxTotalCssBytes) {
  console.error(
    `Total CSS (${(totalCssBytes / 1024).toFixed(1)} kB) exceeds budget (${(BUDGETS.maxTotalCssBytes / 1024).toFixed(1)} kB)`
  );
  process.exit(1);
}

console.log(
  `Production bundle audit passed (${files.length} files, ${fontFiles.length} self-hosted fonts, total JS ${(totalJsBytes / 1024).toFixed(1)} kB, total CSS ${(totalCssBytes / 1024).toFixed(1)} kB, 0 styleguide references).`
);
