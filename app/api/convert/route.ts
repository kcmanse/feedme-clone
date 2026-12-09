import { isHttpUrl } from "@/features/convert/markdown-export";
import { extractArticle } from "@/features/convert/server/extract-article";
import { fetchPageHtml, PageFetchError } from "@/features/convert/server/fetch-page";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!isHttpUrl(url)) {
    return Response.json({ error: "invalid_url" }, { status: 400 });
  }

  try {
    const html = await fetchPageHtml(url);
    const article = await extractArticle(html, url);
    if (!article) return Response.json({ error: "no_content" }, { status: 422 });
    return Response.json({ article });
  } catch (e) {
    const reason = e instanceof PageFetchError ? e.message : "페이지를 처리하지 못했어요.";
    return Response.json({ error: "fetch_failed", reason }, { status: 422 });
  }
}
