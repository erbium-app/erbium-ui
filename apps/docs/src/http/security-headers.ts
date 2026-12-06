export const securityHeaders = {
  "Content-Security-Policy":
    "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
} as const;

// Prerendered pages include inline theme and hydration scripts. Check the
// stricter policy in browsers before enforcing it with hashes or nonces.
const reportOnlyPolicy = [
  securityHeaders["Content-Security-Policy"],
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
].join("; ");

export const withSecurityHeaders = (response: Response): Response => {
  const headers = new Headers(response.headers);

  for (const [name, value] of Object.entries(securityHeaders)) {
    headers.set(name, value);
  }

  if (
    import.meta.env.PROD &&
    headers.get("Content-Type")?.startsWith("text/html") === true
  ) {
    headers.set("Content-Security-Policy-Report-Only", reportOnlyPolicy);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
