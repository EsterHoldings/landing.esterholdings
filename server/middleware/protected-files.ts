import { legacyThemeScript } from "../../utils/legacyThemeScript.mjs";

// Stop requests for private files before SSR, redirects and localized catch-all routes.
export default defineEventHandler(event => {
  const host = getRequestHeader(event, "host")?.split(":")[0]?.toLowerCase();
  const agent = getRequestHeader(event, "user-agent") || "";
  if (
    host &&
    /^(?:www\.)?esterholdings\.(?:com|space)$/.test(host) &&
    /^(?:curl|wget|httpie|python-requests|python-httpx|libwww-perl)(?:\/|\s|$)/i.test(agent.trim())
  ) {
    setResponseStatus(event, 403);
    setResponseHeader(event, "Cache-Control", "no-store");
    return "Forbidden";
  }

  let path = event.path.split("?")[0] || "/";
  for (let i = 0; i < 4 && path.includes("%"); i++) {
    path = path.replace(/%([a-f0-9]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  path = path.replaceAll("\\", "/").replace(/\/{2,}/g, "/");
  if (legacyThemeScript(path)) {
    setResponseStatus(event, 403);
    setResponseHeader(event, "Cache-Control", "no-store");
    return "";
  }
  if (/(?:^|\/)(?:\.env(?:[._~-][^\/]*)?|\.(?:git|git-credentials|hg|svn|bzr|aws|azure|kube|docker|netrc|npmrc|pypirc|htpasswd|htaccess|ssh|gnupg|terraform|vscode|idea|github|claude)|(?:wp-config\.php|configuration\.php|config\.php|settings\.php|database\.php|web\.config|php\.ini|auth\.json|credentials\.json|service-account\.json|terraform\.tfstate|id_rsa|id_ed25519|id_ecdsa|authorized_keys|private\.key|server\.key|docker-compose\.ya?ml|compose\.ya?ml|Dockerfile|composer\.(?:json|lock)|phpunit\.xml|phpinfo\.php)(?:~|\.(?:bak|old|orig|save|swp|txt|backup|dist))?|(?:database|db|dump|backup|prod_db|mysqldump)(?:[-_.]\d+)*\.(?:sql|dump|sqlite3?|tar|zip)(?:\.gz)?|storage\/(?:logs\/[^\/]+\.log|oauth-private\.key)|bootstrap\/cache\/(?:config|services|packages)\.php|vendor\/phpunit\/(?:[^\/]+\/)*eval-stdin\.php|etc\/(?:passwd|shadow)|proc\/(?:self|\d+)\/(?:environ|cmdline)|\.config\/gcloud\/(?:credentials\.db|application_default_credentials\.json))(?:[\/;]|$)/i.test(path)) {
    setResponseStatus(event, 403);
    setResponseHeader(event, "Cache-Control", "no-store");
    return "";
  }
});
