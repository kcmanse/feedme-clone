"use client";

import { ArrowUpRightIcon, CheckIcon, CopyIcon, DownloadIcon, GlobeIcon, UserIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  buildExportMarkdown,
  buildLlmHandoff,
  downloadFileName,
  formatPublished,
  formatWordCount,
  LLM_SERVICES,
  type LlmService,
} from "./markdown-export";
import { MarkdownView } from "./markdown-view";
import { CUSTOM_PROMPT, PromptPicker } from "./prompt-picker";
import type { Article } from "./server/extract-article";

export function ResultCard({ article, url }: { article: Article; url: string }) {
  const [selected, setSelected] = useState("");
  const [custom, setCustom] = useState("");
  const [copied, setCopied] = useState(false);

  const title = article.title || article.domain;
  const markdown = buildExportMarkdown({ title, url, content: article.markdown });
  const prompt = selected === CUSTOM_PROMPT ? custom.trim() : selected;
  const published = formatPublished(article.published);

  function select(next: string) {
    setSelected(next);
    setCustom("");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      toast("복사하지 못했어요. 브라우저의 클립보드 권한을 확인해 주세요.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
    toast("Markdown을 복사했어요");
  }

  function download() {
    const href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = downloadFileName(article.title, article.domain);
    a.click();
    URL.revokeObjectURL(href);
    toast("다운로드했어요", { description: a.download });
  }

  async function openIn(service: LlmService) {
    const label = LLM_SERVICES[service].label;
    const handoff = buildLlmHandoff(service, prompt, markdown);
    if (handoff.mode === "prefill") {
      window.open(handoff.url, "_blank", "noopener,noreferrer");
      toast(`새 탭에서 ${label}를 열었어요`);
      return;
    }
    // 사용자 클릭 직후 탭을 열어야 팝업 차단을 피한다.
    const copying = navigator.clipboard.writeText(handoff.text);
    window.open(handoff.url, "_blank", "noopener,noreferrer");
    try {
      await copying;
    } catch {
      toast("클립보드에 복사하지 못했어요. 브라우저의 클립보드 권한을 확인해 주세요.");
      return;
    }
    toast(`클립보드에 복사했어요. ${label}에 붙여넣기(Ctrl+V)하세요`, {
      description: `본문이 길어서 새 ${label} 채팅만 열었어요.`,
    });
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-1.5 border-b py-5">
        <CardTitle className="text-lg leading-snug font-semibold wrap-anywhere">{title}</CardTitle>
        <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
          {article.author && (
            <span className="inline-flex items-center gap-1.5">
              <UserIcon className="size-3.5" />
              {article.author}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <GlobeIcon className="size-3.5" />
            <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {article.domain}
            </a>
          </span>
          {published && <span>{published}</span>}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-b py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] text-muted-foreground">{formatWordCount(article.wordCount)}</span>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copy}>
              {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
              {copied ? "복사됨" : "복사하기"}
            </Button>
            <Button variant="outline" onClick={download}>
              <DownloadIcon data-icon="inline-start" />
              .md 다운로드
            </Button>
          </div>
        </div>
      </CardContent>

      <CardContent className="flex flex-col gap-3 border-b py-4">
        <PromptPicker selected={selected} custom={custom} onSelect={select} onCustomChange={setCustom} />
        <div className="flex flex-wrap gap-2">
          {(Object.keys(LLM_SERVICES) as LlmService[]).map((s) => (
            <Button key={s} className="flex-1 sm:flex-none" onClick={() => openIn(s)}>
              {LLM_SERVICES[s].label}로 열기
              <ArrowUpRightIcon data-icon="inline-end" />
            </Button>
          ))}
        </div>
      </CardContent>

      <CardContent className="py-5">
        <MarkdownView markdown={article.markdown} />
      </CardContent>
    </Card>
  );
}
