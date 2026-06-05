import { posix } from "node:path";

// md 内のリンク `[label](./other.md)` を bunfolioで扱えるように`/view?path=...` 形式に書き換える。
export function rewriteMarkdownLinks(
  html: string,
  currentRelPath: string,
): string {
  // 現在表示している md ファイルがあるディレクトリ。
  const currentDir = posix.dirname(currentRelPath) || ".";
  // htmlの中のリンク部分に対して処理を実施する
  return html.replace(/<a\s+href="([^"]+)"/g, (match, href: string) => {
    // `href` は `<a href="...">` の `...` 部分。
    if (
      /^[a-z][a-z0-9+\-.]*:/i.test(href) || 
      href.startsWith("//") ||
      href.startsWith("#") ||
      href.startsWith("/")
    ) {
      return match;
    }
    // `#usage` のような fragment は、ページ内の見出し位置へジャンプするための指定。
    const hashIndex = href.indexOf("#");
    const hasFragment = hashIndex !== -1;
    // pathPart には `README.md` のようなファイルパス部分が入る。
    const pathPart = hasFragment ? href.slice(0, hashIndex) : href;
    // fragment には `#usage` のようなページ内ジャンプ指定、なければ空文字が入る。
    const fragment = hasFragment ? href.slice(hashIndex) : "";
    if (!pathPart || !/\.mdx?$/i.test(pathPart)) return match;
    const resolved = posix.normalize(posix.join(currentDir, pathPart));
    return `<a href="/view?path=${encodeURIComponent(resolved)}${fragment}"`;
  });
}
