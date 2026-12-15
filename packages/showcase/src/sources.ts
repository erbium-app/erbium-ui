const sources = import.meta.glob<string>("./**/*.{tsx,ts}", {
  eager: true,
  import: "default",
  query: "?raw",
});

export const showcaseSource = (path: string) => {
  const source = sources[`./${path.replace(/^src\//u, "")}`];

  if (!source) {
    throw new Error(`Missing showcase source: ${path}`);
  }

  return source;
};
