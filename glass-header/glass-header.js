
import { createLiquidGlass } from "./build/liquid-glass.js";

function initGlassHeader() {
  const header = document.querySelector(".site-header.pill-nav");

  if (!header || header.dataset.liquidGlassInitialized) return;

  header.dataset.liquidGlassInitialized = "true";
  header.setAttribute("data-lg-dark", "");

  const glass = createLiquidGlass(header, {
    radius: 12,
    rim: 1.6,
    blur: 0.5,
    saturate: 1.25,
    reflect: true,
    reflectStrength: 5.5
  });

  window.__pillNavGlass = glass;

  console.log("[Nordify] Liquid Glass aplicado ao header completo.");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGlassHeader, {
    once: true
  });
} else {
  initGlassHeader();
}
