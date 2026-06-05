import { describe, expect, test } from "bun:test";
import { rewriteMarkdownLinks } from "./markdown.ts";

describe("rewriteMarkdownLinks", () => {
  test("相対パスの md リンクを /view?path=... に書き換え", () => {
    const html = `<a href="other.md">Other</a>`;
    expect(rewriteMarkdownLinks(html, "guide/index.md")).toBe(
      `<a href="/view?path=guide%2Fother.md">Other</a>`,
    );
  });

  test("./ や ../ を解決する", () => {
    const html = `<a href="../top.md">Top</a>`;
    expect(rewriteMarkdownLinks(html, "guide/sub/page.md")).toContain(
      "path=guide%2Ftop.md",
    );
  });

  test("fragment は保持する", () => {
    const html = `<a href="other.md#section">Section</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toBe(
      `<a href="/view?path=other.md#section">Section</a>`,
    );
  });

  test("外部 URL は書き換えない", () => {
    const html = `<a href="https://example.com">外部</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toBe(html);
  });

  test("javascript: スキームは書き換えない", () => {
    const html = `<a href="javascript:alert(1)">x</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toBe(html);
  });

  test("アンカーのみのリンクはそのまま", () => {
    const html = `<a href="#section">Section</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toBe(html);
  });

  test("md/mdx 以外の相対リンクは書き換えない", () => {
    const html = `<a href="image.png">Image</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toBe(html);
  });

  test("mdx も対象", () => {
    const html = `<a href="page.mdx">Page</a>`;
    expect(rewriteMarkdownLinks(html, "index.md")).toContain(
      "path=page.mdx",
    );
  });
});
