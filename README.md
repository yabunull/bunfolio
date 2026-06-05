# bunfolio

Bun ネイティブの Markdown ローカルビューア兼軽量エディタ CLI。プロジェクトディレクトリ内の Markdown を一発で localhost にホストし、サイドバー付きで閲覧・検索・編集できます。

```bash
# npm 公開後
bunx bunfolio .

# npm 未公開のまま GitHub から試す場合
bunx github:yabunull/bunfolio .
```

## 特徴

- **Bun ネイティブ**: 本体依存は [Hono](https://hono.dev) のみ。Markdown パースは Bun 組み込みの `Bun.markdown.html()`（Zig 製 CommonMark パーサ）を利用
- **設定不要**: `index.html` も config も不要。ディレクトリを指定するだけで起動
- **サイドバー自動生成**: ディレクトリ階層をツリー表示、折りたたみ可能
- **全文検索**: サイドバーの検索ボックスから配下の md を grep
- **クリック編集**: Markdown 本文をクリックして textarea 編集、Cmd/Ctrl+S で保存
- **ライト/ダーク対応**: OS 設定に追従、ボタンで明示切替も可能
- **Claude Code 等で生成された md 群を眺める用途を意識**

## 動作要件

- [Bun](https://bun.com) 1.3+（`Bun.markdown.html()` 利用のため）

## 使い方

```bash
# npm 公開後: カレントディレクトリの md をホスト
bunx bunfolio .

# npm 未公開の場合
bunx github:yabunull/bunfolio .

# 任意のディレクトリ
bunx bunfolio ./docs

# ポート変更
bunx bunfolio ./docs --port 8080

# ブラウザを自動で開かない
bunx bunfolio ./docs --no-open
```

起動すると `http://localhost:3000` が開き、サイドバーから md ファイルを選択できます。

本文エリアをクリックすると編集モードに切り替わります。

- 保存: `Cmd+S` / `Ctrl+S`
- キャンセル: `Esc`
- 編集対象: `.md` / `.mdx`

### CLI オプション

| オプション | 説明 | デフォルト |
|---|---|---|
| `<dir>` | 対象ディレクトリ（位置引数） | `.` |
| `--port <n>` / `-p <n>` | 待ち受けポート | `3000` |
| `--no-open` | 起動時にブラウザを開かない | （開く） |
| `--help` / `-h` | ヘルプを表示 | — |

## セキュリティ上の注意

bunfolio はローカルファイルをブラウザで閲覧・編集するための開発者向けツールです。

- 信頼できない Markdown ディレクトリを開かないでください
- Markdown 内の raw HTML はブラウザで実行される可能性があります
- 起動したサーバはローカル利用を前提としています

## 開発

```bash
# 依存インストール
bun install

# 起動
bun run start

# ソース変更を監視して起動
bun run dev

# テスト
bun test
```

## 既知の制限

- 高機能エディタ機能はありません
- Markdown raw HTML の完全なサニタイズは行いません
- 大規模ドキュメント向けの検索インデックスはありません
- 画像や静的アセットの専用配信はまだありません

## スコープ外

- 高機能エディタ機能（シンタックスハイライト・補完など）
- 静的サイトジェネレータ機能
- 認証・ユーザー管理

## ライセンス

MIT
