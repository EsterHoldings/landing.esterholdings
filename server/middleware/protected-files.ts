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
  for (let i = 0; i < 2 && path.includes("%"); i++) {
    try {
      path = decodeURIComponent(path);
    } catch {
      break;
    }
  }
  path = path.replaceAll("\\", "/");
  if (
    /(?:^|\/)(?:\.env(?:[._~-][^/]*)?|\.git|\.svn|\.ssh|\.aws|\.github|\.npmrc|\.htpasswd|\.htaccess|etc\/(?:passwd|shadow))(?:\/|$)/i.test(
      path
    )
  ) {
    setResponseStatus(event, 404);
    setResponseHeader(event, "Cache-Control", "no-store");
    return "Not Found";
  }
});
