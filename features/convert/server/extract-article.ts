export type Article = {
  title: string;
  author: string;
  domain: string;
  published: string;
  wordCount: number;
  markdown: string;
};

/** defuddle로 본문을 Markdown으로 뽑는다. 본문이 비면 null. */
export async function extractArticle(
  html: string,
  url: string
): Promise<Article | null> {
  const { Defuddle } = await import("defuddle/node");
  const result = await Defuddle(html, url, { markdown: true });
  const markdown = (result.content ?? "").trim();
  if (!markdown) return null;
  return {
    title: result.title?.trim() ?? "",
    author: result.author?.trim() ?? "",
    domain: result.domain || new URL(url).hostname,
    published: result.published?.trim() ?? "",
    wordCount: result.wordCount ?? 0,
    markdown,
  };
}
