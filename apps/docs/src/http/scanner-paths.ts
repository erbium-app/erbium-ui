const scannerPaths = new Set([
  "/actuator/heapdump",
  "/api/config",
  "/api/v2/application.yml",
  "/app.yaml",
  "/appspec.yml",
  "/backup.zip",
  "/buildspec.yml",
  "/changelog.md",
  "/config.json",
  "/config/application.yml",
  "/config/aws.yml",
  "/config/databases.yml",
  "/config/secrets.yml",
  "/credentials.json",
  "/database.sql.gz",
  "/database_credentials.inc",
  "/db.tar.gz",
  "/dbdump.sql",
  "/docs.json",
  "/graphiql",
  "/htdocs.zip",
  "/localhost.key",
  "/makefile",
  "/public_html.zip",
  "/server.key",
  "/serviceaccountcredentials.json",
  "/sftp-config.json",
  "/storage/logs/lumen.log",
  "/terraform.tfstate.backup",
  "/v3/api-docs",
  "/var/task/amplify.yaml",
  "/vendor/composer/installed.json",
]);

const scannerSegments =
  /(?:^|\/)(?:wp-admin|wp-content|wp-includes)(?:\/|$)|\.php(?:[./]|$)/u;

export const isScannerPath = (pathname: string): boolean => {
  let path: string;

  try {
    path = decodeURIComponent(pathname).toLowerCase();
  } catch {
    return false;
  }

  // Keep the public discovery endpoints under /.well-known/ accessible.
  const dotfilePath = path.startsWith("/.well-known/")
    ? path.slice("/.well-known".length)
    : path;

  return (
    dotfilePath.includes("/.") ||
    scannerSegments.test(path) ||
    scannerPaths.has(path)
  );
};
