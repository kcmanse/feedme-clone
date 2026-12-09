import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { LLM_URL_LIMIT } from "@/features/convert/markdown-export";

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }),
}));
const toast = vi.fn();
vi.mock("sonner", () => ({ toast: (...a: unknown[]) => toast(...a) }));

const article = (over = {}) => ({
  title: "Use the saw",
  author: "Steph Ango",
  domain: "stephango.com",
  published: "2025-01-02T00:00:00Z",
  wordCount: 120,
  markdown: "첫 문단\n\n## 소제목",
  ...over,
});

let fetchMock: ReturnType<typeof vi.fn>;
let openMock: ReturnType<typeof vi.fn>;

function respond(body: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

beforeEach(() => {
  toast.mockReset();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  openMock = vi.fn();
  vi.stubGlobal("open", openMock);
});
afterEach(() => vi.unstubAllGlobals());

const input = () => screen.getByLabelText("웹 페이지 URL") as HTMLInputElement;
async function convert(user: ReturnType<typeof userEvent.setup>, url = "https://stephango.com/saw") {
  await user.type(input(), url);
  await user.click(screen.getByRole("button", { name: "변환하기" }));
}
const exported = (a = article()) =>
  `# ${a.title}\nhttps://stephango.com/saw\n\n${a.markdown}`;

test("처음에는 빈 상태가 보이고 지우기 버튼은 없다 (AC1)", () => {
  render(<Home />);
  expect(screen.getByText("아직 변환한 페이지가 없어요")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
});

test("값을 넣으면 지우기가 나타나고, 누르면 모두 비워지며 입력창에 포커스가 간다 (AC2)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  await screen.findByText("Use the saw", { selector: "[data-slot=card-title]" });
  await user.click(screen.getByRole("button", { name: "요약해줘" }));

  await user.click(screen.getByRole("button", { name: "지우기" }));
  expect(input()).toHaveValue("");
  expect(input()).toHaveFocus();
  expect(screen.getByText("아직 변환한 페이지가 없어요")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
});

test("스킴이 없는 값은 서버 요청 없이 입력 오류를 보이고, 고치면 사라진다 (AC3)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await convert(user, "example.com/a");
  expect(screen.getByText(/http:\/\/ 또는 https:\/\/로 시작하는/)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
  await user.type(input(), "x");
  expect(screen.queryByText(/http:\/\/ 또는 https:\/\/로 시작하는/)).not.toBeInTheDocument();
});

test("변환 결과에 제목, 저자, 본문이 보이고 저자가 없으면 저자 항목이 없다 (AC4, AC5)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  expect(await screen.findByText("Steph Ango")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "소제목" })).toBeInTheDocument();
  expect(screen.getByText("약 120단어")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "지우기" }));
  respond({ article: article({ author: "" }) });
  await convert(user);
  await screen.findByText("stephango.com");
  expect(screen.queryByText("Steph Ango")).not.toBeInTheDocument();
});

test("변환 중에는 버튼이 비활성화되고 중복 요청이 나가지 않는다 (AC6)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  let resolve!: (r: Response) => void;
  fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (resolve = r)));
  await convert(user);
  const busy = screen.getByRole("button", { name: "변환 중…" });
  expect(busy).toBeDisabled();
  expect(input()).toHaveAttribute("readonly");
  fireEvent.submit(input().closest("form")!);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await act(async () => resolve(new Response(JSON.stringify({ article: article() }))));
  await screen.findByText("Steph Ango");
});

test("불러오기 실패는 이유와 다시 시도를 보이고, 다시 시도는 같은 URL로 재요청한다 (AC7)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ error: "fetch_failed", reason: "응답 코드 403" }, 422);
  await convert(user);
  expect(await screen.findByText("페이지를 불러오지 못했어요")).toBeInTheDocument();
  expect(screen.getByText(/응답 코드 403/)).toBeInTheDocument();
  expect(input()).toHaveValue("https://stephango.com/saw");

  respond({ article: article() });
  await user.click(screen.getByRole("button", { name: "다시 시도" }));
  await screen.findByText("Steph Ango");
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ url: "https://stephango.com/saw" });
});

test("본문이 없으면 본문 없음 안내를 보인다 (AC8)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ error: "no_content" }, 422);
  await convert(user);
  expect(await screen.findByText("본문을 찾지 못했어요")).toBeInTheDocument();
});

test("복사하기는 프롬프트 없이 내보낼 Markdown을 복사한다 (AC9)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(await navigator.clipboard.readText()).toBe(exported());
  expect(await screen.findByRole("button", { name: "복사됨" })).toBeInTheDocument();
  expect(toast).toHaveBeenCalledWith("Markdown을 복사했어요");
});

test("다운로드 파일은 같은 내용이며 확장자는 .md다 (AC10)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  const blobs: Blob[] = [];
  URL.createObjectURL = vi.fn((b: Blob) => (blobs.push(b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    names.push(this.download);
  });
  await user.click(await screen.findByRole("button", { name: ".md 다운로드" }));
  expect(names).toEqual(["Use-the-saw.md"]);
  expect(await blobs[0].text()).toBe(exported());
});

test("짧은 글은 프롬프트와 함께 주소에 채워 열고, 선택을 다시 누르면 프롬프트가 빠진다 (AC11, AC14)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  await user.click(await screen.findByRole("button", { name: "ChatGPT로 열기" }));
  expect(openMock.mock.calls[0][0]).toBe("https://chatgpt.com/?q=" + encodeURIComponent(exported()));

  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "Claude로 열기" }));
  expect(openMock.mock.calls[1][0]).toBe(
    "https://claude.ai/new?q=" + encodeURIComponent("요약해줘\n\n" + exported())
  );
  expect(toast).toHaveBeenLastCalledWith("새 탭에서 Claude를 열었어요");

  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "Claude로 열기" }));
  expect(openMock.mock.calls[2][0]).toBe("https://claude.ai/new?q=" + encodeURIComponent(exported()));
});

test("한도를 넘는 글은 클립보드에 복사하고 빈 새 채팅을 연다 (AC12)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const long = article({ markdown: "가".repeat(LLM_URL_LIMIT) });
  respond({ article: long });
  await convert(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "ChatGPT로 열기" }));
  expect(await navigator.clipboard.readText()).toBe("요약해줘\n\n" + exported(long));
  expect(openMock.mock.calls[0][0]).toBe("https://chatgpt.com/");
  await waitFor(() =>
    expect(toast).toHaveBeenCalledWith(
      "클립보드에 복사했어요. ChatGPT에 붙여넣기(Ctrl+V)하세요",
      expect.anything()
    )
  );
});

test("직접 입력은 입력창을 보이고 그대로 쓰이며, 다른 프리셋으로 바꾸면 사라진다 (AC13)", async () => {
  const user = userEvent.setup();
  render(<Home />);
  respond({ article: article() });
  await convert(user);
  await user.click(await screen.findByRole("button", { name: "직접 입력" }));
  const custom = screen.getByLabelText("직접 입력한 프롬프트");
  expect(custom).toHaveFocus();
  await user.type(custom, "핵심만");
  await user.click(screen.getByRole("button", { name: "Claude로 열기" }));
  expect(openMock.mock.calls[0][0]).toBe(
    "https://claude.ai/new?q=" + encodeURIComponent("핵심만\n\n" + exported())
  );

  await user.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
  expect(screen.queryByLabelText("직접 입력한 프롬프트")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "직접 입력" }));
  expect(screen.getByLabelText("직접 입력한 프롬프트")).toHaveValue("");
});

test("테마 토글의 접근성 이름은 현재 모드에 따라 정해진다 (AC15)", () => {
  render(<Home />);
  expect(screen.getByRole("button", { name: "다크 모드로 전환" })).toBeInTheDocument();
});
