/*
 * Session response checks and the URL check for model output. Nothing here imports React, so
 * servers can call it too.
 */
import type { SessionItem, SessionView } from "#session/index";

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

/** Whether the session is working on a turn. */
const isResponseBusy = (view: Pick<SessionView, "state">) =>
  view.state === "working";

/** The visible text of a response row: settled Text first, then its preview. */
const responseText = (row: SessionItem) =>
  row.item?._tag === "Text" ? row.item.text : (row.preview?.text ?? "");

/**
 * Whether a response is still waiting for its first text: a working turn with no row yet, or
 * the running or streaming row of its current attempt without text.
 */
const isResponsePending = (view: SessionView, row?: SessionItem) => {
  if (!isResponseBusy(view)) {
    return false;
  }

  if (row === undefined) {
    return true;
  }

  if (view.turn?.attemptId !== row.attemptId) {
    return false;
  }

  return (
    (row.status === "running" || row.status === "streaming") &&
    responseText(row).trim() === ""
  );
};

export { isRemoteUrl, isResponseBusy, isResponsePending };
