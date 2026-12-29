import { features, sites, getSiteBase, resolveLinkUrl } from "./links.js";
import {
  sortByOrder,
  countTotalLinks,
  shouldShowSearch,
  parseForceSearchFlag,
  getInitialSiteEnv,
  formatSiteDisplayName,
  formatQualifiedLinkLabel,
  makePinKey,
  flattenLinks,
  resolvePinnedKeys,
  togglePinKey,
  filterLinks,
} from "./portal-core.js";
import QRCode from "./qrcode.js";

const CHECK_INTERVAL_MS = 60_000;
const CHECK_TIMEOUT_MS = 5_000;
const PIN_STORAGE_KEY = "doodle-portal:pinned:v1";

const orderedSites = sortByOrder(sites);

const portalBanner = document.getElementById("portal-banner");
const bannerArt = document.getElementById("banner-art");
const overallStatusEl = document.getElementById("overall-status");
const discoveryBar = document.getElementById("discovery-bar");
const searchInput = document.getElementById("search-input");
const searchClearBtn = document.getElementById("search-clear-btn");
const pinnedListEl = document.getElementById("pinned-list");
const searchResultsEl = document.getElementById("search-results");
const sitesContainer = document.getElementById("sites-container");
const srAnnouncer = document.getElementById("sr-announcer");

const qrDialog = document.getElementById("qr-dialog");
const qrDialogSite = document.getElementById("qr-dialog-site");
const qrDialogTitle = document.getElementById("qr-dialog-title");
const qrCanvas = document.getElementById("qr-canvas");
const qrUrlText = document.getElementById("qr-url-text");
const qrCopyBtn = document.getElementById("qr-copy-btn");
const qrOpenLink = document.getElementById("qr-open-link");
const qrCloseBtn = document.getElementById("qr-close-btn");

/** 記錄各網站目前的環境（"test" | "production"）與連線狀態 */
const siteEnvState = new Map(
  orderedSites.map((site) => [site.id, getInitialSiteEnv(site)])
);
const siteStatusState = new Map(
  orderedSites
    .filter((site) => Boolean(site.base))
    .map((site) => [site.id, "checking"])
);

/** 判斷搜尋與常用區是否顯示（滿 features.searchFrom 或網址帶 ?search=1 時顯示） */
const forceSearch = parseForceSearchFlag(window.location.search);
const discoveryEnabled = shouldShowSearch(
  countTotalLinks(orderedSites),
  features?.searchFrom,
  forceSearch
);

let pinnedKeys = resolvePinnedKeys(orderedSites, loadStoredPins());
let currentQuery = "";
let lastSearchMatches = [];
let checkTimerId = null;

/**
 * 從 localStorage 讀取常用釘選清單（失敗或未設定時回傳 null，改用 defaultPinned）
 * @returns {string[] | null}
 */
function loadStoredPins() {
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * 將常用釘選清單存入 localStorage（鍵值格式為 siteId/linkId）
 * @param {string[]} keys
 */
function saveStoredPins(keys) {
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // 無痕或儲存受限時安靜略過
  }
}

/**
 * 透過螢幕閱讀器通知區播報回饋文字
 * @param {string} message
 */
function announce(message) {
  if (srAnnouncer) {
    srAnnouncer.textContent = message;
  }
}

/**
 * 複製文字到剪貼簿（含不支援 Clipboard API 時的備援方案）
 * @param {string} text
 * @returns {Promise<boolean>}
 */
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 若權限受限則改用備援方式
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

/**
 * 觸發複製成功的按鈕文字回饋與螢幕閱讀器通知
 * @param {HTMLButtonElement} btn
 * @param {string} label
 */
function showCopyFeedback(btn, label) {
  const textEl = btn.querySelector(".action-btn-text") ?? btn;
  const originalText = btn.dataset.originalText ?? textEl.textContent;
  btn.dataset.originalText = originalText;

  btn.classList.add("is-copied");
  textEl.textContent = "已複製";
  announce(`已複製「${label}」網址`);

  window.clearTimeout(Number(btn.dataset.copyTimer || 0));
  const timer = window.setTimeout(() => {
    btn.classList.remove("is-copied");
    textEl.textContent = originalText;
  }, 1600);
  btn.dataset.copyTimer = String(timer);
}

/**
 * 建立內嵌 SVG 圖示
 * @param {"lock"|"copy"|"qr"|"star"|"star-filled"} kind
 * @returns {SVGSVGElement}
 */
function createIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", kind === "star-filled" ? "currentColor" : "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.1");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  if (kind === "lock") {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "5");
    rect.setAttribute("y", "11");
    rect.setAttribute("width", "14");
    rect.setAttribute("height", "10");
    rect.setAttribute("rx", "2");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");
    svg.append(rect, path);
    return svg;
  }

  if (kind === "copy") {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "9");
    rect.setAttribute("y", "9");
    rect.setAttribute("width", "11");
    rect.setAttribute("height", "11");
    rect.setAttribute("rx", "2");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1");
    svg.append(rect, path);
    return svg;
  }

  if (kind === "star" || kind === "star-filled") {
    const path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      "M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9z"
    );
    svg.append(path);
    return svg;
  }

  // qr 圖示
  const paths = [
    "M3 3h7v7H3z",
    "M14 3h7v7h-7z",
    "M3 14h7v7H3z",
    "M14 14h3v3h-3z",
    "M19 14h2v2h-2z",
    "M14 19h2v2h-2z",
    "M18 18h3v3h-3z",
  ];
  for (const d of paths) {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.append(p);
  }
  return svg;
}

/**
 * 建立路牌左側粉紅直線與底部箭頭裝飾
 * @returns {HTMLDivElement}
 */
function createSignpostRail() {
  const rail = document.createElement("div");
  rail.className = "signpost-rail";
  rail.setAttribute("aria-hidden", "true");

  const line = document.createElement("span");
  line.className = "rail-line";

  const arrow = document.createElement("span");
  arrow.className = "rail-arrow";

  rail.append(line, arrow);
  return rail;
}

/**
 * 在彈窗中繪製 QR Code
 * @param {string} siteName
 * @param {string} linkName
 * @param {string} url
 */
function openQrModal(siteName, linkName, url) {
  const qr = new QRCode(0, 0);
  qr.addData(url);
  qr.make();

  const count = qr.getModuleCount();
  const unit = 8;
  const margin = 4;
  const size = (count + margin * 2) * unit;

  qrCanvas.width = size;
  qrCanvas.height = size;

  const ctx = qrCanvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#414141";

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + margin) * unit, (row + margin) * unit, unit, unit);
      }
    }
  }

  qrDialogSite.textContent = siteName;
  qrDialogTitle.textContent = linkName;
  qrUrlText.textContent = url;
  qrOpenLink.href = url;
  qrCopyBtn.dataset.url = url;
  qrCopyBtn.dataset.label = `${siteName}・${linkName}`;

  if (typeof qrDialog.showModal === "function") {
    qrDialog.showModal();
  } else {
    qrDialog.setAttribute("open", "");
  }
}

/**
 * 建立單一對話框連結卡片（路牌清單與搜尋結果共用）
 * @param {object} site
 * @param {object} link
 * @param {object} [options]
 * @param {boolean} [options.showSitePrefix] - 是否顯示「網站名稱・連結名稱」
 * @param {boolean} [options.isTopMatch] - 是否標記為搜尋第一筆（Enter 開啟對象）
 * @returns {HTMLDivElement}
 */
function createBubbleCard(site, link, options = {}) {
  const { showSitePrefix = false, isTopMatch = false } = options;
  const currentEnv = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
  const fullUrl = resolveLinkUrl(site, link, currentEnv);
  const siteDisplayName = formatSiteDisplayName(site, currentEnv);
  const qualifiedLabel = formatQualifiedLinkLabel(site, link, currentEnv);
  const pinKey = makePinKey(site.id, link.id);
  const isPinned = pinnedKeys.includes(pinKey);

  const card = document.createElement("div");
  card.className = "bubble-card";
  if (isTopMatch) {
    card.classList.add("is-top-match");
  }

  const anchor = document.createElement("a");
  anchor.className = "bubble-link";
  anchor.href = fullUrl;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.title = qualifiedLabel;

  const labelSpan = document.createElement("span");
  labelSpan.className = "bubble-link-label";
  if (showSitePrefix) {
    const sitePrefix = document.createElement("span");
    sitePrefix.className = "bubble-link-site";
    sitePrefix.textContent = siteDisplayName;
    labelSpan.append(sitePrefix, `・${link.name}`);
  } else {
    labelSpan.textContent = link.name;
  }
  anchor.append(labelSpan);

  if (link.locked) {
    const lockBadge = document.createElement("span");
    lockBadge.className = "lock-badge";
    lockBadge.title = "需要密碼";
    lockBadge.setAttribute("aria-label", "需要密碼");
    lockBadge.append(createIcon("lock"));
    anchor.append(lockBadge);
  }

  const actions = document.createElement("div");
  actions.className = "bubble-actions";

  // 達搜尋門檻時顯示釘選常用星號按鈕
  if (discoveryEnabled) {
    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = "action-btn pin-btn";
    pinBtn.setAttribute("aria-pressed", String(isPinned));
    pinBtn.setAttribute(
      "aria-label",
      isPinned ? `取消常用：${qualifiedLabel}` : `加入常用：${qualifiedLabel}`
    );
    pinBtn.title = isPinned ? "移出常用" : "加入常用";
    pinBtn.append(createIcon(isPinned ? "star-filled" : "star"));
    pinBtn.addEventListener("click", () => handleTogglePin(pinKey, qualifiedLabel));
    actions.append(pinBtn);
  }

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "action-btn";
  copyBtn.setAttribute("aria-label", `複製 ${qualifiedLabel} 網址`);
  copyBtn.title = "複製網址";

  const copyTextSpan = document.createElement("span");
  copyTextSpan.className = "action-btn-text";
  copyTextSpan.textContent = "複製";

  copyBtn.append(createIcon("copy"), copyTextSpan);
  copyBtn.addEventListener("click", async () => {
    const env = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
    const currentUrl = resolveLinkUrl(site, link, env);
    const ok = await copyText(currentUrl);
    if (ok) {
      showCopyFeedback(copyBtn, formatQualifiedLinkLabel(site, link, env));
    }
  });

  actions.append(copyBtn);

  if (link.qr) {
    const qrBtn = document.createElement("button");
    qrBtn.type = "button";
    qrBtn.className = "action-btn";
    qrBtn.setAttribute("aria-label", `顯示 ${qualifiedLabel} QR Code`);
    qrBtn.title = "顯示 QR Code";

    const qrTextSpan = document.createElement("span");
    qrTextSpan.className = "action-btn-text";
    qrTextSpan.textContent = "QR";

    qrBtn.append(createIcon("qr"), qrTextSpan);
    qrBtn.addEventListener("click", () => {
      const env = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
      const currentUrl = resolveLinkUrl(site, link, env);
      openQrModal(formatSiteDisplayName(site, env), link.name, currentUrl);
    });

    actions.append(qrBtn);
  }

  card.append(anchor, actions);
  return card;
}

/**
 * 切換單一連結的常用釘選狀態並重繪
 * @param {string} pinKey
 * @param {string} label
 */
function handleTogglePin(pinKey, label) {
  const wasPinned = pinnedKeys.includes(pinKey);
  pinnedKeys = togglePinKey(pinnedKeys, pinKey);
  saveStoredPins(pinnedKeys);
  announce(wasPinned ? `已將「${label}」移出常用` : `已將「${label}」加入常用`);
  renderAll();
}

/**
 * 渲染常用釘選列（每筆皆顯示「網站名稱・連結名稱」，含測試／正式環境標示）
 */
function renderPinnedBar() {
  if (!discoveryBar || !pinnedListEl) return;

  discoveryBar.hidden = !discoveryEnabled;
  if (!discoveryEnabled) return;

  pinnedListEl.innerHTML = "";

  const entriesByKey = new Map(
    flattenLinks(orderedSites, siteEnvState).map((entry) => [entry.key, entry])
  );

  const pinnedEntries = pinnedKeys
    .map((key) => entriesByKey.get(key))
    .filter(Boolean);

  if (pinnedEntries.length === 0) {
    const empty = document.createElement("span");
    empty.className = "pinned-empty";
    empty.textContent = "點連結旁的星號加入常用";
    pinnedListEl.append(empty);
    return;
  }

  for (const entry of pinnedEntries) {
    const chip = document.createElement("a");
    chip.className = "pinned-chip";
    chip.href = entry.url;
    chip.target = "_blank";
    chip.rel = "noopener noreferrer";
    chip.title = entry.qualifiedLabel;

    const text = document.createElement("span");
    text.className = "pinned-chip-text";
    text.textContent = entry.qualifiedLabel;
    chip.append(text);

    if (entry.link.locked) {
      const lockBadge = document.createElement("span");
      lockBadge.className = "lock-badge";
      lockBadge.title = "需要密碼";
      lockBadge.setAttribute("aria-label", "需要密碼");
      lockBadge.append(createIcon("lock"));
      chip.append(lockBadge);
    }

    pinnedListEl.append(chip);
  }
}

/**
 * 渲染搜尋結果區（有輸入關鍵字時顯示，結果一律呈現「網站名稱・連結名稱」）
 */
function renderSearchResults() {
  if (!searchResultsEl || !sitesContainer) return;

  const trimmed = currentQuery.trim();
  if (searchClearBtn) {
    searchClearBtn.hidden = trimmed.length === 0;
  }

  if (!discoveryEnabled || !trimmed) {
    lastSearchMatches = [];
    searchResultsEl.hidden = true;
    searchResultsEl.innerHTML = "";
    sitesContainer.hidden = false;
    return;
  }

  const allEntries = flattenLinks(orderedSites, siteEnvState);
  lastSearchMatches = filterLinks(allEntries, trimmed);

  sitesContainer.hidden = true;
  searchResultsEl.hidden = false;
  searchResultsEl.innerHTML = "";

  const body = document.createElement("div");
  body.className = "search-results-body";

  const header = document.createElement("div");
  header.className = "search-results-header";

  const title = document.createElement("h2");
  title.className = "search-results-title";
  title.textContent = `搜尋結果（${lastSearchMatches.length} 筆）`;

  const rule = document.createElement("span");
  rule.className = "site-rule";
  rule.setAttribute("aria-hidden", "true");

  const hint = document.createElement("span");
  hint.className = "search-results-hint";
  hint.textContent = "Enter 開第一筆・Esc 清空";

  header.append(title, rule, hint);
  body.append(header);

  if (lastSearchMatches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "search-empty-notice";
    empty.textContent = `找不到符合「${trimmed}」的連結，按 Esc 可清空搜尋。`;
    body.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "links-grid";
    lastSearchMatches.forEach((entry, index) => {
      list.append(
        createBubbleCard(entry.site, entry.link, {
          showSitePrefix: true,
          isTopMatch: index === 0,
        })
      );
    });
    body.append(list);
  }

  searchResultsEl.append(createSignpostRail(), body);
}

/**
 * 依 links.js 渲染多欄路牌網格（每個網站自成一支路牌，網站內連結一律單欄）
 */
function renderSites() {
  sitesContainer.innerHTML = "";
  for (const side of ["left", "right"]) {
    const accent = document.createElement("span");
    accent.className = `board-accent board-accent--${side}`;
    accent.setAttribute("aria-hidden", "true");
    sitesContainer.append(accent);
  }

  for (const site of orderedSites) {
    const currentEnv = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
    const hasBase = Boolean(getSiteBase(site, currentEnv));

    const signpost = document.createElement("section");
    signpost.className = "site-signpost";
    signpost.dataset.siteId = site.id;

    const body = document.createElement("div");
    body.className = "site-body";

    // 標題列：名稱 + 環境標記／切換 + 虛線分隔 + 連線小燈
    const headerRow = document.createElement("div");
    headerRow.className = "site-header-row";

    const title = document.createElement("h2");
    title.className = "site-title";
    title.textContent = site.name;
    headerRow.append(title);

    // 尚未填入正式站但有 badge 時，直接顯示標記（例如「測試站」）
    if (!site.baseProduction && site.badge) {
      const badge = document.createElement("span");
      badge.className = "site-badge";
      badge.textContent = site.badge;
      headerRow.append(badge);
    }

    const rule = document.createElement("span");
    rule.className = "site-rule";
    rule.setAttribute("aria-hidden", "true");
    headerRow.append(rule);

    // 僅在 baseProduction 有值時顯示測試站／正式站切換
    if (site.baseProduction) {
      const envSwitch = document.createElement("div");
      envSwitch.className = "env-switch";
      envSwitch.setAttribute("role", "group");
      envSwitch.setAttribute("aria-label", `${site.name}環境切換`);

      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "env-btn";
      testBtn.textContent = "測試";
      testBtn.setAttribute("aria-pressed", String(currentEnv === "test"));
      testBtn.addEventListener("click", () => switchSiteEnv(site.id, "test"));

      const prodBtn = document.createElement("button");
      prodBtn.type = "button";
      prodBtn.className = "env-btn";
      prodBtn.textContent = "正式";
      prodBtn.setAttribute("aria-pressed", String(currentEnv === "production"));
      prodBtn.addEventListener("click", () => switchSiteEnv(site.id, "production"));

      envSwitch.append(testBtn, prodBtn);
      headerRow.append(envSwitch);
    }

    if (hasBase) {
      const statusBadge = document.createElement("span");
      statusBadge.className = "site-status";
      statusBadge.dataset.siteStatus = site.id;
      statusBadge.dataset.state = siteStatusState.get(site.id) ?? "checking";

      const statusDot = document.createElement("span");
      statusDot.className = "status-dot";
      statusDot.setAttribute("aria-hidden", "true");

      const statusLabel = document.createElement("span");
      statusLabel.className = "site-status-label";
      statusLabel.textContent = statusTextForState(statusBadge.dataset.state);

      statusBadge.append(statusDot, statusLabel);
      headerRow.append(statusBadge);
    }

    body.append(headerRow);

    if (site.note) {
      const note = document.createElement("p");
      note.className = "site-note";
      note.textContent = site.note;
      body.append(note);
    }

    // 網站內連結一律單欄排列
    const grid = document.createElement("div");
    grid.className = "links-grid";

    for (const link of sortByOrder(site.links ?? [])) {
      grid.append(createBubbleCard(site, link));
    }

    body.append(grid);
    signpost.append(createSignpostRail(), body);
    sitesContainer.append(signpost);
  }
}

function renderAll() {
  renderPinnedBar();
  renderSites();
  renderSearchResults();
  updateStatusDom();
}

/**
 * 切換網站環境（測試站 / 正式站）並更新畫面與連線檢查
 * @param {string} siteId
 * @param {"test"|"production"} nextEnv
 */
function switchSiteEnv(siteId, nextEnv) {
  if (siteEnvState.get(siteId) === nextEnv) return;
  siteEnvState.set(siteId, nextEnv);
  if (siteStatusState.has(siteId)) {
    siteStatusState.set(siteId, "checking");
  }
  renderAll();
  checkAllSites();
}

function statusTextForState(state) {
  if (state === "online") return "連得到";
  if (state === "offline") return "連不上";
  return "檢查中…";
}

function updateStatusDom() {
  for (const site of orderedSites) {
    if (!siteStatusState.has(site.id)) continue;
    const state = siteStatusState.get(site.id) ?? "checking";
    const badge = sitesContainer.querySelector(`[data-site-status="${site.id}"]`);
    if (badge) {
      badge.dataset.state = state;
      const label = badge.querySelector(".site-status-label");
      if (label) label.textContent = statusTextForState(state);
    }
  }

  const values = Array.from(siteStatusState.values());
  let overall = "checking";
  let text = "連線檢查中…";

  if (values.length === 0 || values.every((v) => v === "online")) {
    overall = "online";
    text = "連線中";
  } else if (values.some((v) => v === "offline")) {
    overall = "offline";
    text = "部分連不上";
  } else if (values.some((v) => v === "online")) {
    overall = "online";
    text = "連線檢查中…";
  }

  overallStatusEl.dataset.state = overall;
  const overallTextEl = overallStatusEl.querySelector(".status-text");
  if (overallTextEl) {
    overallTextEl.textContent = text;
  }
}

/**
 * 檢查單一網站是否連得到（no-cors + 5 秒逾時）
 * @param {string} url
 * @returns {Promise<"online"|"offline">}
 */
async function probeUrl(url) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

  try {
    await fetch(url, {
      mode: "no-cors",
      cache: "no-store",
      signal: controller.signal,
    });
    return "online";
  } catch {
    return "offline";
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function checkAllSites() {
  if (document.hidden) return;

  await Promise.all(
    orderedSites.map(async (site) => {
      const env = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
      const base = getSiteBase(site, env);
      if (!base) return;
      const state = await probeUrl(`${base}/`);
      siteStatusState.set(site.id, state);
      updateStatusDom();
    })
  );
}

function startStatusPolling() {
  window.clearInterval(checkTimerId);
  checkTimerId = window.setInterval(() => {
    if (!document.hidden) {
      checkAllSites();
    }
  }, CHECK_INTERVAL_MS);
}

/**
 * 內嵌載入橫幅背景 assets/hero-banner.svg，並對 .arrow 群組做一次飛入動畫
 * 檔案尚未合併或讀取失敗時安靜略過，保留 CSS 淡青色漸層背景
 */
async function initBannerAnimation() {
  if (!bannerArt || !portalBanner) return;

  try {
    const res = await fetch("assets/hero-banner.svg", { cache: "no-store" });
    if (!res.ok) return;

    const svgText = await res.text();
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return;

    svg.setAttribute("aria-hidden", "true");
    if (!svg.getAttribute("preserveAspectRatio")) {
      svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    }

    bannerArt.innerHTML = "";
    bannerArt.append(document.importNode(svg, true));
    portalBanner.classList.add("has-inline-banner");

    const mountedSvg = bannerArt.querySelector("svg");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (mountedSvg && !reduceMotion) {
      requestAnimationFrame(() => {
        mountedSvg.classList.add("is-animating");
      });
    }
  } catch {
    // 橫幅 SVG 尚未合併或於 file:// 開啟時安靜略過
  }
}

/**
 * 綁定搜尋輸入框與鍵盤快捷鍵（/ 聚焦、Enter 開第一筆、Esc 清空）
 */
function initSearchControls() {
  if (!discoveryEnabled || !searchInput) return;

  searchInput.addEventListener("input", () => {
    currentQuery = searchInput.value;
    renderSearchResults();
  });

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && lastSearchMatches.length > 0) {
      event.preventDefault();
      window.open(lastSearchMatches[0].url, "_blank", "noopener,noreferrer");
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      if (currentQuery) {
        currentQuery = "";
        searchInput.value = "";
        renderSearchResults();
      } else {
        searchInput.blur();
      }
    }
  });

  searchClearBtn?.addEventListener("click", () => {
    currentQuery = "";
    searchInput.value = "";
    renderSearchResults();
    searchInput.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (qrDialog?.open) return;

    const active = document.activeElement;
    const isTyping =
      active &&
      (active.tagName === "INPUT" ||
        active.tagName === "TEXTAREA" ||
        active.tagName === "SELECT" ||
        active.isContentEditable);
    if (isTyping) return;

    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  });
}

// 綁定 QR Code 彈窗事件
qrCloseBtn?.addEventListener("click", () => qrDialog.close());
qrDialog?.addEventListener("click", (event) => {
  if (event.target === qrDialog) {
    qrDialog.close();
  }
});
qrCopyBtn?.addEventListener("click", async () => {
  const url = qrCopyBtn.dataset.url;
  const label = qrCopyBtn.dataset.label || "投稿頁";
  if (!url) return;
  const ok = await copyText(url);
  if (ok) {
    showCopyFeedback(qrCopyBtn, label);
  }
});

// 分頁隱藏時暫停輪詢，切回前景時立即重查
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    checkAllSites();
  }
});

// 初始化頁面
renderAll();
initSearchControls();
initBannerAnimation();
checkAllSites();
startStatusPolling();
