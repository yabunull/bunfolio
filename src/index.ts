#!/usr/bin/env bun

import { Hono } from "hono";
import { resolve, basename } from "node:path";
import { stat } from "node:fs/promises";

import { CliError, parseArgs, openBrowser } from "./cli.ts";
import { buildTree, renderTree } from "./tree.ts";
import { layout } from "./layout.ts";
import { rewriteMarkdownLinks } from "./markdown.ts";
import { searchInDir, renderSearchResults } from "./search.ts";
import {
  isPathInside,
  isMarkdownPath,
  isAllowedOrigin,
  escapeHtml,
} from "./security.ts";

export type AppOptions = {
  port: number;
};

export function createApp(root: string, opts: AppOptions): Hono {
  const app = new Hono();

  // トップページ: サイドバーのみ表示し、本文は案内文。
  app.get("/", async (c) => {
    const tree = await buildTree(root);
    const sidebar = renderTree(tree, "");
    const content = `<h1>bunfolio</h1><p>Serving: <code>${escapeHtml(root)}</code></p><p>サイドバーから Markdown ファイルを選択してください。</p>`;
    return c.html(layout({ title: "bunfolio", sidebar, content }));
  });

  // 個別ファイル表示: ?path=<相対パス> で指定された md を読み込み、
  // Bun.markdown.html() で HTML 化してレンダリングする。
  app.get("/view", async (c) => {
    // 例: /view?path=docs/README.md なら rel は `docs/README.md`。
    const rel = c.req.query("path") ?? "";
    // root が `/repo` なら target は `/repo/docs/README.md` のような絶対パス。
    const target = resolve(root, rel);
    // root の外を参照しようとしていたら拒否
    if (!isPathInside(root, target)) {
      return c.text("Forbidden", 403);
    }
    if (!isMarkdownPath(target)) {
      return c.text("Only .md/.mdx files are viewable", 400);
    }
    const file = Bun.file(target);
    if (!(await file.exists())) {
      return c.text("Not Found", 404);
    }
    const md = await file.text();
    // Bun 組み込みの CommonMark パーサ（Zig 製）。同期 API で外部依存なし。
    const rawHtml = Bun.markdown.html(md);
    // md 内の相対リンクを /view?path=... に書き換える
    const html = rewriteMarkdownLinks(rawHtml, rel);
    const tree = await buildTree(root);
    const sidebar = renderTree(tree, rel);
    return c.html(
      layout({
        title: `${basename(target)} - bunfolio`,
        sidebar,
        content: html,
        edit: { path: rel, raw: md },
      }),
    );
  });

  // 全文検索: ?q=<キーワード> で全 md を grep し、ヒット結果を表示。
  app.get("/search", async (c) => {
    const query = c.req.query("q") ?? "";
    const hits = query.trim() ? await searchInDir(root, query) : [];
    const content = renderSearchResults(query, hits);
    const tree = await buildTree(root);
    const sidebar = renderTree(tree, "");
    return c.html(
      layout({
        title: query.trim()
          ? `検索: ${query} - bunfolio`
          : "検索 - bunfolio",
        sidebar,
        content,
        searchQuery: query,
      }),
    );
  });

  // 編集保存: { path, content } を受け取り、root 配下なら上書き保存する。
  app.post("/save", async (c) => {
    if (!isAllowedOrigin(c.req.header("Origin"), opts.port)) {
      return c.text("Forbidden", 403);
    }
    const body = (await c.req.json().catch(() => null)) as
      | { path?: string; content?: string }
      | null;
    if (
      !body ||
      typeof body.path !== "string" ||
      typeof body.content !== "string"
    ) {
      return c.text("Bad Request", 400);
    }
    const target = resolve(root, body.path);
    if (!isPathInside(root, target)) {
      return c.text("Forbidden", 403);
    }
    if (!isMarkdownPath(target)) {
      return c.text("Only .md/.mdx files are editable", 400);
    }
    await Bun.write(target, body.content);
    return c.json({ ok: true });
  });

  return app;
}

// エントリポイント: 引数を解釈し、Hono アプリを組み立てて Bun.serve で起動する。
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolve(args.dir);
  // 指定ディレクトリの存在チェック（ファイル指定や typo の早期検知）
  const fsSt = await stat(root).catch(() => null);
  if (!fsSt || !fsSt.isDirectory()) {
    console.error(`Not a directory: ${root}`);
    process.exit(1);
  }

  const app = createApp(root, { port: args.port });

  // Bun.serve で待ち受け開始。Hono の app.fetch をそのまま渡せる。
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: args.port,
    fetch: app.fetch,
  });

  const url = `http://localhost:${server.port}`;
  console.log(`bunfolio: serving ${root}`);
  console.log(`  → ${url}`);
  if (args.open) await openBrowser(url);
}

if (import.meta.main) {
  main().catch((err) => {
    if (err instanceof CliError) {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  });
}
