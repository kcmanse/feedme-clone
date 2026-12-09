// 변환 결과를 내보내는 순수 규칙: 내보낼 Markdown, 파일 이름, LLM 넘기기.

/** 주소에 채워 여는 길이 기준(spec 가정). 넘으면 클립보드로 넘긴다. */
export const LLM_URL_LIMIT = 6000;

export type LlmService = "chatgpt" | "claude";

export const LLM_SERVICES: Record<LlmService, { label: string; base: string }> = {
  chatgpt: { label: "ChatGPT", base: "https://chatgpt.com/" },
  claude: { label: "Claude", base: "https://claude.ai/new" },
};

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export function buildExportMarkdown(input: {
  title: string;
  url: string;
  content: string;
}): string {
  return `# ${input.title}\n${input.url}\n\n${input.content}`;
}

export function downloadFileName(title: string, domain: string): string {
  const base = title
    .replace(/[\/:*?"<>|\u0000-\u001f]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${base || domain}.md`;
}

export type LlmHandoff =
  | { mode: "prefill"; url: string; text: string }
  | { mode: "clipboard"; url: string; text: string };

export function buildLlmHandoff(
  service: LlmService,
  prompt: string,
  markdown: string
): LlmHandoff {
  const text = prompt ? `${prompt}\n\n${markdown}` : markdown;
  const { base } = LLM_SERVICES[service];
  if (text.length <= LLM_URL_LIMIT) {
    return { mode: "prefill", url: `${base}?q=${encodeURIComponent(text)}`, text };
  }
  return { mode: "clipboard", url: base, text };
}

/** defuddle가 준 게시일을 한국어 날짜로. 해석할 수 없으면 빈 문자열. */
export function formatPublished(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatWordCount(count: number): string {
  return `약 ${count.toLocaleString("ko-KR")}단어`;
}
