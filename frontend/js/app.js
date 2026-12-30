/* ============================================================
   Skin Cancer Detector — shared app logic
   API_BASE is resolved in this order:
     1. window.DERMA_CONFIG.API_BASE  (frontend/config.js — set your
        Java Spring Boot URL here when running the full stack locally)
     2. http://localhost:8000         (default Java backend port)
     3. "" (same origin)
   If no backend is reachable, the app runs in Frontend Demo Mode:
   every AI feature shows a clear "service offline" state and history
   falls back to the Supabase cloud database (which works in preview).
   ============================================================ */

/* ---------- Candidate backend URLs ---------- */
const CONFIG = window.DERMA_CONFIG || {};
const CANDIDATE_BASES = [
  CONFIG.API_BASE,
  "http://localhost:8000",
  "" // same origin
].filter((v, i, a) => typeof v === "string" && a.indexOf(v) === i);

let resolvedBase = null;
let backendProbed = false;

/* ---------- Supabase (history fallback + persistence) ---------- */
let supabaseClient = null;
function getSupabase() {
  if (supabaseClient) return supabaseClient;
  const url = CONFIG.SUPABASE_URL || import.meta?.env?.VITE_SUPABASE_URL;
  const key = CONFIG.SUPABASE_ANON_KEY || import.meta?.env?.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || !window.supabase) return null;
  supabaseClient = window.supabase.createClient(url, key);
  return supabaseClient;
}

/* ---------- Icons (Lucide SVG paths) ---------- */
const ICONS = {
  scan: '<line x1="3" y1="7" x2="7" y2="7"/><line x1="17" y1="7" x2="21" y2="7"/><circle cx="12" cy="12" r="3"/><line x1="3" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="21" y2="17"/>',
  sparkles: '<path d="M12 3l1.9 5.8L19.7 10l-5.8 1.9L12 17.7l-1.9-5.8L4.3 10l5.8-1.9z"/><path d="M19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  flask: '<path d="M10 2v7L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V2"/><line x1="8.5" y1="2" x2="15.5" y2="2"/><line x1="7" y1="16" x2="17" y2="16"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  chevron: '<polyline points="6 9 12 15 18 9"/>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  server: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 12 12 12 13 2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  history: '<path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><polyline points="12 7 12 12 15 15"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  stethoscope: '<path d="M4.8 2.3A6.3 6.3 0 0 0 4 6c0 4 3 7 7 7"/><path d="M4.8 2.3A6.3 6.3 0 0 1 4 6c0 4 3 7 7 7"/><path d="M11 13v2a5 5 0 0 0 10 0v-1"/><circle cx="21" cy="6" r="2"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'
};

function icon(name, cls) {
  return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}
window.dermaIcon = icon;

/* ---------- Nav ---------- */
function initNav() {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => links.classList.toggle("open"));
    links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
  }
  window.addEventListener("scroll", () => {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 12);
  });
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(a => {
    if (a.getAttribute("href") === here) a.classList.add("active");
  });
}

/* ---------- Reveal on scroll ---------- */
function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach(e => e.classList.add("visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  els.forEach(e => io.observe(e));
}

/* ---------- FAQ accordions ---------- */
function initFaq() {
  document.querySelectorAll(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const open = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach(i => i.classList.remove("open"));
      if (!open) item.classList.add("open");
    });
  });
}

/* ---------- Footer year ---------- */
function initFooterYear() {
  const el = document.getElementById("footer-year");
  if (el) el.textContent = new Date().getFullYear();
}

/* ============================================================
   Backend probe + API layer
   ============================================================ */
async function probeBackend() {
  if (resolvedBase !== null) return true;
  for (const base of CANDIDATE_BASES) {
    try {
      const res = await fetch(base + "/api/health", {
        signal: AbortSignal.timeout(2500)
      });
      if (res.ok) {
        resolvedBase = base;
        return true;
      }
    } catch (e) { /* try next */ }
  }
  backendProbed = true;
  return false;
}

async function apiPredict(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(resolvedBase + "/api/predict", { method: "POST", body: form });
  if (!res.ok) {
    let msg = "Prediction service returned an error (" + res.status + ").";
    try {
      const body = await res.json();
      if (body && body.message) msg = body.message;
      else if (body && body.detail) {
        msg = typeof body.detail === "string" ? body.detail : "Python AI service returned a validation error.";
      }
    } catch (e) { /* ignore */ }
    throw new Error(msg);
  }
  const data = await res.json();
  if (!data || data.prediction_status !== "success" || !data.all_class_probabilities) {
    throw new Error((data && data.message) || "The AI service could not analyze this image.");
  }
  return data;
}

/* ============================================================
   Prediction history — Supabase cloud database
   The optional Java backend also exposes /api/history backed by
   MySQL; the browser uses Supabase directly so history works
   in this preview even before the Java + MySQL stack is running.
   ============================================================ */
async function savePrediction(result) {
  const sb = getSupabase();
  if (!sb) return { saved: false, reason: "Cloud history is not configured." };
  const { error } = await sb.from("prediction_history").insert({
    predicted_class: result.predicted_class,
    confidence_score: result.confidence_score,
    model_scores: result.all_class_probabilities,
    model_status: result.prediction_status,
    patient_name: result.patient?.patient_name || null,
    patient_age: result.patient?.patient_age || null,
    patient_gender: result.patient?.patient_gender || null,
    patient_notes: result.patient?.patient_notes || null
  });
  if (error) return { saved: false, reason: error.message };
  return { saved: true };
}

async function getHistory() {
  const sb = getSupabase();
  if (!sb) return { data: [], source: "unconfigured" };
  const { data, error } = await sb
    .from("prediction_history")
    .select("id, predicted_class, confidence_score, model_scores, created_at, patient_name, patient_age, patient_gender")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return { data: [], source: "error", error: error.message };
  return { data: data || [], source: "cloud" };
}

async function deletePrediction(id) {
  const sb = getSupabase();
  if (!sb) return { ok: false };
  const { error } = await sb.from("prediction_history").delete().eq("id", id);
  return { ok: !error };
}

/* ---------- Shared boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initReveal();
  initFaq();
  initFooterYear();
  // Warm the backend probe early so the analyze page knows its state
  probeBackend();
});

export { probeBackend, apiPredict, savePrediction, getHistory, deletePrediction };
