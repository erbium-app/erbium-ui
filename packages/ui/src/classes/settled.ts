/*
 * Controls that belong to a finished response, such as copy and retry. While text can still
 * arrive they keep their place, so nothing moves when it ends, but they are invisible, out of the
 * tab order and out of the accessibility tree; once it has ended they fade in. A part sets
 * `data-busy` from the response's status.
 */
const settledClassName =
  "transition-opacity duration-150 ease-ui-out motion-reduce:transition-none data-busy:pointer-events-none data-busy:invisible data-busy:opacity-0";

export { settledClassName };
