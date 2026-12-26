/*
 * Pure logic for a response that arrives as a stream: OpenCode's session status checks, the
 * session event reducer and the URL check for model output. Reading events is the app's job,
 * through its OpenCode client. Nothing here imports React, so servers can call it too.
 */
export * from "#opencode";

// A host that cannot exist, so a URL that keeps it is relative to the page.
const relativeHost = "relative.invalid";

/**
 * Whether a URL leaves the page's origin over the web, as `//host` and `https:` URLs do. A remote
 * image in model output loads as soon as it renders, so its URL can carry data away. A URL such as
 * `https:host` is relative only on a page with the same scheme, so it is resolved against both an
 * `https` and an `http` page.
 */
const isRemoteUrl = (url: string) =>
  ["https:", "http:"].some((scheme) => {
    try {
      const { host, protocol } = new URL(url, `${scheme}//${relativeHost}/`);

      return (
        (protocol === "http:" || protocol === "https:") && host !== relativeHost
      );
    } catch {
      return false;
    }
  });

export { isRemoteUrl };
