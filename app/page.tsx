import { AppHeader } from "@/features/convert/app-header";
import { Converter } from "@/features/convert/converter";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pb-12 sm:px-6">
      <AppHeader />
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          웹 페이지를 Markdown으로, 바로 LLM에게
        </h1>
        <p className="text-muted-foreground">
          URL을 붙여넣으면 광고와 메뉴를 걷어낸 본문만 Markdown으로 가져옵니다.
        </p>
      </div>
      <Converter />
    </main>
  );
}
