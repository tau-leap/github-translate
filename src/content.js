/* global ghtAnnotate, ghtClearAnnotations, ghtInitTooltips, ghtHideTip, ghtEnsureLocale, ghtLocaleReady, ghtApplyAnnotStyle, ghtMigrateAnnotColors, ghtMigrateAnnotOpacities, ghtIsLocaleEnabled, GHT_LOCALE, GHT_STORAGE_KEY, GHT_DEFAULT_LOCALE, GHT_ANNOT_COLOR_LIGHT, GHT_ANNOT_COLOR_DARK, GHT_ANNOT_COLOR_KEY, GHT_ANNOT_COLOR_LIGHT_KEY, GHT_ANNOT_COLOR_DARK_KEY, GHT_ANNOT_OPACITY_LIGHT, GHT_ANNOT_OPACITY_DARK, GHT_ANNOT_OPACITY_KEY, GHT_ANNOT_OPACITY_LIGHT_KEY, GHT_ANNOT_OPACITY_DARK_KEY, GHT_MSG_REPORT_CONTEXT */

(function initGitHubTranslator() {
  const pending = new Set();
  let scheduled = false;
  let started = false;
  let localeToken = 0;

  function flush() {
    scheduled = false;
    if (!ghtIsLocaleEnabled(GHT_LOCALE) || !ghtLocaleReady) {
      pending.clear();
      return;
    }
    const roots = Array.from(pending);
    pending.clear();
    for (const root of roots) {
      if (root.nodeType === Node.TEXT_NODE) {
        if (root.isConnected) ghtAnnotate(root);
        continue;
      }
      if (root.nodeType === Node.ELEMENT_NODE && !root.isConnected) continue;
      ghtAnnotate(root);
    }
  }

  function queue(node) {
    if (!node || !ghtIsLocaleEnabled(GHT_LOCALE) || !ghtLocaleReady) return;
    if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains("ght-annot")) {
      return;
    }
    pending.add(node);
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(flush);
  }

  function observe() {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type !== "childList") continue;
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.classList.contains("ght-annot") || node.closest(".ght-annot")) {
              continue;
            }
            queue(node);
          } else if (node.nodeType === Node.TEXT_NODE) {
            queue(node);
          }
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function applyLocale(locale) {
    const token = ++localeToken;
    if (typeof ghtHideTip === "function") ghtHideTip();
    ghtClearAnnotations();
    ghtEnsureLocale(locale).then(() => {
      if (token !== localeToken) return;
      if (ghtLocaleReady && ghtIsLocaleEnabled(GHT_LOCALE)) {
        ghtAnnotate(document.body || document.documentElement);
      }
    });
  }

  function reapplyAnnotStyle() {
    ghtApplyAnnotStyle(
      GHT_ANNOT_COLOR_LIGHT,
      GHT_ANNOT_COLOR_DARK,
      GHT_ANNOT_OPACITY_LIGHT,
      GHT_ANNOT_OPACITY_DARK
    );
  }

  function watchColorMode() {
    const root = document.documentElement;
    if (!root) return;

    const observer = new MutationObserver(() => {
      reapplyAnnotStyle();
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-color-mode", "data-light-theme", "data-dark-theme"],
    });

    if (typeof window.matchMedia === "function") {
      try {
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = () => {
          reapplyAnnotStyle();
        };
        if (typeof media.addEventListener === "function") {
          media.addEventListener("change", onChange);
        } else if (typeof media.addListener === "function") {
          media.addListener(onChange);
        }
      } catch (_err) {
        /* ignore */
      }
    }
  }

  function start() {
    if (started) return;
    started = true;

    // 色・濃さキーはデフォルトを渡さない（未設定とデフォルト値を区別し、旧キー移行するため）
    chrome.storage.sync.get(
      [
        GHT_STORAGE_KEY,
        GHT_ANNOT_COLOR_KEY,
        GHT_ANNOT_COLOR_LIGHT_KEY,
        GHT_ANNOT_COLOR_DARK_KEY,
        GHT_ANNOT_OPACITY_KEY,
        GHT_ANNOT_OPACITY_LIGHT_KEY,
        GHT_ANNOT_OPACITY_DARK_KEY,
      ],
      (result) => {
        const colors = ghtMigrateAnnotColors(result);
        const opacities = ghtMigrateAnnotOpacities(result);
        const locale =
          result[GHT_STORAGE_KEY] == null ? GHT_DEFAULT_LOCALE : result[GHT_STORAGE_KEY];
        ghtApplyAnnotStyle(colors.light, colors.dark, opacities.light, opacities.dark);
        applyLocale(locale);
        ghtInitTooltips();
        observe();
        watchColorMode();
      }
    );

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync") return;
      const styleChanged =
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_COLOR_LIGHT_KEY) ||
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_COLOR_DARK_KEY) ||
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_COLOR_KEY) ||
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_OPACITY_LIGHT_KEY) ||
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_OPACITY_DARK_KEY) ||
        Object.prototype.hasOwnProperty.call(changes, GHT_ANNOT_OPACITY_KEY);
      if (styleChanged) {
        chrome.storage.sync.get(
          [
            GHT_ANNOT_COLOR_KEY,
            GHT_ANNOT_COLOR_LIGHT_KEY,
            GHT_ANNOT_COLOR_DARK_KEY,
            GHT_ANNOT_OPACITY_KEY,
            GHT_ANNOT_OPACITY_LIGHT_KEY,
            GHT_ANNOT_OPACITY_DARK_KEY,
          ],
          (result) => {
            const colors = ghtMigrateAnnotColors(result);
            const opacities = ghtMigrateAnnotOpacities(result);
            ghtApplyAnnotStyle(colors.light, colors.dark, opacities.light, opacities.dark);
          }
        );
      }
      if (Object.prototype.hasOwnProperty.call(changes, GHT_STORAGE_KEY)) {
        applyLocale(changes[GHT_STORAGE_KEY].newValue);
      }
    });
  }

  // リポジトリ配下なら /owner/repo を除いたパス（例: /settings）にする。
  // サイト共通ページはそのまま（例: /notifications）。owner/repo 名を Issue に載せないため。
  const GHT_SITE_PATH_ROOTS = new Set([
    "settings",
    "notifications",
    "issues",
    "pulls",
    "search",
    "marketplace",
    "sponsors",
    "orgs",
    "organizations",
    "account",
    "login",
    "logout",
    "signup",
    "sessions",
    "new",
    "topics",
    "collections",
    "explore",
    "features",
    "pricing",
    "about",
    "security",
    "customer-stories",
    "enterprise",
    "github-copilot",
    "codespaces",
    "copilot",
  ]);

  function reportPagePath() {
    const search = location.search || "";
    const match = location.pathname.match(/^\/([^/]+)\/([^/]+)(\/.*)?$/);
    if (match && !GHT_SITE_PATH_ROOTS.has(match[1])) {
      return (match[3] || "/") + search;
    }
    return (location.pathname || "/") + search;
  }

  // ポップアップの「未訳を報告」から、表示中のページパスと選択テキストを問い合わせる。
  // 値はポップアップに返すだけで、どこにも送信しない（Issue 画面を開くのはユーザー操作）。
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== GHT_MSG_REPORT_CONTEXT) return;
    const selection = window.getSelection ? String(window.getSelection() || "") : "";
    sendResponse({
      url: reportPagePath(),
      selection: selection.replace(/\s+/g, " ").trim().slice(0, 500),
    });
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
