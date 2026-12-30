// Only retired Ester theme scripts. Imported WordPress media still have valid links.
export function legacyThemeScript(path) {
  return /^\/(?:[a-z]{2}\/)?wp-content\/themes\/ester\/build\/js\/[^/;?]+\.js(?:\.map)?(?:[;/]|$)/i.test(path);
}
