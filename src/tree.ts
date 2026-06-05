import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { escapeHtml } from "./security.ts";

// サイドバーに表示するファイルツリーのノード
export type TreeNode = {
  name: string; // 表示名（ファイル名 or ディレクトリ名）
  path: string; // root からの相対パス
  type: "dir" | "file";
  children?: TreeNode[];
};

// 指定ディレクトリを再帰的に走査して md ファイルのツリーを作る。
// - ドットファイル / node_modules は除外
// - md/mdx ファイルだけを拾う
// - 中身が空のディレクトリはツリーに含めない
export async function buildTree(
  root: string,
  current = root,
): Promise<TreeNode[]> {
  // 直下の中身を一覧取得（withFileTypes でファイル/フォルダ判定も同時に）
  const entries = await readdir(current, { withFileTypes: true });
  const nodes: TreeNode[] = [];
  for (const e of entries) {
    // ドットファイルと node_modules はサイドバーに出さない
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    // 子ノード操作用のパス。CLI 起動時に root は resolve(args.dir) 済みなので、
    // このアプリの通常経路では絶対パスになる。例: /repo/docs/a.md
    const full = join(current, e.name);
    if (e.isDirectory()) {
      // フォルダ: 中を再帰的に走査
      const children = await buildTree(root, full);
      // 中に md が 1 件もないフォルダはツリーに入れない（空フォルダの非表示）
      if (children.length > 0) {
        nodes.push({
          name: e.name,
          path: relative(root, full),
          type: "dir",
          children,
        });
      }
    } else if (e.isFile() && /\.mdx?$/i.test(e.name)) {
      // ファイル: 拡張子が .md / .mdx のものだけ採用
      nodes.push({
        name: e.name,
        path: relative(root, full),
        type: "file",
      });
    }
  }
  // ディレクトリ → ファイルの順、それぞれ名前でソート
  nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return nodes;
}

// ツリーノードをサイドバー用 HTML（<ul>/<li>）に変換する。
// activePath と一致するファイルにはハイライト用クラスを付ける。
export function renderTree(nodes: TreeNode[], activePath: string): string {
  // 各ノード（フォルダ or ファイル）を <li> 文字列に変換して配列に詰める
  const items = nodes.map((n) => {
    if (n.type === "dir") {
      // フォルダ: <details>/<summary> で折りたたみ可能に。中身は再帰で展開。
      const label = escapeHtml(n.name);
      const inner = renderTree(n.children ?? [], activePath);
      return [
        `<li class="dir">`,
        `<details open>`,
        `<summary>${label}</summary>`,
        inner,
        `</details>`,
        `</li>`,
      ].join("");
    } else {
      // ファイル: 今開いているファイルと一致したら active クラスでハイライト
      const active = n.path === activePath ? " active" : "";
      const href = `/view?path=${encodeURIComponent(n.path)}`;
      const label = escapeHtml(n.name);
      return [
        `<li class="file${active}">`,
        `<a href="${href}">${label}</a>`,
        `</li>`,
      ].join("");
    }
  });
  // 配列をくっつけて <ul> で囲んで完成
  return `<ul>${items.join("")}</ul>`;
}
