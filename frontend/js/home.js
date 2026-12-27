/* Home page specific logic */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const grid = document.getElementById("class-chip-grid");
    const labels =
      (window.DERMA_CONFIG && window.DERMA_CONFIG.CLASS_LABELS) || [];
    if (grid && labels.length) {
      grid.innerHTML = labels
        .map(
          (label) =>
            '<div class="class-chip"><span class="dot"></span>' +
            label +
            "</div>"
        )
        .join("");
    }

    // Inject inline SVG icons into placeholders
    const iconFn = window.dermaIcon;
    if (iconFn) {
      document.querySelectorAll("[data-icon]").forEach((el) => {
        el.innerHTML = iconFn(el.getAttribute("data-icon"));
        const svg = el.querySelector("svg");
        if (svg) {
          svg.style.width = el.classList.contains("brand-mark") ? "22px" : "1em";
          svg.style.height = el.classList.contains("brand-mark") ? "22px" : "1em";
          if (!el.classList.contains("brand-mark")) {
            svg.style.display = "inline-block";
            svg.style.verticalAlign = "middle";
          }
        }
      });
      document.querySelectorAll("[data-icon-html]").forEach((el) => {
        const name = el.getAttribute("data-icon-html") === "menu" ? "grid" : el.getAttribute("data-icon-html");
        el.innerHTML = iconFn(name);
      });
    }
  });
})();
