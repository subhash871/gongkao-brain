/**
 * Strict allowlist sanitizer for inline SVG graphics (e.g. graphical reasoning questions).
 * Prevents stored XSS from imported custom questions by allowing only safe geometric SVG
 * tags and strictly validated attributes.
 */

const ALLOWED_TAGS = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "title",
  "defs",
  "clippath",
]);

const ALLOWED_ATTRS = new Set([
  "xmlns",
  "viewbox",
  "width",
  "height",
  "preserveaspectratio",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "opacity",
  "d",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "points",
  "transform",
  "text-anchor",
  "dominant-baseline",
  "font-size",
  "font-weight",
  "font-family",
  "letter-spacing",
  "dx",
  "dy",
  "class",
  "role",
  "aria-label",
  "aria-hidden",
]);

const FORBIDDEN_TAG_BLOCK_RE =
  /<\s*(script|foreignobject|iframe|object|embed|style|link|meta|animate\w*|set|handler|use|image|a)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>|<\s*(script|foreignobject|iframe|object|embed|style|link|meta|animate\w*|set|handler|use|image|a)\b[^>]*\/?>/gi;

const DANGEROUS_VALUE_RE =
  /(?:javascript:|vbscript:|data:|http:|https:|expression\s*\(|url\s*\(|@import|&#)/i;

const MAX_SVG_LENGTH = 24000;

export function sanitizeSvg(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_SVG_LENGTH) return undefined;

  // Strip comments, XML declarations, DOCTYPE, CDATA, and forbidden element blocks
  let cleaned = trimmed
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/gi, "")
    .replace(FORBIDDEN_TAG_BLOCK_RE, "");

  // Must start and end with <svg ...> ... </svg>
  if (!/^<\s*svg\b/i.test(cleaned) || !/<\s*\/\s*svg\s*>$/i.test(cleaned)) {
    return undefined;
  }

  let rejected = false;
  const sanitized = cleaned.replace(
    /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)([^<>]*?)(\/?)\s*>/g,
    (_match, closingSlash: string, tagName: string, attrChunk: string, selfClose: string) => {
      const lowerTag = tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(lowerTag)) {
        rejected = true;
        return "";
      }
      if (closingSlash === "/") {
        return `</${tagName}>`;
      }

      const safeAttrs: string[] = [];
      const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let attrMatch: RegExpExecArray | null;
      while ((attrMatch = attrRegex.exec(attrChunk)) !== null) {
        const attrName = attrMatch[1];
        const lowerAttr = attrName.toLowerCase();
        const attrVal = (attrMatch[2] ?? attrMatch[3] ?? "").trim();

        // Block all event handlers, href/xlink:href, style, and non-allowlisted attributes
        if (lowerAttr.startsWith("on") || lowerAttr.includes("href") || lowerAttr === "style") {
          continue;
        }
        if (!ALLOWED_ATTRS.has(lowerAttr)) {
          continue;
        }
        if (lowerAttr === "xmlns") {
          if (attrVal === "http://www.w3.org/2000/svg") {
            safeAttrs.push(`xmlns="http://www.w3.org/2000/svg"`);
          }
          continue;
        }
        if (DANGEROUS_VALUE_RE.test(attrVal)) {
          continue;
        }
        // Escape quotes safely
        const escapedVal = attrVal.replace(/"/g, "&quot;");
        safeAttrs.push(`${attrName}="${escapedVal}"`);
      }

      const attrStr = safeAttrs.length > 0 ? ` ${safeAttrs.join(" ")}` : "";
      const selfStr = selfClose === "/" ? " /" : "";
      return `<${tagName}${attrStr}${selfStr}>`;
    }
  );

  // If dangerous nested tags were stripped leaving broken/empty svg or suspicious remnants
  if (
    !sanitized.startsWith("<svg") ||
    /<script|on[a-z]+\s*=|javascript:|foreignobject/i.test(sanitized)
  ) {
    return undefined;
  }

  void rejected;
  return sanitized;
}
