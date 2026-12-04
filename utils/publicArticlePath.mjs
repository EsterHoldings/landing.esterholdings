const unsafePathCharacters = /[\\\u0000-\u001f\u007f]/u;

export function publicPathFromCanonical(value) {
  const canonical = typeof value === "string" ? value.trim() : "";
  if (!canonical || unsafePathCharacters.test(canonical)) return null;
  if (canonical.startsWith("/")) return canonical.startsWith("//") ? null : canonical;

  try {
    const url = new URL(canonical);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
