import { describe, expect, test } from "vitest";

import {
  buildExportMarkdown,
  buildLlmHandoff,
  downloadFileName,
  formatPublished,
  formatWordCount,
  isHttpUrl,
  LLM_URL_LIMIT,
} from "./markdown-export";

describe("isHttpUrl", () => {
  test("http(s)로 시작하는 주소만 통과한다", () => {
    expect(isHttpUrl("https://stephango.com/saw")).toBe(true);
    expect(isHttpUrl(" http://a.com ")).toBe(true);
    expect(isHttpUrl("example.com/a")).toBe(false);
    expect(isHttpUrl("ftp://a.com")).toBe(false);
    expect(isHttpUrl("")).toBe(false);
  });
});

describe("buildExportMarkdown", () => {
  test("제목, 원본 URL, 빈 줄, 본문 순서로 만든다", () => {
    expect(
      buildExportMarkdown({ title: "글", url: "https://a.com/x", content: "본문" })
    ).toBe("# 글\nhttps://a.com/x\n\n본문");
  });
});

describe("downloadFileName", () => {
  test("금지 문자를 빼고 공백을 -로 바꾸며 .md를 붙인다", () => {
    expect(downloadFileName("Use the saw: fear/the saw?", "a.com")).toBe(
      "Use-the-saw-fearthe-saw.md"
    );
  });
  test("제목 부분은 60자 이내다", () => {
    const name = downloadFileName("a".repeat(100), "a.com");
    expect(name).toBe("a".repeat(60) + ".md");
  });
  test("제목이 없으면 도메인을 쓴다", () => {
    expect(downloadFileName("", "a.com")).toBe("a.com.md");
    expect(downloadFileName("???", "a.com")).toBe("a.com.md");
  });
});

describe("buildLlmHandoff", () => {
  test("짧으면 프롬프트 + 빈 줄 + 본문을 q에 담아 연다", () => {
    const h = buildLlmHandoff("claude", "요약해줘", "본문");
    expect(h.mode).toBe("prefill");
    expect(h.text).toBe("요약해줘\n\n본문");
    expect(h.url).toBe(
      "https://claude.ai/new?q=" + encodeURIComponent("요약해줘\n\n본문")
    );
  });
  test("프롬프트가 없으면 본문만 넘긴다", () => {
    const h = buildLlmHandoff("chatgpt", "", "본문");
    expect(h.text).toBe("본문");
    expect(h.url).toBe("https://chatgpt.com/?q=" + encodeURIComponent("본문"));
  });
  test("한도를 넘으면 빈 새 채팅 주소와 클립보드용 텍스트를 돌려준다", () => {
    const body = "가".repeat(LLM_URL_LIMIT);
    const h = buildLlmHandoff("chatgpt", "번역해줘", body);
    expect(h.mode).toBe("clipboard");
    expect(h.text).toBe("번역해줘\n\n" + body);
    expect(h.url).toBe("https://chatgpt.com/");
  });
  test("한도 이하는 채움, 한도 초과는 클립보드", () => {
    expect(buildLlmHandoff("claude", "", "a".repeat(LLM_URL_LIMIT)).mode).toBe("prefill");
    expect(buildLlmHandoff("claude", "", "a".repeat(LLM_URL_LIMIT + 1)).mode).toBe("clipboard");
  });
});

describe("formatPublished / formatWordCount", () => {
  test("게시일을 한국어 날짜로 바꾸고 해석 못하면 빈 문자열", () => {
    expect(formatPublished("2025-01-02T00:00:00Z")).toBe("2025년 1월 2일");
    expect(formatPublished("몰라")).toBe("");
    expect(formatPublished("")).toBe("");
  });
  test("단어 수는 약 N단어", () => {
    expect(formatWordCount(3840)).toBe("약 3,840단어");
  });
});
