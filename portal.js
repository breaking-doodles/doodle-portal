import { sites, getSiteBase, buildLinkUrl } from "./links.js";
import QRCode from "./qrcode.js";

const CHECK_INTERVAL_MS = 60_000;
const CHECK_TIMEOUT_MS = 5_000;

const sitesContainer = document.getElementById("sites-container");
const overallStatusEl = document.getElementById("overall-status");
const heroStage = document.getElementById("hero-stage");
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
const siteEnvState = new Map(sites.map((site) => [site.id, "test"]));
const siteStatusState = new Map(sites.map((site) => [site.id, "checking"]));

let checkTimerId = null;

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
  if (srAnnouncer) {
    srAnnouncer.textContent = `已複製「${label}」網址`;
  }

  window.clearTimeout(Number(btn.dataset.copyTimer || 0));
  const timer = window.setTimeout(() => {
    btn.classList.remove("is-copied");
    textEl.textContent = originalText;
  }, 1600);
  btn.dataset.copyTimer = String(timer);
}

/**
 * 建立內嵌 SVG 圖示
 * @param {"lock"|"copy"|"qr"} kind
 * @returns {SVGSVGElement}
 */
function createIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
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
  qrCopyBtn.dataset.label = `${siteName} ${linkName}`;

  if (typeof qrDialog.showModal === "function") {
    qrDialog.showModal();
  } else {
    qrDialog.setAttribute("open", "");
  }
}

/**
 * 取得網站標題顯示文字（未填正式站時標示測試站）
 * @param {object} site
 * @param {"test"|"production"} env
 * @returns {string}
 */
function formatSiteTitle(site, env) {
  if (site.baseProduction) {
    return env === "production" ? `${site.name}（正式站）` : `${site.name}（測試站）`;
  }
  if (site.id === "stats") {
    return `${site.name}（測試站）`;
  }
  return site.name;
}

/**
 * 依 links.js 渲染整個指標牌清單
 */
function renderSites() {
  sitesContainer.innerHTML = "";

  for (const site of sites) {
    const currentEnv = siteEnvState.get(site.id) ?? "test";
    const base = getSiteBase(site, currentEnv);

    const section = document.createElement("section");
    section.className = "site-section";
    section.dataset.siteId = site.id;

    // 標題列：名稱 + 虛線 + 正式/測試切換（若有正式站）+ 連線小燈
    const headerRow = document.createElement("div");
    headerRow.className = "site-header-row";

    const title = document.createElement("h2");
    title.className = "site-title";
    title.textContent = formatSiteTitle(site, currentEnv);

    const rule = document.createElement("span");
    rule.className = "site-rule";
    rule.setAttribute("aria-hidden", "true");

    headerRow.append(title, rule);

    // 僅在 baseProduction 有值時顯示測試站／正式站切換
    if (site.baseProduction) {
      const envSwitch = document.createElement("div");
      envSwitch.className = "env-switch";
      envSwitch.setAttribute("role", "group");
      envSwitch.setAttribute("aria-label", `${site.name}環境切換`);

      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "env-btn";
      testBtn.textContent = "測試站";
      testBtn.setAttribute("aria-pressed", String(currentEnv === "test"));
      testBtn.addEventListener("click", () => switchSiteEnv(site.id, "test"));

      const prodBtn = document.createElement("button");
      prodBtn.type = "button";
      prodBtn.className = "env-btn";
      prodBtn.textContent = "正式站";
      prodBtn.setAttribute("aria-pressed", String(currentEnv === "production"));
      prodBtn.addEventListener("click", () => switchSiteEnv(site.id, "production"));

      envSwitch.append(testBtn, prodBtn);
      headerRow.append(envSwitch);
    }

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

    section.append(headerRow);

    if (site.note) {
      const note = document.createElement("p");
      note.className = "site-note";
      note.textContent = site.note;
      section.append(note);
    }

    // 對話框按鈕清單
    const grid = document.createElement("div");
    grid.className = "links-grid";
    if (site.links.length >= 4) {
      grid.classList.add("is-two-col");
    }

    for (const link of site.links) {
      const fullUrl = buildLinkUrl(base, link.path);

      const card = document.createElement("div");
      card.className = "bubble-card";

      const anchor = document.createElement("a");
      anchor.className = "bubble-link";
      anchor.href = fullUrl;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.dataset.linkPath = link.path;

      const labelSpan = document.createElement("span");
      labelSpan.className = "bubble-link-label";
      labelSpan.textContent = link.name;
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

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "action-btn";
      copyBtn.setAttribute("aria-label", `複製 ${site.name} ${link.name} 網址`);
      copyBtn.title = "複製網址";

      const copyTextSpan = document.createElement("span");
      copyTextSpan.className = "action-btn-text";
      copyTextSpan.textContent = "複製";

      copyBtn.append(createIcon("copy"), copyTextSpan);
      copyBtn.addEventListener("click", async () => {
        const currentUrl = buildLinkUrl(
          getSiteBase(site, siteEnvState.get(site.id) ?? "test"),
          link.path
        );
        const ok = await copyText(currentUrl);
        if (ok) {
          showCopyFeedback(copyBtn, `${site.name} ${link.name}`);
        }
      });

      actions.append(copyBtn);

      if (link.qr) {
        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "action-btn";
        qrBtn.setAttribute("aria-label", `顯示 ${site.name} ${link.name} QR Code`);
        qrBtn.title = "顯示 QR Code";

        const qrTextSpan = document.createElement("span");
        qrTextSpan.className = "action-btn-text";
        qrTextSpan.textContent = "QR";

        qrBtn.append(createIcon("qr"), qrTextSpan);
        qrBtn.addEventListener("click", () => {
          const currentUrl = buildLinkUrl(
            getSiteBase(site, siteEnvState.get(site.id) ?? "test"),
            link.path
          );
          openQrModal(formatSiteTitle(site, siteEnvState.get(site.id) ?? "test"), link.name, currentUrl);
        });

        actions.append(qrBtn);
      }

      card.append(anchor, actions);
      grid.append(card);
    }

    section.append(grid);
    sitesContainer.append(section);
  }
}

/**
 * 切換網站環境（測試站 / 正式站）並更新畫面與連線檢查
 * @param {string} siteId
 * @param {"test"|"production"} nextEnv
 */
function switchSiteEnv(siteId, nextEnv) {
  if (siteEnvState.get(siteId) === nextEnv) return;
  siteEnvState.set(siteId, nextEnv);
  siteStatusState.set(siteId, "checking");
  renderSites();
  checkAllSites();
}

function statusTextForState(state) {
  if (state === "online") return "連得到";
  if (state === "offline") return "連不上";
  return "檢查中…";
}

function updateStatusDom() {
  for (const site of sites) {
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

  if (values.every((v) => v === "online")) {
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
    sites.map(async (site) => {
      const env = siteEnvState.get(site.id) ?? "test";
      const base = getSiteBase(site, env);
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
 * 內嵌載入 assets/hero.svg，並對 .arrow 群組做一次飛入動畫
 */
async function initHeroAnimation() {
  if (!heroStage) return;

  try {
    const res = await fetch("assets/hero.svg", { cache: "no-store" });
    if (!res.ok) return;

    const svgText = await res.text();
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return;

    svg.setAttribute("aria-hidden", "true");
    heroStage.innerHTML = "";
    heroStage.append(document.importNode(svg, true));

    const mountedSvg = heroStage.querySelector("svg");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (mountedSvg && !reduceMotion) {
      requestAnimationFrame(() => {
        mountedSvg.classList.add("is-animating");
      });
    }
  } catch {
    // 美術檔尚未合併或於 file:// 開啟時維持 fallback 顯示
  }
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
renderSites();
updateStatusDom();
initHeroAnimation();
checkAllSites();
startStatusPolling();
