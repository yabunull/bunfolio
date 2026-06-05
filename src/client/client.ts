/// <reference lib="dom" />

type ThemeMode = "auto" | "light" | "dark";

// テーマ切替: auto（OS追従）→ light → dark → auto を循環
(() => {
  const btn = document.getElementById("theme-toggle") as HTMLButtonElement;
  const icons: Record<ThemeMode, string> = { auto: "🌗", light: "☀️", dark: "🌙" };
  const next: Record<ThemeMode, ThemeMode> = { auto: "light", light: "dark", dark: "auto" };

  const current = (): ThemeMode => {
    const t = localStorage.getItem("bunfolio-theme");
    return t === "light" || t === "dark" ? t : "auto";
  };

  const apply = (mode: ThemeMode) => {
    if (mode === "auto") {
      delete document.documentElement.dataset.theme;
      localStorage.removeItem("bunfolio-theme");
    } else {
      document.documentElement.dataset.theme = mode;
      localStorage.setItem("bunfolio-theme", mode);
    }
    btn.textContent = icons[mode];
    btn.title = `テーマ: ${mode}（クリックで切替）`;
  };

  apply(current());
  btn.addEventListener("click", () => apply(next[current()]));
})();

// クリック編集: 本文をクリック → textarea に切替 → Ctrl/Cmd+S で保存 → 再レンダリング
(() => {
  const src = document.getElementById("bunfolio-source");
  if (!src) return;
  const main = document.getElementById("main-content") as HTMLElement;
  // data-path には `docs/README.md` のような編集対象 md の相対パスが入る。
  const path = src.dataset.path ?? "";
  let raw = src.textContent ?? "";
  let editing = false;

  const cancel = (ta?: HTMLTextAreaElement) => {
    if (ta && ta.value !== raw && !confirm("変更を破棄しますか？")) return;
    location.reload();
  };

  const save = (content: string) => {
    fetch("/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, content }),
    })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        location.reload();
      })
      .catch((err: Error) => {
        alert(`保存に失敗しました: ${err.message}`);
      });
  };

  const enterEdit = () => {
    if (editing) return;
    editing = true;

    const hint = document.createElement("div");
    hint.className = "editor-shortcut";
    hint.textContent = "Cmd/Ctrl+S で保存 · Cmd/Ctrl+. でキャンセル";

    const ta = document.createElement("textarea");
    ta.className = "editor";
    ta.value = raw;

    main.innerHTML = "";
    main.appendChild(ta);
    main.appendChild(hint);
    ta.focus();
    // カーソルを最後にセットする
    ta.setSelectionRange(ta.value.length, ta.value.length);

    // main の外側をクリックしたら編集をキャンセル
    const outsideClick = (e: MouseEvent) => {
      if (!editing) return;
      const target = e.target as Node;
      if (main.contains(target)) return;
      let t: Node | null = target;
      while (t) {
        // sidebarは除外する
        if ((t as HTMLElement).tagName === "A") return;
        t = t.parentNode;
      }
      cancel(ta);
    };
    setTimeout(() => document.addEventListener("click", outsideClick), 0);

    ta.addEventListener("keydown", (e) => {
      const saveKey = (e.metaKey || e.ctrlKey) && e.key === "s";
      const cancelKey = (e.metaKey || e.ctrlKey) && e.key === ".";
      if (saveKey) {
        e.preventDefault();
        save(ta.value);
      } else if (cancelKey) {
        e.preventDefault();
        cancel(ta);
      }
    });
  };

  // 本文エリアをクリックしたら編集を開始する。
  main.addEventListener("click", (e) => {
    if (editing) return;
    let t: Node | null = e.target as Node;
    while (t && t !== main) {
      const tag = (t as HTMLElement).tagName;
      // リンク・画像・入力欄のクリックは、それぞれの通常動作を優先する。
      if (tag === "A" || tag === "IMG" || tag === "INPUT") return;
      t = t.parentNode;
    }
    enterEdit();
  });
})();
