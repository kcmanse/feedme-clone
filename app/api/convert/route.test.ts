// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

import { PageFetchError } from "@/features/convert/server/fetch-page";

const fetchPageHtml = vi.fn();
const extractArticle = vi.fn();
vi.mock("@/features/convert/server/fetch-page", async (orig) => ({
  ...(await orig<typeof import("@/features/convert/server/fetch-page")>()),
  fetchPageHtml: (...a: unknown[]) => fetchPageHtml(...a),
}));
vi.mock("@/features/convert/server/extract-article", () => ({
  extractArticle: (...a: unknown[]) => extractArticle(...a),
}));

import { POST } from "./route";

const call = (body: unknown) =>
  POST(new Request("http://x/api/convert", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => vi.resetAllMocks());

test("성공하면 article을 돌려준다", async () => {
  fetchPageHtml.mockResolvedValue("<html/>");
  extractArticle.mockResolvedValue({ title: "T", markdown: "m" });
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ article: { title: "T", markdown: "m" } });
});

test("http(s)가 아닌 주소는 400", async () => {
  const res = await call({ url: "example.com/a" });
  expect(res.status).toBe(400);
  expect(fetchPageHtml).not.toHaveBeenCalled();
});

test("불러오기 실패는 fetch_failed와 이유를 돌려준다", async () => {
  fetchPageHtml.mockRejectedValue(new PageFetchError("응답 코드 403"));
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(422);
  expect(await res.json()).toEqual({ error: "fetch_failed", reason: "응답 코드 403" });
});

test("본문이 없으면 no_content", async () => {
  fetchPageHtml.mockResolvedValue("<html/>");
  extractArticle.mockResolvedValue(null);
  const res = await call({ url: "https://a.com/" });
  expect(res.status).toBe(422);
  expect(await res.json()).toEqual({ error: "no_content" });
});
