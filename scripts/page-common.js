import { STORAGE_KEYS } from "./data.js";

export function initCommonPage() {
  const saved = localStorage.getItem(STORAGE_KEYS.theme) || "light";
  document.documentElement.setAttribute("data-theme", saved);

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(STORAGE_KEYS.theme, next);
    });
  }

  const mobileBtn = document.getElementById("mobile-menu-btn");
  const nav = document.getElementById("main-nav");
  if (mobileBtn && nav) {
    mobileBtn.addEventListener("click", () => nav.classList.toggle("open"));
  }
}

initCommonPage();
