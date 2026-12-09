// @vitest-environment node
import { describe, expect, test, vi } from "vitest";

import { fetchPageHtml, isPrivateAddress, PageFetchError } from "./fetch-page";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
const html = (body: string, init: ResponseInit = {}) =>
  new Response(body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
    ...init,
  });

describe("isPrivateAddress", () => {
  test.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.10",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "fe80::1",
    "fd12::1",
    "::ffff:127.0.0.1",
  ])("%s는 내부 주소다", (ip) => expect(isPrivateAddress(ip)).toBe(true));

  test.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::1111"])(
    "%s는 공개 주소다",
    (ip) => expect(isPrivateAddress(ip)).toBe(false)
  );
});

describe("fetchPageHtml", () => {
  test("공개 주소의 HTML을 돌려준다", async () => {
    const fetch = vi.fn(async () => html("<p>hi</p>"));
    await expect(
      fetchPageHtml("https://a.com/x", { fetch, lookup: publicLookup })
    ).resolves.toBe("<p>hi</p>");
  });

  test.each([
    "http://localhost:3000/",
    "http://foo.localhost/",
    "http://127.0.0.1/",
    "http://[::1]/",
    "http://169.254.169.254/latest",
  ])("%s는 요청하지 않고 실패한다", async (url) => {
    const fetch = vi.fn();
    await expect(fetchPageHtml(url, { fetch, lookup: publicLookup })).rejects.toBeInstanceOf(
      PageFetchError
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  test("이름이 내부 주소로 풀리면 실패한다", async () => {
    const fetch = vi.fn();
    const lookup = async () => [{ address: "10.0.0.5", family: 4 }];
    await expect(fetchPageHtml("https://intranet.example/", { fetch, lookup })).rejects.toThrow(
      PageFetchError
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  test("리다이렉트 목적지가 내부 주소면 실패한다", async () => {
    const fetch = vi.fn(
      async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/admin" } })
    );
    await expect(fetchPageHtml("https://a.com/", { fetch, lookup: publicLookup })).rejects.toThrow(
      PageFetchError
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("공개 주소로의 리다이렉트는 따라간다", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 301, headers: { location: "/b" } }))
      .mockResolvedValueOnce(html("<p>b</p>"));
    await expect(fetchPageHtml("https://a.com/a", { fetch, lookup: publicLookup })).resolves.toBe(
      "<p>b</p>"
    );
    expect(fetch.mock.calls[1][0]).toBe("https://a.com/b");
  });

  test("4xx/5xx는 응답 코드를 이유에 담아 실패한다", async () => {
    const fetch = async () => new Response("no", { status: 403, headers: { "content-type": "text/html" } });
    await expect(fetchPageHtml("https://a.com/", { fetch, lookup: publicLookup })).rejects.toThrow(
      /403/
    );
  });

  test("HTML이 아니면 실패한다", async () => {
    const fetch = async () => new Response("{}", { headers: { "content-type": "application/json" } });
    await expect(fetchPageHtml("https://a.com/", { fetch, lookup: publicLookup })).rejects.toThrow(
      PageFetchError
    );
  });

  test("5MB를 넘으면 실패한다", async () => {
    const big = "a".repeat(5 * 1024 * 1024 + 1);
    const fetch = async () => html(big);
    await expect(fetchPageHtml("https://a.com/", { fetch, lookup: publicLookup })).rejects.toThrow(
      PageFetchError
    );
  });

  test("네트워크 오류는 PageFetchError로 바꾼다", async () => {
    const fetch = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(fetchPageHtml("https://a.com/", { fetch, lookup: publicLookup })).rejects.toThrow(
      PageFetchError
    );
  });
});
