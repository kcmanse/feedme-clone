"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

export function AppHeader() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  const label = dark ? "라이트 모드로 전환" : "다크 모드로 전환";

  return (
    <header className="flex h-12 items-center justify-between">
      <div className="flex items-center gap-2 font-semibold">
        <span className="grid size-6 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground">
          M↓
        </span>
        Feedme
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        onClick={() => setTheme(dark ? "light" : "dark")}
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </Button>
    </header>
  );
}
