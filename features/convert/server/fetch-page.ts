import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

export class PageFetchError extends Error {}

type LookupResult = { address: string; family: number }[];
export type FetchPageDeps = {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  lookup: (host: string) => Promise<LookupResult>;
};

const defaultDeps: FetchPageDeps = {
  fetch: (url, init) => fetch(url, init),
  lookup: (host) => dnsLookup(host, { all: true }),
};

export function isPrivateAddress(ip: string): boolean {
  const mapped = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateAddress(mapped[1]);

  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  const v6 = ip.toLowerCase();
  return v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6);
}

async function assertPublicHost(url: URL, lookup: FetchPageDeps["lookup"]) {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) {
    throw new PageFetchError("내부 주소는 가져올 수 없어요.");
  }
  let addresses: string[];
  if (isIP(host)) {
    addresses = [host];
  } else {
    try {
      addresses = (await lookup(host)).map((r) => r.address);
    } catch {
      throw new PageFetchError("주소를 찾을 수 없어요.");
    }
  }
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new PageFetchError("내부 주소는 가져올 수 없어요.");
  }
}

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new PageFetchError("페이지가 너무 커요(5MB 초과).");
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

export async function fetchPageHtml(
  input: string,
  deps: FetchPageDeps = defaultDeps
): Promise<string> {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new PageFetchError("올바른 주소가 아니에요.");
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new PageFetchError("http 또는 https 주소만 가져올 수 있어요.");
    }
    await assertPublicHost(url, deps.lookup);

    let res: Response;
    try {
      res = await deps.fetch(url.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          accept: "text/html,application/xhtml+xml",
          "user-agent": "Mozilla/5.0 (compatible; FeedmeBot/1.0)",
        },
      });
    } catch (e) {
      const timedOut = e instanceof Error && e.name === "TimeoutError";
      throw new PageFetchError(
        timedOut ? "응답이 10초 안에 오지 않았어요." : "사이트에 연결하지 못했어요."
      );
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new PageFetchError(`리다이렉트 주소가 없어요(응답 코드 ${res.status}).`);
      url = new URL(location, url);
      continue;
    }
    if (!res.ok) {
      throw new PageFetchError(
        `사이트가 응답하지 않거나 접근을 막았어요(응답 코드 ${res.status}).`
      );
    }
    const type = res.headers.get("content-type") ?? "";
    if (!/html/i.test(type)) throw new PageFetchError("HTML 페이지가 아니에요.");
    try {
      return await readLimited(res);
    } catch (e) {
      if (e instanceof PageFetchError) throw e;
      throw new PageFetchError("페이지를 끝까지 읽지 못했어요.");
    }
  }
  throw new PageFetchError("리다이렉트가 너무 많아요.");
}
