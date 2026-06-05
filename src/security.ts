import { isAbsolute, relative, sep } from "node:path";

// パストラバーサル対策: target が root の配下にあるかをチェックする。
// `?path=../../etc/passwd` のようなクエリで root 外を参照されるのを防ぐ。
export function isPathInside(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
}

// パス文字列の末尾が .md または .mdx かだけを判定する。
export function isMarkdownPath(path: string): boolean {
  return /\.mdx?$/i.test(path);
}

// WebSocket 接続元がこのローカルサーバー自身かを確認する。
export function isAllowedOrigin(
  origin: string | undefined,
  port: number,
): boolean {
  if (!origin) return false;
  return (
    origin === `http://localhost:${port}` ||
    origin === `http://127.0.0.1:${port}`
  );
}

// ファイル名・ディレクトリ名を HTML に埋め込むときに XSS を防ぐためのエスケープ。
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
