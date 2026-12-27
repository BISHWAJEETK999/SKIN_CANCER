# Project memory

## Product intent & audience

- Skin-lesion classification web app: users upload a skin image, an AI model (nine-class ISIC labels) returns prediction scores.
- Audience: general users/researchers; medical context implies a clear, prominent medical disclaimer and no fake results.
- Project formally branded **"Skin Cancer Detector"** across all surfaces.
- Analysis is now a two-step flow: patient details (name, age, gender required; optional notes) must be completed before the image upload unlocks; details accompany results and saved history records.

## Brand personality & voice

- Honest and transparent: the system avoids fabricating predictions; if the AI service is offline it says so plainly.
- Research/technology-oriented credibility tone; user trust emphasized (data privacy, user-initiated saving). Naming chosen partly for a clean presentation in interviews.

## Visual design & UX direction

- Palette: navy / ice-blue / cyan; animated, modern landing aesthetic.
- Landing page: hero, how-it-works, nine-class grid, research/technology section, FAQ, disclaimer, footer; fully responsive. All pages show "Skin Cancer Detector" in logo, titles, and text.
- Analyze page: staged flow — patient details form (red highlight + message on missing fields, "Continue to Upload" gate) → upload dropzone (JPG/PNG, 10 MB validation, preview with replace/remove) → animated "Analyzing your image…" loader → results dashboard with patient details shown on the results card, top class + ranked nine-class bars, Chart.js bar and doughnut charts.
- History page: live via Supabase; optional user-initiated saves including patient fields, per-record delete; history table shows name with age/gender underneath; stores only scores, patient details, and timestamps — images never saved.
- Local frontend scripts must be ES modules and declared as Vite build entries (plain script tags break production builds).

## Decisions, constraints & rationale

- Architecture: three services — FastAPI Python AI service (`python-ai/`, ports: Python 8001, Java 8000, frontend 5173), Java Spring Boot backend (`java-backend/`), React/Vite frontend.
- Python service: loads `.h5` model once at startup, detects softmax vs logits at runtime, reproduces training preprocessing (DenseNet by default, switchable), returns all nine real scores; `/health` reports missing model rather than faking results.
- Java backend: modular controller/service/repository layers; forwards images to Python over HTTP; `POST /api/predict`, `GET /api/health`, `GET /api/history`; MySQL via JPA for history.
- Patient details flow (added): Supabase history records extended with patient fields; shared save function carries them; verified end-to-end (save/read/delete) via anon key.
- **Manual steps required locally:** re-run `database/schema.sql` (creates `skin_cancer_detector`, now includes patient detail columns) and place the `.h5` model at `python-ai/models/skin_cancer_model.h5` (models can't be uploaded via Bolt; training notebook text can configure class order, preprocessing, output type).
- Hosted preview limitation: only serves the website — real predictions require running all three services locally.
- Privacy note communicated to user: no sign-in, history is shared — demo/academic use only, no real patient data.
- Auth/keys: env-configured only; never store credentials in memory or code.

## Open questions & assumptions

- Exact class order unconfirmed: assumed nine standard ISIC labels; must be verified against the user's training notebook `class_indices` and recorded in `python-ai/models/model_metadata.json` (class order, input size, preprocessing).
- Softmax vs logits: resolved at runtime; confirm from notebook when provided.
- Whether patient details should also flow through the Java/MySQL predict path (beyond schema) or only the Supabase history path — schema updated, backend persistence of patient fields not yet confirmed.