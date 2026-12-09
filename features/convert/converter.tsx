"use client";

import { CircleAlertIcon, FileTextIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

import { isHttpUrl } from "./markdown-export";
import { ResultCard } from "./result-card";
import type { Article } from "./server/extract-article";
import { UrlForm } from "./url-form";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "result"; article: Article; url: string }
  | { status: "error"; kind: "fetch_failed"; reason: string }
  | { status: "error"; kind: "no_content" };

export function Converter() {
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [state, setState] = useState<State>({ status: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const loading = state.status === "loading";

  async function convert() {
    if (loading) return;
    const url = value.trim();
    if (!isHttpUrl(url)) {
      setInvalid(true);
      return;
    }
    const id = ++requestId.current;
    const apply = (next: State) => {
      if (id === requestId.current) setState(next);
    };
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (res.ok) apply({ status: "result", article: data.article, url });
      else if (data.error === "no_content") apply({ status: "error", kind: "no_content" });
      else apply({ status: "error", kind: "fetch_failed", reason: data.reason ?? "" });
    } catch {
      apply({
        status: "error",
        kind: "fetch_failed",
        reason: "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
      });
    }
  }

  function clear() {
    requestId.current++;
    setValue("");
    setInvalid(false);
    setState({ status: "idle" });
    inputRef.current?.focus();
  }

  return (
    <>
      <UrlForm
        value={value}
        onChange={(v) => {
          setValue(v);
          setInvalid(false);
        }}
        onSubmit={convert}
        onClear={clear}
        loading={loading}
        invalid={invalid}
        inputRef={inputRef}
      />

      {state.status === "idle" && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>아직 변환한 페이지가 없어요</EmptyTitle>
            <EmptyDescription>
              기사, 블로그 글, 문서 페이지의 주소를 붙여넣고 변환하기를 누르세요.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {loading && (
        <Card aria-busy="true" aria-label="변환 중" className="gap-0 py-0">
          <CardHeader className="gap-2 border-b py-5">
            <Skeleton className="h-5.5 w-3/4" />
            <Skeleton className="h-3.5 w-2/5" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 py-5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-[94%]" />
            <Skeleton className="h-3.5 w-[97%]" />
            <Skeleton className="h-3.5 w-3/5" />
          </CardContent>
        </Card>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>
            {state.kind === "fetch_failed" ? "페이지를 불러오지 못했어요" : "본문을 찾지 못했어요"}
          </AlertTitle>
          <AlertDescription>
            {state.kind === "fetch_failed"
              ? `${state.reason} 주소를 확인하거나 잠시 후 다시 시도해 주세요.`
              : "로그인이 필요하거나 화면을 스크립트로 그리는 페이지일 수 있어요. 다른 주소로 시도해 주세요."}
            {state.kind === "fetch_failed" && (
              <div className="mt-2.5">
                <Button variant="outline" onClick={convert}>
                  다시 시도
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "result" && <ResultCard article={state.article} url={state.url} />}
    </>
  );
}
