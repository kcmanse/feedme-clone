/* eslint-disable @typescript-eslint/no-unused-vars -- react-markdown이 주는 node를 DOM으로 넘기지 않으려고 구조분해로 뺀다 */
import ReactMarkdown from "react-markdown";

/** Markdown을 렌더링한다. 원본 HTML은 렌더링하지 않는다. */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div
      data-slot="markdown-view"
      className="text-[15px] leading-7 wrap-anywhere [&>:first-child]:mt-0 [&_blockquote]:mb-4 [&_blockquote]:border-l-3 [&_blockquote]:border-border [&_blockquote]:pl-3.5 [&_blockquote]:text-muted-foreground [&_h1]:mt-7 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mt-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-semibold [&_img]:my-2 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg [&_li]:my-0.5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5.5 [&_p]:mb-4 [&_pre]:mb-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3.5 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5.5"
    >
      <ReactMarkdown
        components={{
          a: ({ node, ...props }) => (
            <a
              {...props}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-3"
            />
          ),
          code: ({ node, className, ...props }) => (
            <code
              {...props}
              className={`rounded bg-muted px-1.5 py-px font-mono text-[13px] ${className ?? ""}`}
            />
          ),
          // eslint-disable-next-line @next/next/no-img-element -- 임의 도메인의 본문 이미지라 next/image를 쓸 수 없다
          img: ({ node, alt, ...props }) => <img {...props} alt={alt ?? ""} loading="lazy" />,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
