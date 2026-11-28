(() => {
  const key = "bloomrank_theme";
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let preference;

  function apply(value) {
    preference = value === "light" || value === "dark" ? value : "auto";
    if (preference === "auto") delete root.dataset.theme;
    else root.dataset.theme = preference;
    const dark = preference === "dark" || (preference === "auto" && scheme.matches);
    themeColor.content = dark ? "#1A1220" : "#FFF5F8";
  }

  try { apply(localStorage.getItem(key)); }
  catch { apply("auto"); }

  scheme.addEventListener("change", () => apply(preference));
  document.addEventListener("DOMContentLoaded", () => {
    const selector = document.getElementById("appearance");
    if (!selector) return;
    selector.value = preference;
    selector.addEventListener("change", () => {
      apply(selector.value);
      try { localStorage.setItem(key, preference); }
      catch { /* The current page can still change appearance. */ }
    });
    window.addEventListener("storage", event => {
      if (event.key !== key) return;
      apply(event.newValue);
      selector.value = preference;
    });
  });
})();
