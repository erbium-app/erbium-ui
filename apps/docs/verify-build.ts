import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

// Start's prerender preview must use the same output directory and platform
// configuration as the build. Otherwise stale HTML can reference missing assets.
const output = path.resolve(
  import.meta.dirname,
  process.argv[2] ?? "dist/client"
);

const files = await readdir(output, { recursive: true });
const pages = files.filter((file) => file.endsWith(".html"));

if (!pages.includes("index.html")) {
  throw new Error(`Missing prerendered home page in ${output}`);
}

const htmlByPage = new Map(
  await Promise.all(
    pages.map(
      async (file) =>
        [file, await readFile(path.join(output, file), "utf-8")] as const
    )
  )
);

const references = [...htmlByPage].map(([file, html]) => {
  const assets = [
    ...html.matchAll(
      /(?:src|href)="(?<asset>\/assets\/[^"?#]+)(?:[?#][^"]*)?"/gu
    ),
  ].flatMap((match) =>
    match.groups?.asset === undefined ? [] : [match.groups.asset]
  );

  if (assets.length === 0) {
    throw new Error(`No application assets in ${file}`);
  }

  return assets;
});

const assets = new Set(references.flat());

await Promise.all(
  [...assets].map(async (asset) => {
    await access(path.join(output, decodeURIComponent(asset)));
  })
);

// Links to this site, from Markdown, examples and the app itself, must reach a page that was
// built, or a file beside it, and a heading that is on that page.
const built = new Set(files);
const anchor = /<a\b[^>]*?\shref="(?<href>(?:\/(?!\/)|#)[^"]*)"/gu;

/** The built file a link opens, if there is one. `drop-trailing-slash` serves `page/index.html`. */
const linkedFile = (pathname: string) => {
  const file = decodeURIComponent(pathname).replaceAll(/^\/|\/$/gu, "");

  return [path.join(file, "index.html"), `${file}.html`, file].find(
    (candidate) => built.has(candidate)
  );
};

const isBroken = (href: string, from: string) => {
  const { hash, pathname } = new URL(href, "https://docs.invalid");
  const target = href.startsWith("#") ? from : linkedFile(pathname);

  if (target === undefined) {
    return true;
  }

  const html = htmlByPage.get(target);
  const id = decodeURIComponent(hash.slice(1));

  return html !== undefined && id !== "" && !html.includes(` id="${id}"`);
};

const brokenLinks = [...htmlByPage].flatMap(([file, html]) => {
  const hrefs = [...html.matchAll(anchor)].flatMap(
    (match) => match.groups?.href ?? []
  );

  return [...new Set(hrefs)].flatMap((href) =>
    isBroken(href, file) ? [`  ${href} in ${file}`] : []
  );
});

if (brokenLinks.length > 0) {
  throw new Error(`Broken internal links:\n${brokenLinks.join("\n")}`);
}

process.stdout.write(
  `Verified ${pages.length} prerendered pages and ${assets.size} referenced assets.\n`
);
