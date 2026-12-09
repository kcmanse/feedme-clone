"use client";

import { LinkIcon, Loader2Icon, XIcon } from "lucide-react";
import type { RefObject } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

export function UrlForm({
  value,
  onChange,
  onSubmit,
  onClear,
  loading,
  invalid,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  loading: boolean;
  invalid: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Field data-invalid={invalid || undefined}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <InputGroup>
            <InputGroupAddon>
              <LinkIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://example.com/article"
              aria-label="웹 페이지 URL"
              aria-invalid={invalid || undefined}
              readOnly={loading}
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
            {value && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label="지우기" title="지우기" onClick={onClear}>
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading && <Loader2Icon className="animate-spin" data-icon="inline-start" />}
            {loading ? "변환 중…" : "변환하기"}
          </Button>
        </div>
        {invalid && (
          <FieldError>http:// 또는 https://로 시작하는 웹 페이지 주소를 입력해 주세요.</FieldError>
        )}
      </Field>
    </form>
  );
}
