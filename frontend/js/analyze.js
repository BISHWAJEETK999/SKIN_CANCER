/* Analyze page: upload, validate, predict, render dashboard */
import { probeBackend, apiPredict, savePrediction } from "./app.js";

(function () {
  const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
  const ALLOWED = ["image/jpeg", "image/jpg", "image/png"];
  const chartNamespace = { bar: null, doughnut: null };

  let selectedFile = null;
  let lastResult = null;
  let backendOnline = false;
  let patientDetails = null;

  const els = {};

  document.addEventListener("DOMContentLoaded", async () => {
    cacheEls();
    injectIcons();
    initPatientForm();
    initDropzone();
    initButtons();

    backendOnline = await probeBackend();
    renderServiceBanner();
  });

  function cacheEls() {
    ["dropzone", "file-input", "preview-area", "preview-img", "file-meta",
     "replace-btn", "remove-btn", "analyze-btn", "alert-error", "alert-error-text",
     "alert-warn", "alert-warn-text", "analyzing-panel", "results-panel",
     "service-banner", "predicted-class", "confidence-value", "status-pill",
     "ranking-list", "again-btn", "clear-btn", "save-btn", "result-img",
     "step-1", "step-2", "step-3", "patient-section", "upload-section",
     "result-patient"
    ].forEach(id => { els[id] = document.getElementById(id); });
  }

  /* ---------- Patient details (step 1) ---------- */
  function initPatientForm() {
    ["patient-name", "patient-age", "patient-gender"].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener("input", () => input.classList.remove("invalid"));
      input.addEventListener("change", () => input.classList.remove("invalid"));
    });
    const proceed = document.createElement("button");
    proceed.className = "btn btn-primary btn-lg";
    proceed.style.marginTop = "20px";
    proceed.textContent = "Continue to Upload";
    proceed.addEventListener("click", validatePatientDetails);
    els["patient-section"].appendChild(proceed);
  }

  function validatePatientDetails() {
    hideAlerts();
    const name = document.getElementById("patient-name");
    const age = document.getElementById("patient-age");
    const gender = document.getElementById("patient-gender");
    let ok = true;

    if (!name.value.trim()) { name.classList.add("invalid"); ok = false; }
    const ageVal = parseInt(age.value, 10);
    if (!ageVal || ageVal < 1 || ageVal > 120) { age.classList.add("invalid"); ok = false; }
    if (!gender.value) { gender.classList.add("invalid"); ok = false; }

    if (!ok) {
      showAlert("error", "Please complete all required patient details before uploading an image.");
      return;
    }

    patientDetails = {
      patient_name: name.value.trim(),
      patient_age: ageVal,
      patient_gender: gender.value,
      patient_notes: document.getElementById("patient-notes").value.trim() || null
    };

    els["upload-section"].style.display = "";
    els["upload-section"].scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function injectIcons() {
    const iconFn = window.dermaIcon;
    if (!iconFn) return;
    document.querySelectorAll("[data-icon]").forEach(el => {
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
    document.querySelectorAll("[data-icon-html]").forEach(el => {
      const name = el.getAttribute("data-icon-html") === "menu" ? "grid" : el.getAttribute("data-icon-html");
      el.innerHTML = iconFn(name);
    });
  }

  /* ---------- Service status banner ---------- */
  function renderServiceBanner() {
    if (!els["service-banner"]) return;
    const iconFn = window.dermaIcon;
    if (backendOnline) {
      els["service-banner"].innerHTML =
        '<span>' + iconFn("checkCircle") + "</span>" +
        "<span><strong>AI service online.</strong> Your image will be analyzed by the real trained model end-to-end: browser &rarr; Java Spring Boot &rarr; Python TensorFlow inference.</span>";
    } else {
      els["service-banner"].innerHTML =
        '<span>' + iconFn("info") + "</span>" +
        "<span><strong>AI service offline in this preview.</strong> This hosted preview serves only the website. The trained-model pipeline — Python FastAPI inference service, Java Spring Boot backend and MySQL — runs on your machine: start both services (see README), then this page will connect automatically. Full setup instructions are in the project README.</span>";
    }
  }

  /* ---------- Dropzone ---------- */
  function initDropzone() {
    const dz = els.dropzone;
    dz.addEventListener("click", () => els["file-input"].click());
    dz.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); els["file-input"].click(); }
    });
    els["file-input"].addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
    });
    ["dragenter", "dragover"].forEach(ev =>
      dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("dragover"); })
    );
    ["dragleave", "drop"].forEach(ev =>
      dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("dragover"); })
    );
    dz.addEventListener("drop", (e) => {
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
  }

  function initButtons() {
    els["replace-btn"].addEventListener("click", () => els["file-input"].click());
    els["remove-btn"].addEventListener("click", clearSelection);
    els["again-btn"].addEventListener("click", () => {
      hideResults();
      clearSelection();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    els["clear-btn"].addEventListener("click", () => {
      hideResults();
      clearSelection();
    });
    els["save-btn"].addEventListener("click", saveToHistory);
    window.addEventListener("paste", (e) => {
      const item = e.clipboardData && e.clipboardData.files && e.clipboardData.files[0];
      if (item) handleFile(item);
    });
  }

  /* ---------- File handling + validation ---------- */
  function handleFile(file) {
    hideAlerts();
    hideResults();

    const isTypeOk = ALLOWED.includes(file.type) ||
      /\.(jpe?g|png)$/i.test(file.name);
    if (!isTypeOk) {
      showAlert("error", "Unsupported file type. Please choose a JPG, JPEG, or PNG image.");
      return;
    }
    if (file.size > MAX_SIZE) {
      showAlert("error", "File is too large. Maximum size is 10 MB — please choose a smaller image.");
      return;
    }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      els["preview-img"].src = e.target.result;
      els["result-img"].src = e.target.result;
      els["file-meta"].textContent =
        file.name + " · " + formatSize(file.size);
      els["preview-area"].classList.add("active");
      els.dropzone.style.display = "none";
    };
    reader.onerror = () => showAlert("error", "The image could not be read. Please try another file.");
    reader.readAsDataURL(file);
  }

  function clearSelection() {
    selectedFile = null;
    els["file-input"].value = "";
    els["preview-area"].classList.remove("active");
    els.dropzone.style.display = "";
    hideAlerts();
  }

  function getPatientDetails() {
    if (patientDetails) return patientDetails;
    const name = document.getElementById("patient-name").value.trim();
    if (!name) return null;
    return {
      patient_name: name,
      patient_age: parseInt(document.getElementById("patient-age").value, 10) || null,
      patient_gender: document.getElementById("patient-gender").value || null,
      patient_notes: document.getElementById("patient-notes").value.trim() || null
    };
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function showAlert(kind, msg) {
    const map = { error: ["alert-error", "alert-error-text"], warn: ["alert-warn", "alert-warn-text"] };
    const [box, text] = map[kind];
    els[text].textContent = msg;
    els[box].classList.add("show");
  }
  function hideAlerts() {
    els["alert-error"].classList.remove("show");
    els["alert-warn"].classList.remove("show");
  }

  /* ---------- Analyze flow ---------- */
  async function analyze() {
    if (!selectedFile) return;

    if (!backendOnline) {
      backendOnline = await probeBackend();
      renderServiceBanner();
      if (!backendOnline) {
        showAlert("error",
          "The AI analysis service is not running, so no prediction can be made. " +
          "This hosted preview only serves the website — start the Python AI service and the Java backend on your machine (see README) and reload this page. " +
          "No simulated results are shown by design."
        );
        return;
      }
    }

    els["preview-area"].classList.remove("active");
    els["analyzing-panel"].classList.add("active");
    hideAlerts();
    setLoaderStep(1);

    try {
      const t1 = setTimeout(() => setLoaderStep(2), 900);
      const result = await apiPredict(selectedFile);
      clearTimeout(t1);
      setLoaderStep(3);
      await new Promise(r => setTimeout(r, 350));
      lastResult = result;
      renderResults(result);
    } catch (err) {
      els["analyzing-panel"].classList.remove("active");
      els["preview-area"].classList.add("active");
      const msg = err && err.message
        ? err.message
        : "The image could not be analyzed. Please verify it is a valid image and try again.";
      showAlert("error", msg);
    }
  }

  function setLoaderStep(n) {
    for (let i = 1; i <= 3; i++) {
      const el = els["step-" + i];
      if (el) el.classList.toggle("done", i <= n);
    }
  }

  /* ---------- Results rendering ---------- */
  function renderResults(result) {
    els["analyzing-panel"].classList.remove("active");
    els["results-panel"].classList.add("active");

    const probs = result.all_class_probabilities;
    const entries = Object.entries(probs)
      .map(([label, score]) => ({ label, score: Number(score) || 0 }))
      .sort((a, b) => b.score - a.score);

    const top = entries[0] || { label: result.predicted_class, score: result.confidence_score };
    const isProbability = top.score <= 1;
    const pct = (v) => (isProbability ? (v * 100) : v).toFixed(2) + (isProbability ? "%" : "");

    els["predicted-class"].textContent = result.predicted_class;
    els["confidence-value"].textContent = pct(result.confidence_score);

    const pd = getPatientDetails();
    if (pd && els["result-patient"]) {
      els["result-patient"].innerHTML =
        '<span><strong>Patient:</strong> ' + escapeHtml(pd.patient_name) + '</span>' +
        '<span><strong>Age:</strong> ' + escapeHtml(String(pd.patient_age)) + '</span>' +
        '<span><strong>Gender:</strong> ' + escapeHtml(pd.patient_gender) + '</span>' +
        (pd.patient_notes ? '<span><strong>Notes:</strong> ' + escapeHtml(pd.patient_notes) + '</span>' : '');
    }

    els["ranking-list"].innerHTML = entries.map((e, i) => {
      const width = Math.max(1.5, isProbability ? e.score * 100 : e.score);
      return '<div class="rank-row' + (i === 0 ? " top" : "") + '">' +
        '<span class="rank-num">#' + (i + 1) + "</span>" +
        "<div>" +
          '<div class="rank-name">' + escapeHtml(e.label) + "</div>" +
          '<div class="rank-bar"><i data-w="' + width + '"></i></div>' +
        "</div>" +
        '<div class="rank-score">' + pct(e.score) + "<small>" + (i === 0 ? "highest score" : "rank " + (i + 1)) + "</small></div>" +
      "</div>";
    }).join("");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        els["ranking-list"].querySelectorAll(".rank-bar i").forEach(bar => {
          bar.style.width = bar.getAttribute("data-w") + "%";
        });
      });
    });

    renderCharts(entries, isProbability);
    els["results-panel"].scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderCharts(entries, isProbability) {
    if (typeof Chart === "undefined") return;
    const labels = entries.map(e => e.label);
    const values = entries.map(e => isProbability ? +(e.score * 100).toFixed(2) : +e.score.toFixed(2));
    const unit = isProbability ? "%" : "";

    const palette = entries.map((_, i) =>
      i === 0 ? "rgba(8, 145, 178, 0.95)" : "rgba(29, 82, 150, " + (0.85 - i * 0.07) + ")"
    );
    const topIndex = 0;

    if (chartNamespace.bar) chartNamespace.bar.destroy();
    if (chartNamespace.doughnut) chartNamespace.doughnut.destroy();

    Chart.defaults.font.family = "Inter, system-ui, sans-serif";
    Chart.defaults.color = "#5A6B7E";

    chartNamespace.bar = new Chart(document.getElementById("bar-chart"), {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Model score" + (isProbability ? " (%)" : ""),
          data: values,
          backgroundColor: values.map((_, i) => i === topIndex ? "rgba(8, 145, 178, 0.95)" : "rgba(29, 82, 150, 0.55)"),
          borderRadius: 8,
          maxBarThickness: 26
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => c.parsed.x + unit } }
        },
        scales: {
          x: { grid: { color: "#E2ECF5" }, ticks: { callback: (v) => v + unit } },
          y: { grid: { display: false }, ticks: { font: { size: 11 } } }
        }
      }
    });

    chartNamespace.doughnut = new Chart(document.getElementById("doughnut-chart"), {
      type: "doughnut",
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: palette,
          borderWidth: 2,
          borderColor: "#FFFFFF",
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "58%",
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, boxHeight: 10, padding: 10, font: { size: 10.5 } } },
          tooltip: { callbacks: { label: (c) => c.label + ": " + c.parsed + unit } }
        }
      }
    });
  }

  function hideResults() {
    els["results-panel"].classList.remove("active");
  }

  /* ---------- Save to history (opt-in) ---------- */
  async function saveToHistory() {
    if (!lastResult) return;
    const btn = els["save-btn"];
    btn.disabled = true;
    const original = btn.innerHTML;
    btn.textContent = "Saving…";
    const res = await savePrediction({ ...lastResult, patient: getPatientDetails() });
    btn.disabled = false;
    btn.innerHTML = original;
    injectIcons();
    if (res.saved) {
      btn.textContent = "Saved";
      showAlert("warn", "Saved to prediction history. You can review it on the History page. Remember: scores are research outputs, not medical records.");
    } else {
      btn.disabled = false;
      showAlert("error", "Could not save to history: " + (res.reason || "storage unavailable."));
    }
  }

  function escapeHtml(s) {
    if (s === null || s === undefined) return '';

    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  document.addEventListener("DOMContentLoaded", () => {
    const analyzeBtn = document.getElementById("analyze-btn");
    if (analyzeBtn) analyzeBtn.addEventListener("click", analyze);
  });
})();
