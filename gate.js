/**
 * 密碼畫面：輸入正確密碼才顯示入口網站，同一台裝置記住 30 天。
 * 畫面沿用塗鴉牆與儀表板的登入頁（在 index.html 的 #gate）。
 * 換密碼：node tools/set-password.mjs
 */
import { gate as config } from "./gate-config.js";
import { checkPassword, isRemembered, remember, forget } from "./gate-core.js";
import { sites, getSiteBase, buildLinkUrl } from "./links.js";

const root = document.documentElement;
const gateEl = document.getElementById("gate");

function unlock() {
  root.classList.remove("gate-locked");
  gateEl?.remove();
  document.getElementById("brand-defs-gate")?.remove();
  addLockButton();
}

/** 頁尾加一個「鎖定這台裝置」按鈕，借別人用電腦後可以馬上鎖回去。 */
function addLockButton() {
  const footer = document.querySelector(".portal-footer .footer-inner") || document.querySelector(".portal-footer");
  if (!footer || document.getElementById("gate-lock")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "gate-lock";
  btn.className = "gate-lock-btn";
  btn.textContent = "鎖定這台裝置";
  btn.addEventListener("click", () => {
    forget();
    location.reload();
  });
  footer.append(btn);
}

/** 免密碼的連結（例如公播大螢幕）：網址一樣從 links.js 讀，不寫死在 HTML。 */
function fillPublicLinks() {
  for (const a of document.querySelectorAll("#gate [data-link]")) {
    const [siteId, linkId] = a.dataset.link.split("/");
    const site = sites.find((s) => s.id === siteId);
    const link = site?.links.find((l) => l.id === linkId);
    if (!site || !link) {
      a.closest(".secondary")?.previousElementSibling?.remove();
      a.remove();
      continue;
    }
    a.href = link.url || buildLinkUrl(getSiteBase(site, site.defaultEnv || "test"), link.path);
  }
}

function showGate() {
  fillPublicLinks();
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-password");
  const toggle = document.getElementById("gate-toggle");
  const error = document.getElementById("gate-error");
  const submit = document.getElementById("gate-submit");
  const label = submit.textContent;
  input.focus();

  toggle.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(show));
    toggle.setAttribute("aria-label", show ? "隱藏密碼" : "顯示密碼");
    input.focus();
  });

  input.addEventListener("input", () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!input.value) {
      error.textContent = "請先輸入密碼。";
      input.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = "確認中…";
    if (await checkPassword(input.value, config)) {
      remember(config);
      unlock();
      return;
    }
    submit.disabled = false;
    submit.textContent = label;
    error.textContent = "密碼不對，請再試一次。";
    input.setAttribute("aria-invalid", "true");
    input.select();
  });
}

if (isRemembered(config)) unlock();
else showGate();
