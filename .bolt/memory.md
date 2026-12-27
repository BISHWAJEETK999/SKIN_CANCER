# Project memory

## Product intent & audience

- Skin-lesion classification web app: users upload a skin image, an AI model (nine-class ISIC labels) returns prediction scores.
- Audience: general users/researchers; medical context implies a clear, prominent medical disclaimer and no fake results.
- Project formally branded **"Skin Cancer Detector"** across all surfaces.

## Brand personality & voice

- Honest and transparent: the system avoids fabricating predictions; if the AI service is offline it says so plainly.
- Research/technology-oriented credibility tone; user trust emphasized (data privacy, user-initiated saving). Naming chosen partly for a clean presentation in interviews.

## Visual design & UX direction

- Palette: navy / ice-blue / cyan; animated, modern landing aesthetic.
- Landing page: hero, how-it-works, nine-class grid, research/technology section, FAQ, disclaimer, footer; fully responsive. All pages show "Skin Cancer Detector" in logo, titles, and text.
- Analyze page: drag-and-drop or browse upload, JPG/PNG with 10 MB validation (skin images only), image preview with replace/remove, animated "Analyzing your image…" loader, results dashboard with top class + ranked nine-class bars, Chart.js bar and doughnut charts.
- History page: live via Supabase; optional user-initiated saves, per-record delete; stores only class scores and timestamps — images never saved.
- Local frontend scripts must be ES modules and declared as Vite build entries (plain script tags break production builds).

## Decisions, constraints & rationale

- Architecture: three services — FastAPI Python AI service (`python-ai/`, ports: Python 8001, Java 8000, frontend 5173), Java Spring Boot backend (`java-backend/`), React/Vite frontend.
- Python service: loads `.h5` model once at startup, inspects input/output shapes, detects softmax vs logits at runtime, reproduces training preprocessing (DenseNet by default, switchable), returns all nine real scores; `/health` reports missing model rather than faking results.
- Java backend: modular controller/service/repository/entity/dto/config/exception layers; forwards images to Python over HTTP; `POST /api/predict`, `GET /api/health`, `GET /api/history`; MySQL via JPA for history.
- Rebrand completed: Java package renamed to `com.skincancerdetector`, database renamed to `skin_cancer_detector`, README and Python service renamed to match. Frontend rebuilt successfully; Python checks pass.
- **Manual step required:** user must re-run `database/schema.sql` locally (it creates `skin_cancer_detector`).
- MySQL `schema.sql` and README (local run + Google Cloud deployment notes) included.
- Frontend connects to project's Supabase via env-configured anon key; read/save/delete verified working.
- Hosted preview limitation: only serves the website — cannot run Java, MySQL, or TensorFlow; real predictions require running all three services locally.
- Model file logistics: `.h5` models (typically 50–200 MB) cannot be uploaded via Bolt; user adds the file locally at `python-ai/models/skin_cancer_model.h5`. Training code/notebook (small text) can be pasted in chat to configure class order, preprocessing, and output type.
- Auth/keys: env-configured only; never store credentials in memory or code.

## Open questions & assumptions

- User will place the `.h5` file at `python-ai/models/skin_cancer_model.h5` locally.
- Exact class order unconfirmed: assumed nine standard ISIC labels in a common order; must be verified against the user's training notebook `class_indices` and recorded in `python-ai/models/model_metadata.json` (class order, input size, preprocessing).
- Softmax vs logits: resolved at runtime; confirm from notebook when provided.
- Possible README addition: short "Add your model file" step for local demos (offered, not confirmed).