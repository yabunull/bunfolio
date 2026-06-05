import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { escapeHtml } from "./security.ts";

export type SearchHit = {
  path: string; // root からの相対パス
  matches: { line: number; text: string }[]; // ヒットした行（前後トリムは行わない）
  total: number; // ファイル内の総ヒット件数
};

const MAX_MATCHES_PER_FILE = 5;
const MAX_FILES = 100;

// 全 md/mdx を走査して検索文字列にマッチする行を返す。
// 大文字小文字を区別しない単純なサブストリング検索（grep 相当）。
export async function searchInDir(
  root: string,
  query: string,
): Promise<SearchHit[]> {
  const q = query.trim();
  if (!q) return [];
  // 比較用に検索語を小文字へそろえる。表示用の query は別で保持する。
  const needle = q.toLowerCase();

  // root 配下から検索対象の md/mdx ファイル一覧を集める。
  const files: string[] = [];
  await collectFiles(root, root, files);

  const hits: SearchHit[] = [];
  for (const full of files) {
    const text = await Bun.file(full).text();
    const lines = text.split(/\r?\n/);
    const matches: { line: number; text: string }[] = [];
    let total = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      // 行も小文字化して、大文字小文字を区別せずに検索する。
      if (line.toLowerCase().includes(needle)) {
        total++;
        if (matches.length < MAX_MATCHES_PER_FILE) {
          matches.push({ line: i + 1, text: line });
        }
      }
    }
    if (matches.length > 0) {
      // path は画面表示や /view?path=... に使うため root からの相対パスにする。
      hits.push({ path: relative(root, full), matches, total });
    }
    if (hits.length >= MAX_FILES) break;
  }
  // ヒット件数の多い順
  hits.sort((a, b) => b.total - a.total);
  return hits;
}

async function collectFiles(
  root: string,
  current: string,
  out: string[],
): Promise<void> {
  // current の直下のエントリだけを返す
  const entries = await readdir(current, { withFileTypes: true });
  for (const e of entries) {
    // 隠しディレクトリや node_modules は検索対象から外す。
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    // 絶対パスを作る. 例: /repo/docs/a.md
    const full = join(current, e.name);
    if (e.isDirectory()) {
      await collectFiles(root, full, out);
    } else if (e.isFile() && /\.mdx?$/i.test(e.name)) {
      out.push(full);
    }
  }
}

// 検索結果を HTML に整形する。マッチ部分は <mark> でハイライト。
export function renderSearchResults(query: string, hits: SearchHit[]): string {
  const q = query.trim();
  // 空検索の場合は結果一覧ではなく入力案内を出す。
  if (!q) {
    return `<h1>検索</h1><p>キーワードを入力してください。</p>`;
  }
  if (hits.length === 0) {
    return `<h1>検索: ${escapeHtml(q)}</h1><p>ヒットなし。</p>`;
  }
  const items = hits
    .map((h) => {
      const href = `/view?path=${encodeURIComponent(h.path)}`;
      const matchList = h.matches
        .map((m) => {
          // 検索語に一致した部分だけ <mark> で囲む。
          const highlighted = highlight(m.text, q);
          return `<li class="search-match"><span class="search-line">L${m.line}</span> <span class="search-text">${highlighted}</span></li>`;
        })
        .join("");
      const more =
        h.total > h.matches.length
          ? `<li class="search-more">他 ${h.total - h.matches.length} 件…</li>`
          : "";
      return `<li class="search-hit"><a href="${href}"><strong>${escapeHtml(h.path)}</strong> <span class="search-count">${h.total}</span></a><ul class="search-matches">${matchList}${more}</ul></li>`;
    })
    .join("");
  return `<h1>検索: ${escapeHtml(q)}</h1><p class="search-summary">${hits.length} ファイルでヒット</p><ul class="search-results">${items}</ul>`;
}

function highlight(line: string, query: string): string {
  // 大文字小文字を区別しない置換（簡易）
  const idx = line.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) return escapeHtml(line);
  const before = line.slice(0, idx);
  const match = line.slice(idx, idx + query.length);
  const after = line.slice(idx + query.length);
  return `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${highlight(after, query)}`;
}
