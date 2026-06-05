/// <reference lib="dom" />

// ちらつき防止のため、最初の描画前に保存済みテーマを <html> に反映する。
(() => {
  try {
    const t = localStorage.getItem("bunfolio-theme");
    // dataset.theme = "dark" は <html data-theme="dark"> と同じ。
    // CSS の :root[data-theme="dark"] がこの属性を見てテーマを切り替える。
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  } catch {}
})();
