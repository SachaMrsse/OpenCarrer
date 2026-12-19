import sanitizeHtml from "sanitize-html";

// Email HTML comes from strangers: keep the layout, drop everything that can run or track.
// Rendered afterwards in a sandboxed iframe without scripts, as a second line of defence.

const TAGS = [
  ...sanitizeHtml.defaults.allowedTags.filter((t) => t !== "img"),
  "img",
  "center",
  "font",
  "span",
  "div",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "td",
  "th",
];

export interface SanitizeOptions {
  /** Remote images can tell the sender you opened the email: hidden unless asked. */
  remoteImages?: boolean;
}

/** Safe HTML for display: no scripts, no event handlers, no forms, links open in a new tab. */
export function sanitizeEmailHtml(html: string, opts: SanitizeOptions = {}): { html: string; blockedImages: number } {
  let blockedImages = 0;
  const clean = sanitizeHtml(html, {
    allowedTags: TAGS,
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      td: ["colspan", "rowspan", "align", "valign", "width"],
      th: ["colspan", "rowspan", "align", "valign", "width"],
      table: ["width", "align", "cellpadding", "cellspacing", "border"],
      font: ["color", "size"],
      "*": ["style", "dir", "lang"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: opts.remoteImages ? ["https", "data"] : ["data"] },
    allowProtocolRelative: false,
    // Styles kept, but nothing that loads a resource or positions over the page.
    allowedStyles: {
      "*": {
        color: [/^[#\w\s(),.%]+$/],
        "background-color": [/^[#\w\s(),.%]+$/],
        "text-align": [/^(left|right|center|justify)$/],
        "font-size": [/^[\d.]+(px|em|rem|%|pt)$/],
        "font-weight": [/^(normal|bold|\d{3})$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^[\w\s-]+$/],
        padding: [/^[\d.\spxem%]+$/],
        margin: [/^[\d.\spxem%auto-]+$/],
        width: [/^[\d.]+(px|%)$/],
        "line-height": [/^[\d.]+(px|em|%)?$/],
        border: [/^[\w\s#().,%-]+$/],
      },
    },
    transformTags: {
      a: (tag, attribs) => ({
        tagName: "a",
        attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer nofollow" },
      }),
    },
    exclusiveFilter: (frame) => {
      if (frame.tag === "img" && !frame.attribs.src) {
        blockedImages++;
        return true;
      }
      return false;
    },
    disallowedTagsMode: "discard",
  });
  return { html: clean, blockedImages };
}

/** Plain text typed by the user, as minimal HTML (escaped, line breaks kept). */
export function textToHtml(text: string): string {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return esc
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}
