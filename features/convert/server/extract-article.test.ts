// @vitest-environment node
import { expect, test } from "vitest";

import { extractArticle } from "./extract-article";

const page = (head: string, body: string) =>
  `<!doctype html><html><head><title>t</title>${head}</head><body>${body}</body></html>`;

test("제목, 저자, 도메인, Markdown 본문을 뽑는다", async () => {
  const html = page(
    `<meta name="author" content="Steph Ango"><meta property="og:title" content="Use the saw"><meta property="article:published_time" content="2025-01-02T00:00:00Z">`,
    `<nav>menu menu</nav><article><h1>Use the saw</h1><p>${"Fear the saw. ".repeat(40)}</p><p>${"Another sentence here. ".repeat(20)} See <a href="https://x.com">a link</a> for more.</p></article>`
  );
  const a = await extractArticle(html, "https://stephango.com/saw");
  expect(a).not.toBeNull();
  expect(a!.title).toBe("Use the saw");
  expect(a!.author).toBe("Steph Ango");
  expect(a!.domain).toBe("stephango.com");
  expect(a!.published).toBe("2025-01-02T00:00:00Z");
  expect(a!.markdown).toContain("Fear the saw.");
  expect(a!.markdown).toContain("[a link](https://x.com/)");
  expect(a!.markdown).not.toContain("menu menu");
});

test("저자가 없으면 빈 문자열이다", async () => {
  const a = await extractArticle(
    page("", `<article><p>${"Hello world. ".repeat(50)}</p></article>`),
    "https://a.com/x"
  );
  expect(a!.author).toBe("");
});

test("본문이 없으면 null이다", async () => {
  expect(await extractArticle(page("", ""), "https://a.com/")).toBeNull();
});
