import { escapeHtml } from "./security.ts";

// クライアント側 TS は src/client/ に分離。モジュールロード時に1回だけ読み込み、
// Bun.Transpiler で型注釈を剥がしてからインライン化する。
const transpiler = new Bun.Transpiler({ loader: "ts", target: "browser" });
const themeBootScript = transpiler.transformSync(
  await Bun.file(`${import.meta.dir}/client/theme-boot.ts`).text(),
);
const clientScript = transpiler.transformSync(
  await Bun.file(`${import.meta.dir}/client/client.ts`).text(),
);

export type LayoutOpts = {
  title: string;
  sidebar: string;
  content: string;
  edit?: { path: string; raw: string }; // 編集対象のファイル（ある場合のみ）
  searchQuery?: string; // サイドバーの検索ボックスに初期値として入れる
};

// ページ全体の HTML（共通レイアウト + 最小スタイル）を組み立てる。
// sidebar / content にはすでに HTML 化された文字列を渡す前提。
export function layout(opts: LayoutOpts): string {
  // 生 md を <script type="text/markdown"> に埋める。`</` を escape してタグ早期クローズを防ぐ。
  const rawScript = opts.edit
    ? `<script id="bunfolio-source" type="text/markdown" data-path="${escapeHtml(opts.edit.path)}">${opts.edit.raw.replace(/<\//g, "<\\/")}</script>`
    : "";
  const searchValue = opts.searchQuery ? escapeHtml(opts.searchQuery) : "";
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(opts.title)}</title>
<script>${themeBootScript}</script>
<style>
  :root {
    color-scheme: light dark;
    --bg: #ffffff;
    --fg: #222222;
    --muted: #888888;
    --border: #e2e2e2;
    --hover: #00000010;
    --code-bg: #f4f4f4;
    --pre-bg: #f7f7f7;
    --accent: #4a90e2;
    --accent-bg: #4a90e220;
    --mark-bg: #ffe066;
    --mark-fg: #222;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #1a1a1a;
      --fg: #e8e8e8;
      --muted: #888888;
      --border: #333333;
      --hover: #ffffff14;
      --code-bg: #2a2a2a;
      --pre-bg: #232323;
      --accent: #6ab0ff;
      --accent-bg: #6ab0ff30;
      --mark-bg: #b58900;
      --mark-fg: #fff;
    }
  }
  :root[data-theme="light"] {
    --bg: #ffffff;
    --fg: #222222;
    --border: #e2e2e2;
    --hover: #00000010;
    --code-bg: #f4f4f4;
    --pre-bg: #f7f7f7;
    --accent: #4a90e2;
    --accent-bg: #4a90e220;
    --mark-bg: #ffe066;
    --mark-fg: #222;
  }
  :root[data-theme="dark"] {
    --bg: #1a1a1a;
    --fg: #e8e8e8;
    --border: #333333;
    --hover: #ffffff14;
    --code-bg: #2a2a2a;
    --pre-bg: #232323;
    --accent: #6ab0ff;
    --accent-bg: #6ab0ff30;
    --mark-bg: #b58900;
    --mark-fg: #fff;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; display: flex; min-height: 100vh; background: var(--bg); color: var(--fg); }
  aside { width: 280px; border-right: 1px solid var(--border); padding: 1rem; overflow-y: auto; max-height: 100vh; position: sticky; top: 0; font-size: 14px; }
  .sidebar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
  aside h1 { font-size: 1rem; margin: 0; }
  aside ul { list-style: none; padding-left: 1rem; margin: 0; }
  aside > ul { padding-left: 0; }
  aside li { margin: 0.15rem 0; }
  aside a { color: inherit; text-decoration: none; display: block; padding: 2px 6px; border-radius: 4px; }
  aside a:hover { background: var(--hover); }
  aside .file.active a { background: var(--accent-bg); font-weight: 600; }
  aside summary { cursor: pointer; padding: 2px 6px; border-radius: 4px; }
  aside summary:hover { background: var(--hover); }
  .theme-toggle { background: none; border: 1px solid var(--border); color: inherit; cursor: pointer; padding: 4px 8px; border-radius: 4px; font-size: 14px; }
  .theme-toggle:hover { background: var(--hover); }
  .search-form { margin-bottom: 1rem; }
  .search-input { width: 100%; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--fg); font-size: 13px; }
  .search-input:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
  main { flex: 1; padding: 2rem 3rem; max-width: 900px; margin-inline: auto; line-height: 1.7; min-width: 0; }
  main a { color: var(--accent); }
  main img { max-width: 100%; }
  main pre { background: var(--pre-bg); padding: 1rem; border-radius: 6px; overflow-x: auto; border: 1px solid var(--border); }
  main code { background: var(--code-bg); padding: 2px 4px; border-radius: 3px; font-size: 0.9em; }
  main pre code { background: none; padding: 0; }
  main blockquote { border-left: 4px solid var(--border); margin: 1rem 0; padding: 0.2rem 1rem; color: var(--muted); }
  main table { border-collapse: collapse; }
  main th, main td { border: 1px solid var(--border); padding: 6px 10px; }
  main h1, main h2, main h3 { line-height: 1.3; }
  main h1 { border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; }
  main mark { background: var(--mark-bg); color: var(--mark-fg); padding: 0 2px; border-radius: 2px; }
  main.editable { cursor: text; }
  .editor { width: 100%; min-height: calc(100vh - 8rem); padding: 1rem; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 14px; line-height: 1.6; background: var(--bg); color: var(--fg); border: 1px solid var(--border); border-radius: 6px; resize: vertical; }
  .editor:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
  .editor-shortcut { color: var(--muted); font-size: 12px; margin-top: 0.5rem; text-align: right; }
  .search-summary { color: var(--muted); }
  .search-results { list-style: none; padding: 0; }
  .search-hit { margin-bottom: 1.2rem; padding: 0.75rem 1rem; border: 1px solid var(--border); border-radius: 6px; }
  .search-hit > a { display: flex; justify-content: space-between; align-items: center; text-decoration: none; }
  .search-count { background: var(--accent-bg); color: var(--accent); padding: 1px 8px; border-radius: 10px; font-size: 12px; font-weight: 600; }
  .search-matches { list-style: none; padding: 0.5rem 0 0 0; margin: 0.5rem 0 0; border-top: 1px solid var(--border); }
  .search-match { display: flex; gap: 8px; padding: 2px 0; font-size: 13px; }
  .search-line { color: var(--muted); font-family: ui-monospace, monospace; min-width: 3em; }
  .search-text { white-space: pre-wrap; word-break: break-all; }
  .search-more { color: var(--muted); font-size: 12px; padding-top: 4px; }
</style>
</head>
<body>
<aside>
<div class="sidebar-header">
<h1>bunfolio</h1>
<button class="theme-toggle" id="theme-toggle" title="テーマを切り替え">🌗</button>
</div>
<form class="search-form" action="/search" method="get">
<input class="search-input" type="search" name="q" placeholder="🔍 md内を検索…" value="${searchValue}" />
</form>
${opts.sidebar}
</aside>
<main${opts.edit ? ' class="editable" id="main-content"' : ' id="main-content"'}>
${opts.content}
</main>
${rawScript}
<script>${clientScript}</script>
</body>
</html>`;
}
