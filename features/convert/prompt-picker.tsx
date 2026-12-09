"use client";

import { useEffect, useRef } from "react";

import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export const CUSTOM_PROMPT = "custom";
const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"];

/** selected: 프리셋 문구, CUSTOM_PROMPT, 또는 선택 없음(""). */
export function PromptPicker({
  selected,
  custom,
  onSelect,
  onCustomChange,
}: {
  selected: string;
  custom: string;
  onSelect: (selected: string) => void;
  onCustomChange: (custom: string) => void;
}) {
  const customRef = useRef<HTMLInputElement>(null);
  const isCustom = selected === CUSTOM_PROMPT;
  useEffect(() => {
    if (isCustom) customRef.current?.focus();
  }, [isCustom]);

  return (
    <div className="flex flex-col gap-3">
      <span id="prompt-label" className="text-sm font-medium">
        프롬프트 <span className="font-normal text-muted-foreground">(선택)</span>
      </span>
      <ToggleGroup
        variant="outline"
        aria-labelledby="prompt-label"
        className="flex-wrap"
        value={selected ? [selected] : []}
        onValueChange={(v) => onSelect(v[0] ?? "")}
      >
        {PRESETS.map((p) => (
          <ToggleGroupItem key={p} value={p}>
            {p}
          </ToggleGroupItem>
        ))}
        <ToggleGroupItem value={CUSTOM_PROMPT}>직접 입력</ToggleGroupItem>
      </ToggleGroup>
      {isCustom && (
        <Input
          ref={customRef}
          value={custom}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder="예: 이 글의 핵심 주장 3개와 반론을 정리해줘"
          aria-label="직접 입력한 프롬프트"
        />
      )}
    </div>
  );
}
