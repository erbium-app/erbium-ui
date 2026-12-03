/*
 * Pure logic for a response that arrives as a stream: its lifecycle, and telling remote URLs
 * apart. Reading the stream is the app's job, through its AI client. Nothing here imports React,
 * so servers can call it.
 */

/**
 * Where a response is in its life.
 *
 * - `idle`: nothing has been requested.
 * - `pending`: requested, and no text has arrived.
 * - `streaming`: text is arriving.
 * - `complete`: the text is final, whether the model finished or the reader stopped it.
 * - `error`: the stream failed. Text that arrived stays.
 */
type ResponseStatus = "idle" | "pending" | "streaming" | "complete" | "error";

/** Whether more text can still arrive. */
const isResponseBusy = (status: ResponseStatus) =>
  status === "pending" || status === "streaming";

/** Whether the response has finished, successfully or not. */
const isResponseSettled = (status: ResponseStatus) =>
  status === "complete" || status === "error";

/** Whether to show a waiting state: a request is in flight and there is nothing to read yet. */
const isResponsePending = (status: ResponseStatus, text: string) =>
  status === "pending" || (status === "streaming" && text.trim() === "");

// A host that cannot exist, so a URL that keeps it is relative to the page.
const relativeHost = "relative.invalid";

/**
 * Whether a URL leaves the page's origin over the web, as `//host` and `https:` URLs do. A remote
 * image in model output loads as soon as it renders, so its URL can carry data away.
 */
const isRemoteUrl = (url: string) => {
  try {
    const { host, protocol } = new URL(url, `https://${relativeHost}/`);

    return (
      (protocol === "http:" || protocol === "https:") && host !== relativeHost
    );
  } catch {
    return false;
  }
};

export { isRemoteUrl, isResponseBusy, isResponsePending, isResponseSettled };

export type { ResponseStatus };
