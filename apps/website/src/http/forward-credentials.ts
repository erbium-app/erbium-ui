const credentialHeaders = ["authorization", "cookie"] as const;

/** Copies the visitor's credentials onto a call the server makes on their behalf. */
export const forwardCredentials = (request: Request, incoming: Headers) => {
  for (const name of credentialHeaders) {
    const value = incoming.get(name);

    if (value !== null) {
      request.headers.set(name, value);
    }
  }

  return request;
};
