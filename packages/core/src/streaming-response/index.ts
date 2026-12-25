/*
 * Pure logic for a response that arrives as a stream: its lifecycle, and telling remote URLs
 * apart. Reading the stream is the app's job, through its AI client. Nothing here imports React,
 * so servers can call it.
 */

/**
 * Where a response is in its life. The values are TanStack AI's chat status (`ChatClientState`),
 * so `useChat`'s `status` passes straight through.
 *
 * - `ready`: nothing is in flight. The text, if any, is final, whether the model finished or the
 *   reader stopped it.
 * - `submitted`: requested, and nothing has arrived.
 * - `streaming`: the reply is arriving.
 * - `error`: the request failed. Text that arrived stays.
 */
type ResponseStatus = "ready" | "submitted" | "streaming" | "error";

/** Whether more text can still arrive. */
const isResponseBusy = (status: ResponseStatus) =>
  status === "submitted" || status === "streaming";

/** Whether the response has finished, successfully or not. */
const isResponseSettled = (status: ResponseStatus) => !isResponseBusy(status);

/**
 * Whether to show a waiting state: a request is in flight and there is nothing to read yet. Text
 * always ends the wait, even under `submitted`, which a chat that is reopening or closing its
 * stream can report over a finished reply. A waiting row there would push the text down and back.
 */
const isResponsePending = (status: ResponseStatus, text: string) =>
  isResponseBusy(status) && text.trim() === "";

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

export { isRemoteUrl, isResponseBusy, isResponsePending, isResponseSettled };

export type { ResponseStatus };
