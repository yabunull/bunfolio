import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { isAllowedOrigin, isMarkdownPath, isPathInside } from "./security.ts";

describe("isPathInside", () => {
  const root = resolve("/tmp/bunfolio-root");

  test("root 直下のファイルは true", () => {
    expect(isPathInside(root, resolve(root, "README.md"))).toBe(true);
  });

  test("root 配下のサブディレクトリも true", () => {
    expect(isPathInside(root, resolve(root, "docs/guide.md"))).toBe(true);
  });

  test("root 自身は true", () => {
    expect(isPathInside(root, root)).toBe(true);
  });

  test(".. で始まる名前の root 配下パスは true", () => {
    expect(isPathInside(root, resolve(root, "..notes/README.md"))).toBe(true);
  });

  test("親ディレクトリは false", () => {
    expect(isPathInside(root, resolve(root, ".."))).toBe(false);
  });

  test("../ で root を抜ける指定は false", () => {
    expect(isPathInside(root, resolve(root, "../etc/passwd"))).toBe(false);
  });

  test("完全に無関係な絶対パスは false", () => {
    expect(isPathInside(root, "/etc/passwd")).toBe(false);
  });
});

describe("isMarkdownPath", () => {
  test(".md と .mdx は true", () => {
    expect(isMarkdownPath("README.md")).toBe(true);
    expect(isMarkdownPath("docs/page.mdx")).toBe(true);
  });

  test("Markdown 以外は false", () => {
    expect(isMarkdownPath("package.json")).toBe(false);
    expect(isMarkdownPath("README.md.bak")).toBe(false);
  });
});

describe("isAllowedOrigin", () => {
  test("localhost と 127.0.0.1 の同一 port を許可", () => {
    expect(isAllowedOrigin("http://localhost:3000", 3000)).toBe(true);
    expect(isAllowedOrigin("http://127.0.0.1:3000", 3000)).toBe(true);
  });

  test("別 origin や Origin なしは拒否", () => {
    expect(isAllowedOrigin("http://example.com", 3000)).toBe(false);
    expect(isAllowedOrigin("http://localhost:8080", 3000)).toBe(false);
    expect(isAllowedOrigin(undefined, 3000)).toBe(false);
  });
});
