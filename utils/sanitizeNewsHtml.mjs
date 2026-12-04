import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "a", "blockquote", "br", "caption", "code", "dd", "div", "dl", "dt",
  "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6",
  "hr", "img", "li", "ol", "p", "pre", "span", "strong", "sub", "sup",
  "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul"
];

const ALLOWED_ATTR = [
  "align", "alt", "class", "colspan", "dir", "height", "href", "lang",
  "rowspan", "scope", "src", "title", "width"
];

const ALLOWED_URI_REGEXP = /^(?:(?:https?:\/\/|mailto:|tel:)[^\s]+|\/(?!\/)[^\s]*|#[^\s]*|\?[^\s]*|\.{1,2}\/[^\s]*|[a-z0-9._~!$&'()*+,;=@%-]+(?:\/[a-z0-9._~!$&'()*+,;=@%-]*)*(?:\?[^\s#]*)?(?:#[^\s]*)?)$/i;

export function sanitizeNewsHtml(value) {
  return DOMPurify.sanitize(value, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_TAGS: ["base", "embed", "form", "iframe", "math", "object", "script", "style", "svg"],
    FORBID_ATTR: ["style", "target"]
  });
}
