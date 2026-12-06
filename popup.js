/* global GHT_STORAGE_KEY, GHT_DEFAULT_LOCALE, GHT_LOCALE_OPTIONS, GHT_ANNOT_COLOR_KEY, GHT_ANNOT_COLOR_LIGHT_KEY, GHT_ANNOT_COLOR_DARK_KEY, GHT_ANNOT_COLOR_OPTIONS, GHT_ANNOT_OPACITY_KEY, GHT_ANNOT_OPACITY_LIGHT_KEY, GHT_ANNOT_OPACITY_DARK_KEY, GHT_ANNOT_OPACITY_MIN, GHT_ANNOT_OPACITY_MAX, ghtNormalizeAnnotColor, ghtClampAnnotOpacity, ghtMigrateAnnotColors, ghtMigrateAnnotOpacities, ghtAnnotColorValueForMode, GHT_REPO_URL, GHT_MSG_REPORT_CONTEXT */

(function initPopup() {
  const select = document.getElementById("locale");
  if (!select) return;

  const COLOR_LABEL_KEYS = {
    black: "colorBlack",
    blue: "colorBlue",
    green: "colorGreen",
    amber: "colorAmber",
    gray: "colorGray",
    red: "colorRed",
    purple: "colorPurple",
    pink: "colorPink",
  };

  /** @type {Record<string, string>|null} */
  let optionsStrings = null;
  let optionsLoadSeq = 0;

  function optionsPackId(locale) {
    const code = locale == null ? "" : String(locale);
    if (!code || code === "off") return GHT_DEFAULT_LOCALE;
    const allowed = GHT_LOCALE_OPTIONS.some((option) => option.value === code);
    return allowed ? code : GHT_DEFAULT_LOCALE;
  }

  function colorLabel(option) {
    const key = COLOR_LABEL_KEYS[option.id];
    if (key && optionsStrings && optionsStrings[key]) return optionsStrings[key];
    return option.label;
  }

  function applyColorLabels() {
    for (const palette of document.querySelectorAll(".color-palette")) {
      const buttons = palette.querySelectorAll(".swatch");
      for (let i = 0; i < buttons.length; i++) {
        const option = GHT_ANNOT_COLOR_OPTIONS[i];
        if (!option) continue;
        const label = colorLabel(option);
        buttons[i].title = label;
        buttons[i].setAttribute("aria-label", label);
      }
    }
  }

  function applyOffLocaleLabel() {
    const offOption = select.querySelector('option[value="off"]');
    if (!offOption) return;
    const fallback = GHT_LOCALE_OPTIONS.find((option) => option.value === "off");
    offOption.textContent =
      (optionsStrings && optionsStrings.localeOff) || (fallback && fallback.label) || "なし";
  }

  function applyOptionsStrings(strings) {
    optionsStrings = strings || null;
    if (!optionsStrings) return;

    for (const el of document.querySelectorAll("[data-i18n]")) {
      const key = el.getAttribute("data-i18n");
      if (key && optionsStrings[key] != null) el.textContent = optionsStrings[key];
    }
    for (const el of document.querySelectorAll("[data-i18n-title]")) {
      const key = el.getAttribute("data-i18n-title");
      if (key && optionsStrings[key] != null) el.setAttribute("title", optionsStrings[key]);
    }

    const lightOpacity = document.getElementById("annot-opacity-light");
    const darkOpacity = document.getElementById("annot-opacity-dark");
    if (lightOpacity && optionsStrings.opacityAriaLight) {
      lightOpacity.setAttribute("aria-label", optionsStrings.opacityAriaLight);
    }
    if (darkOpacity && optionsStrings.opacityAriaDark) {
      darkOpacity.setAttribute("aria-label", optionsStrings.opacityAriaDark);
    }

    applyOffLocaleLabel();
    applyColorLabels();
  }

  function loadOptionsStrings(locale) {
    const pack = optionsPackId(locale);
    const seq = ++optionsLoadSeq;
    const url = chrome.runtime.getURL("src/locales/" + pack + "/options.json");
    return fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("options " + res.status);
        return res.json();
      })
      .then((data) => {
        if (seq !== optionsLoadSeq) return;
        document.documentElement.lang = pack;
        applyOptionsStrings(data);
      })
      .catch(() => {
        if (seq !== optionsLoadSeq) return;
      });
  }

  for (const option of GHT_LOCALE_OPTIONS) {
    const el = document.createElement("option");
    el.value = option.value;
    el.textContent = option.label;
    select.appendChild(el);
  }

  chrome.storage.sync.get({ [GHT_STORAGE_KEY]: GHT_DEFAULT_LOCALE }, (result) => {
    const value = result[GHT_STORAGE_KEY];
    const allowed = GHT_LOCALE_OPTIONS.some((option) => option.value === value);
    select.value = allowed ? value : GHT_DEFAULT_LOCALE;
    loadOptionsStrings(select.value);
  });

  select.addEventListener("change", () => {
    chrome.storage.sync.set({ [GHT_STORAGE_KEY]: select.value });
    loadOptionsStrings(select.value);
  });
})();

(function initAnnotStyle() {
  const lightPalette = document.getElementById("annot-color-light");
  const darkPalette = document.getElementById("annot-color-dark");
  const lightOpacityInput = document.getElementById("annot-opacity-light");
  const darkOpacityInput = document.getElementById("annot-opacity-dark");
  if (!lightPalette || !darkPalette || !lightOpacityInput || !darkOpacityInput) return;

  function setSelected(palette, value) {
    for (const button of palette.querySelectorAll(".swatch")) {
      button.setAttribute("aria-selected", button.dataset.color === value ? "true" : "false");
    }
  }

  function opacityToSlider(opacity) {
    return String(Math.round(ghtClampAnnotOpacity(opacity) * 100));
  }

  function sliderToOpacity(value) {
    return ghtClampAnnotOpacity(Number(value) / 100);
  }

  function buildPalette(palette, mode, storageKey) {
    for (const option of GHT_ANNOT_COLOR_OPTIONS) {
      const value = ghtAnnotColorValueForMode(mode, option);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.color = value;
      button.title = option.label;
      button.setAttribute("aria-label", option.label);
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", "false");
      button.style.setProperty("--swatch", value);
      if (value === "#ffffff") button.classList.add("swatch--white");
      if (value === "#000000") button.classList.add("swatch--black");
      button.addEventListener("click", () => {
        setSelected(palette, value);
        chrome.storage.sync.set({ [storageKey]: value });
      });
      palette.appendChild(button);
    }
  }

  function setupOpacityInput(input, storageKey, ariaLabel) {
    input.min = String(Math.round(GHT_ANNOT_OPACITY_MIN * 100));
    input.max = String(Math.round(GHT_ANNOT_OPACITY_MAX * 100));
    input.setAttribute("aria-label", ariaLabel);
    input.addEventListener("input", () => {
      chrome.storage.sync.set({ [storageKey]: sliderToOpacity(input.value) });
    });
  }

  buildPalette(lightPalette, "light", GHT_ANNOT_COLOR_LIGHT_KEY);
  buildPalette(darkPalette, "dark", GHT_ANNOT_COLOR_DARK_KEY);
  setupOpacityInput(lightOpacityInput, GHT_ANNOT_OPACITY_LIGHT_KEY, "ライトモードの注釈の濃さ");
  setupOpacityInput(darkOpacityInput, GHT_ANNOT_OPACITY_DARK_KEY, "ダークモードの注釈の濃さ");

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
      setSelected(lightPalette, ghtNormalizeAnnotColor(colors.light, "light"));
      setSelected(darkPalette, ghtNormalizeAnnotColor(colors.dark, "dark"));
      lightOpacityInput.value = opacityToSlider(opacities.light);
      darkOpacityInput.value = opacityToSlider(opacities.dark);
    }
  );
})();

(function initReport() {
  // 追加の権限は使わない:
  // - tabs.query の結果は tab.id のみ使う（url は tabs 権限なしでは読めない）
  // - ページパスと選択テキストは github.com 上の content script から受け取る
  // - tabs.create は権限不要
  function getContext(callback) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || tab.id == null) {
        callback({});
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: GHT_MSG_REPORT_CONTEXT }, (response) => {
        // github.com 以外のタブでは content script が無いのでエラーになる
        if (chrome.runtime.lastError || !response) {
          callback({});
          return;
        }
        callback(response);
      });
    });
  }

  function truncate(text, max) {
    const value = String(text || "");
    return value.length > max ? value.slice(0, max - 1) + "…" : value;
  }

  function openIssue(kind) {
    getContext((context) => {
      const pageUrl = context.url || "";
      const selection = context.selection || "";
      const params = new URLSearchParams();
      if (kind === "fix") {
        params.set("template", "translation-fix.yml");
        params.set("title", selection ? `[訳の修正] ${truncate(selection, 60)}` : "[訳の修正] ");
        if (pageUrl) params.set("page_url", pageUrl);
        if (selection) params.set("current", selection);
      } else {
        params.set("template", "untranslated.yml");
        params.set("title", selection ? `[未訳] ${truncate(selection, 60)}` : "[未訳] ");
        if (pageUrl) params.set("page_url", pageUrl);
        if (selection) params.set("english_text", selection);
      }
      chrome.tabs.create({ url: `${GHT_REPO_URL}/issues/new?${params.toString()}` });
      window.close();
    });
  }

  const untranslated = document.getElementById("report-untranslated");
  const fix = document.getElementById("report-fix");
  if (untranslated) untranslated.addEventListener("click", () => openIssue("untranslated"));
  if (fix) fix.addEventListener("click", () => openIssue("fix"));
})();
