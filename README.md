# Skin Cancer Detector

**AI-assisted skin-lesion image analysis — academic research platform**

> Research title: *"Enhancing Healthcare Using Generative Adversarial Networks: A Skin Cancer Application"*

Skin Cancer Detector turns a trained Keras skin-lesion classifier into a working, professionally engineered web application:

- **Premium frontend** — HTML5, CSS3, vanilla JavaScript, Chart.js. Landing page, upload flow, nine-class results dashboard with ranked bars + bar/doughnut charts, prediction history, research/technology/privacy pages.
- **Java Spring Boot backend** — REST APIs (`POST /api/predict`, `GET /api/health`, `GET /api/history`), input validation, centralized exception handling, Spring Data JPA + MySQL persistence for optional user-saved history.
- **Python FastAPI AI service** — loads the trained `.h5` model **once at startup**, inspects input/output shapes, reproduces the training-time preprocessing, and runs **genuine inference**. No simulated outputs, ever.
- **MySQL** — `prediction_history` table storing only scores and timestamps, never images.

## Project structure

```
Skin Cancer Detector-AI/
├── frontend/                  # HTML/CSS/JS frontend (Vite dev server)
│   ├── index.html             # Landing page
│   ├── analyze.html           # Upload + results dashboard
│   ├── history.html           # Saved prediction history
│   ├── about.html             # About the research
│   ├── technology.html        # AI technology explained
│   ├── privacy.html           # Privacy & medical disclaimer
│   ├── css/style.css          # Design system
│   └── js/                    # app.js, analyze.js, history.js, config.js
├── java-backend/              # Spring Boot main backend (port 8000)
│   ├── src/main/java/com/skincancerdetector/
│   │   ├── controller/        # PredictionController, HealthController, HistoryController
│   │   ├── service/           # PredictionService, AiServiceClient, HistoryService
│   │   ├── repository/        # Spring Data JPA
│   │   ├── entity/            # PredictionHistory (JPA)
│   │   ├── dto/               # Request/response records
│   │   ├── config/            # CORS, AI-service properties
│   │   └── exception/         # GlobalExceptionHandler
│   ├── src/main/resources/application.properties
│   └── pom.xml
├── python-ai/                 # FastAPI inference service (port 8001)
│   ├── main.py                # /health and /predict endpoints
│   ├── model.py               # one-time model load + inference
│   ├── preprocessing.py       # exact training-time preprocessing
│   ├── requirements.txt
│   └── models/
│       └── skin_cancer_model.h5   ← place YOUR trained model here
├── database/
│   └── schema.sql             # MySQL schema
└── README.md
```

## Requirements

| Tool | Version |
|---|---|
| Node.js | 18+ (frontend dev server) |
| Java JDK | 17+ |
| Maven | 3.8+ |
| Python | 3.10–3.12 |
| MySQL | 8.x |

## 1. Add your trained model

Place your trained Keras model at exactly:

```
python-ai/models/skin_cancer_model.h5
```

Then check `python-ai/models/model_metadata.example.json`:
rename it to `model_metadata.json` and fill in the **exact values from your training notebook**:

1. `class_labels` — the nine class names in the **model's exact output order** (copy the keys of `class_indices` from the notebook, index 0 first).
2. `input_size` — the training resolution (e.g. `[224, 224]` for DenseNet-201).
3. `preprocessing` — which scheme the training code used: `densenet`, `rescale`, `vgg`, `mobilenet`, or `efficientnet`.

If `model_metadata.json` is absent, the service uses the defaults in `preprocessing.py` (the nine standard ISIC class names, 224×224, DenseNet preprocessing) and verifies the model's actual shapes at startup — update the defaults if your training differs.

## 2. Start the Python AI service

```bash
cd python-ai
pip install -r requirements.txt
python run.py            # serves http://localhost:8001
```

Verify the model loaded:

```bash
curl http://localhost:8001/health
```

`"model_status": "loaded"` means your `.h5` file was found and loaded. The startup log prints the inspected `input_shape` / `output_shape` and whether the final layer outputs softmax probabilities or logits.

## 3. Set up MySQL

```bash
mysql -u root -p < database/schema.sql
```

Configure credentials via environment variables (or edit `application.properties`):

```bash
export DB_URL="jdbc:mysql://localhost:3306/skin_cancer_detector?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME=skin_cancer_detector
export DB_PASSWORD=your-password
```

## 4. Start the Java Spring Boot backend

```bash
cd java-backend
mvn spring-boot:run       # serves http://localhost:8000
```

Point it at the Python service (default is already `http://localhost:8001`):

```bash
export AI_SERVICE_BASE_URL=http://localhost:8001
```

Smoke test:

```bash
curl http://localhost:8000/api/health
```

## 5. Start the frontend

```bash
npm install
npm run dev               # serves http://localhost:5173
```

The Vite dev server proxies `/api/*` to the Java backend on port 8000. When you open http://localhost:5173, the analyze page shows a green **AI service online** banner once the full chain (browser → Java → Python) is connected. If any service is down, the page says so plainly and never fakes a prediction.

Optionally set the backend URL explicitly in `frontend/js/config.js`:

```js
API_BASE: "http://localhost:8000",
```

## 6. End-to-end test

1. Open http://localhost:5173/analyze.html
2. Drop a JPG/PNG lesion image (max 10 MB) — preview appears
3. Press **Analyze Image**
4. The dashboard shows the highest-scoring class, the full nine-class ranking, and Chart.js bar + doughnut charts built from the **real model output**
5. Optionally press **Save to history** — the record appears on the History page (scores only; the image is never stored)

## Deployment notes (Google Cloud-ready)

- **Python service** — deploy to Cloud Run (`uvicorn main:app --host 0.0.0.0 --port $PORT`); mount the model file into the container image; allocate ≥ 2 GB RAM for TensorFlow.
- **Java backend** — package with `mvn package` and deploy the fat JAR to Cloud Run or a GCE VM; point `AI_SERVICE_BASE_URL` at the Cloud Run URL of the Python service; use Cloud SQL for MySQL and set `DB_URL`/`DB_USERNAME`/`DB_PASSWORD` from Secret Manager.
- **Frontend** — `npm run build` produces static files in `dist/`; host on Cloud Storage + Cloud CDN (or any static host) and set `API_BASE` in `frontend/js/config.js` to the Java backend's HTTPS URL.
- Serve everything over HTTPS and restrict CORS origins in `WebConfig.java` to your real domain.

## Medical disclaimer

This platform provides **experimental AI-assisted skin-lesion image analysis for educational and research purposes**. Its predictions are **not a medical diagnosis** and must not replace professional dermatological evaluation. It never confirms or rules out cancer. If you have concerns about a skin lesion, consult a qualified dermatologist.
