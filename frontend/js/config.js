/* ============================================================
   Skin Cancer Detector — site configuration
   ============================================================
   1. API_BASE — where the Java Spring Boot backend runs.
      Leave as null while only the preview frontend is running;
      set to e.g. "http://localhost:8000" when running the full stack.
   2. CLASS_LABELS — the nine skin-lesion classes IN THE EXACT
      OUTPUT ORDER of the trained model. Update these from the
      training notebook's class_indices mapping if they differ.
      They must match the labels returned by the Python AI service.
   ============================================================ */

window.DERMA_CONFIG = {
  API_BASE: null, // e.g. "http://localhost:8000" when running Java + Python locally

  SUPABASE_URL: "https://gaixrfxdfqhqgwkmoimw.supabase.co", // injected at build time from .env when available
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhaXhyZnhkZnFocWd3a21vaW13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzNjcyNjQsImV4cCI6MjExMzk0MzI2NH0.KhfIvqGzYwnG2tkhF8TOrGT6FSHjm2OeX1rk1Wi4TkY",

  CLASS_LABELS: [
    "Actinic Keratosis",
    "Basal Cell Carcinoma",
    "Dermatofibroma",
    "Melanoma",
    "Nevus",
    "Pigmented Benign Keratosis",
    "Seborrheic Keratosis",
    "Squamous Cell Carcinoma",
    "Vascular Lesion"
  ]
};
