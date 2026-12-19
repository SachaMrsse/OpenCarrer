import { describe, expect, it } from "vitest";
import { sanitizeEmailHtml, textToHtml } from "./sanitize";

describe("sanitizeEmailHtml", () => {
  it("drops scripts, event handlers and iframes", () => {
    const { html } = sanitizeEmailHtml(
      `<p onclick="steal()">Bonjour</p><script>alert(1)</script><iframe src="https://evil.test"></iframe>`,
    );
    expect(html).toBe("<p>Bonjour</p>");
  });
  it("refuses javascript: links and opens real links in a new tab", () => {
    const { html } = sanitizeEmailHtml(`<a href="javascript:alert(1)">x</a><a href="https://ok.test">y</a>`);
    expect(html).not.toContain("javascript");
    expect(html).toContain('href="https://ok.test"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("noopener");
  });
  it("hides remote images (tracking pixels) unless asked", () => {
    const src = `<img src="https://tracker.test/p.gif"><p>Texte</p>`;
    const hidden = sanitizeEmailHtml(src);
    expect(hidden.html).not.toContain("tracker.test");
    expect(hidden.blockedImages).toBe(1);
    expect(sanitizeEmailHtml(src, { remoteImages: true }).html).toContain("tracker.test");
  });
  it("drops styles that load resources", () => {
    const { html } = sanitizeEmailHtml(`<div style="background:url(https://x.test/a.png);color:red">a</div>`);
    expect(html).not.toContain("url(");
    expect(html).toContain("color:red");
  });
  it("removes forms", () => {
    expect(sanitizeEmailHtml(`<form action="https://x"><input name="pw"></form>ok`).html).toBe("ok");
  });
});

describe("textToHtml", () => {
  it("escapes HTML and keeps paragraphs", () => {
    expect(textToHtml("Bonjour <b>Léa</b>,\nmerci.\n\nJane")).toBe(
      "<p>Bonjour &lt;b&gt;Léa&lt;/b&gt;,<br>merci.</p>\n<p>Jane</p>",
    );
  });
});
