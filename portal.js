// 入口網站的畫面與操作。依 links.js 和 portal-core.js 的結果更新 index.html，並用 qrcode.js 畫出 QR Code。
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
  qrLogoLayout,
} from "./portal-core.js";
import QRCode from "./qrcode.js";

const CHECK_INTERVAL_MS = 60_000;
const CHECK_TIMEOUT_MS = 5_000;
const PIN_STORAGE_KEY = "doodle-portal:pinned:v1";
const QR_LOGO_STORAGE_KEY = "doodle-portal:qr-logo:v1";
const SNACK_MESSAGE = "今天也要乖喔！";

const orderedSites = sortByOrder(sites);

const overallStatusEl = document.getElementById("overall-status");
const discoveryBar = document.getElementById("discovery-bar");
const searchField = document.getElementById("search-field");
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
const qrLogoToggle = document.getElementById("qr-logo");
const qrUrlText = document.getElementById("qr-url-text");
const qrCopyBtn = document.getElementById("qr-copy-btn");
const qrOpenLink = document.getElementById("qr-open-link");
const qrCloseBtn = document.getElementById("qr-close-btn");

/** 記錄各網站目前的環境（"test" | "production"）與連線狀態 */
const siteEnvState = new Map(
  orderedSites.map((site) => [site.id, getInitialSiteEnv(site)])
);
// 只檢查有根網址的網站。像社群這一組只有個別連結，就不列入總狀態。
const siteStatusState = new Map(
  orderedSites
    .filter((site) => Boolean(site.base || site.baseProduction))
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

  // 備援方式要先選取文字。把文字框放進頁面再設成透明，仍能選取。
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

  // 連按時先取消上一次的計時，從最後一次複製開始算。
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

/** 讀取哪些 QR Code 要放 Logo（鍵值格式為 siteId/linkId，每個連結分開記） */
function loadQrLogoKeys() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(QR_LOGO_STORAGE_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

const qrLogoKeys = loadQrLogoKeys();
const qrLogoImage = new Image();
let currentQr = null;

/** 依目前的連結和開關重畫 QR Code；放 Logo 時改用最高容錯 H，中間被蓋住也掃得到 */
function drawQr() {
  if (!currentQr) return;
  const showLogo = qrLogoKeys.has(currentQr.key);
  const qr = new QRCode(-1, showLogo ? 2 : 0);
  qr.addData(currentQr.url);
  qr.make();

  const count = qr.getModuleCount();
  // 每格 16 像素，四邊各留 4 格空白。畫面上的大小由 portal.css 設定。
  const unit = 16;
  const margin = 4;
  const size = (count + margin * 2) * unit;

  qrCanvas.width = size;
  qrCanvas.height = size;

  const ctx = qrCanvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#1f1f1f";

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect((col + margin) * unit, (row + margin) * unit, unit, unit);
      }
    }
  }

  if (showLogo && qrLogoImage.complete && qrLogoImage.naturalWidth > 0) {
    const { width, height, padding } = qrLogoLayout(count, unit);
    const left = (size - width) / 2;
    const top = (size - height) / 2;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, padding);
    ctx.fill();
    ctx.drawImage(qrLogoImage, left + padding, top + padding, width - 2 * padding, height - 2 * padding);
  }
}

// Logo 比彈窗晚載入時補畫一次
qrLogoImage.addEventListener("load", drawQr);
qrLogoImage.src = "assets/logo-mark.svg";

/**
 * 開啟 QR Code 彈窗
 * @param {string} siteName
 * @param {string} linkName
 * @param {string} url
 * @param {string} key - siteId/linkId，用來記住這個 QR Code 要不要放 Logo
 */
function openQrModal(siteName, linkName, url, key) {
  currentQr = { url, key };
  qrLogoToggle.checked = qrLogoKeys.has(key);
  drawQr();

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
 * 建立單一對話框連結卡片（網站群組與搜尋結果共用）
 * @param {object} site
 * @param {object} link
 * @param {object} [options]
 * @param {boolean} [options.showSitePrefix] - 是否在連結名稱上方顯示網站名稱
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
    labelSpan.append(sitePrefix, link.name);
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
    pinBtn.dataset.pinKey = pinKey;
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
      openQrModal(formatSiteDisplayName(site, env), link.name, currentUrl, pinKey);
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
  const region = searchResultsEl.hidden ? sitesContainer : searchResultsEl;
  renderAll();
  // 清單重繪後，鍵盤使用者可以從同一顆星號繼續操作。
  region.querySelector(`[data-pin-key="${CSS.escape(pinKey)}"]`)?.focus();
}

/**
 * 渲染常用釘選列（每筆皆顯示「網站名稱・連結名稱」，含測試／正式環境標示）
 */
function renderPinnedBar() {
  if (!discoveryBar || !pinnedListEl) return;

  discoveryBar.hidden = !discoveryEnabled;
  if (searchField) searchField.hidden = !discoveryEnabled;
  if (!discoveryEnabled) return;

  pinnedListEl.innerHTML = "";

  // 常用只記住鍵值。切換環境後，要用目前的環境重新取得網址和名稱。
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
    if (discoveryBar) discoveryBar.hidden = !discoveryEnabled;
    return;
  }

  const allEntries = flattenLinks(orderedSites, siteEnvState);
  lastSearchMatches = filterLinks(allEntries, trimmed);

  // 搜尋時只留結果，常用和網站群組先收起來
  sitesContainer.hidden = true;
  if (discoveryBar) discoveryBar.hidden = true;
  searchResultsEl.hidden = false;
  searchResultsEl.innerHTML = "";

  const head = document.createElement("div");
  head.className = "group-head";

  const title = document.createElement("h2");
  title.className = "group-title";
  title.textContent = `找到 ${lastSearchMatches.length} 個`;

  const hint = document.createElement("p");
  hint.className = "group-note";
  hint.textContent = "按 Enter 開第一個，按 Esc 清空";

  head.append(title, hint);
  searchResultsEl.append(head);

  if (lastSearchMatches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "search-empty-notice";
    empty.textContent = `沒有符合「${trimmed}」的連結。換個關鍵字，或按 Esc 看全部。`;
    searchResultsEl.append(empty);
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
    searchResultsEl.append(list);
  }
}

/** 建立測試站／正式站切換（只有填了 baseProduction 才會用到） */
function createEnvSwitch(site, currentEnv) {
  const envSwitch = document.createElement("div");
  envSwitch.className = "env-switch";
  envSwitch.setAttribute("role", "group");
  envSwitch.setAttribute("aria-label", `${site.name}環境切換`);

  for (const [env, label] of [["test", "測試"], ["production", "正式"]]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "env-btn";
    btn.textContent = label;
    btn.setAttribute("aria-pressed", String(currentEnv === env));
    btn.addEventListener("click", () => switchSiteEnv(site.id, env));
    envSwitch.append(btn);
  }
  return envSwitch;
}

/**
 * 依 links.js 渲染網站群組：左邊是網站名稱與狀態，右邊是對話框連結
 */
function renderSites() {
  sitesContainer.innerHTML = "";

  for (const site of orderedSites) {
    const currentEnv = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);

    const group = document.createElement("section");
    group.className = "link-group";
    group.dataset.siteId = site.id;

    const head = document.createElement("div");
    head.className = "group-head";

    const title = document.createElement("h2");
    title.className = "group-title";
    title.id = `site-${site.id}`;
    title.textContent = site.name;
    group.setAttribute("aria-labelledby", title.id);
    head.append(title);

    if (site.baseProduction) {
      head.append(createEnvSwitch(site, currentEnv));
    } else if (site.badge) {
      const badge = document.createElement("span");
      badge.className = "site-badge";
      badge.textContent = site.badge;
      head.append(badge);
    }

    if (getSiteBase(site, currentEnv)) {
      const status = document.createElement("span");
      status.className = "site-status";
      status.dataset.siteStatus = site.id;
      status.dataset.state = siteStatusState.get(site.id) ?? "checking";

      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.className = "site-status-label";
      label.textContent = statusTextForState(status.dataset.state);

      status.append(dot, label);
      head.append(status);
    }

    if (site.note) {
      const note = document.createElement("p");
      note.className = "group-note";
      note.textContent = site.note;
      head.append(note);
    }

    const grid = document.createElement("div");
    grid.className = "links-grid";
    for (const link of sortByOrder(site.links ?? [])) {
      grid.append(createBubbleCard(site, link));
    }

    group.append(head, grid);
    sitesContainer.append(group);
  }
}

// 搜尋結果要在常用列之後更新，才能在搜尋時把常用列收起來。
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

// 只更新各站和整體的連線狀態，保留正在操作的連結和按鈕。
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
    text = "全部連得到";
  } else if (values.some((v) => v === "offline")) {
    overall = "offline";
    text = "有網站連不上";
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
    // 對別的網站用 no-cors 時讀不到回應的狀態碼。即使是 404，也可能顯示「連得到」。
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

// 同時檢查各站的根網址，哪一站先有結果就先更新那一站。
async function checkAllSites() {
  if (document.hidden) return;

  await Promise.all(
    orderedSites.map(async (site) => {
      const env = siteEnvState.get(site.id) ?? getInitialSiteEnv(site);
      const base = getSiteBase(site, env);
      if (!base) return;
      const state = await probeUrl(`${base}/`);
      // 等待期間切換了測試／正式，這是切換前的結果，不能蓋掉現在的。
      if (siteEnvState.get(site.id) !== env) return;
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

    // 輸入文字時也可能要打 /，這時不要把焦點移到搜尋列。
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
qrLogoToggle?.addEventListener("change", () => {
  if (!currentQr) return;
  if (qrLogoToggle.checked) qrLogoKeys.add(currentQr.key);
  else qrLogoKeys.delete(currentQr.key);
  try {
    window.localStorage.setItem(QR_LOGO_STORAGE_KEY, JSON.stringify([...qrLogoKeys]));
  } catch {
    // 無痕或儲存受限時只在這次有效
  }
  drawQr();
});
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

/** 綁定頁尾乖乖彩蛋：點擊切換提示，再點一次、失焦、點外部或按 Esc 收起。 */
function initGuardianSnack() {
  const snackBtn = document.getElementById("snack-btn");
  const snackSay = document.getElementById("snack-say");
  if (!snackBtn || !snackSay) return;

  let isOpen = false;

  function setOpen(next) {
    if (isOpen === next) return;
    isOpen = next;
    snackBtn.setAttribute("aria-expanded", String(next));
    snackSay.textContent = next ? SNACK_MESSAGE : "";
  }

  snackBtn.addEventListener("click", () => {
    setOpen(!isOpen);
  });

  snackBtn.addEventListener("blur", () => {
    setOpen(false);
  });

  // Safari 點按鈕不會把焦點移到按鈕上，需要靠外部點擊、焦點移出和 Esc 收起。
  document.addEventListener("pointerdown", (event) => {
    if (isOpen && !snackBtn.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("focusin", (event) => {
    if (isOpen && !snackBtn.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
    }
  });
}

// 初始化頁面
renderAll();
initSearchControls();
initGuardianSnack();
checkAllSites();
startStatusPolling();
