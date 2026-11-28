<div align="center">
  <img src="docs/banner.svg" alt="TwinSense AI Banner" width="100%" />

  <h1>TwinSense AI</h1>
  <p><strong>Predict Failures Before They Happen.</strong></p>
  <p>An intelligent industrial digital twin and predictive maintenance SaaS platform combining real-time 3D machine visualization, WebSocket sensor telemetry, and machine-learning failure &amp; RUL prediction.</p>

  <p>
    <img src="https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Three.js-Digital_Twin-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/XGBoost-ML-EC4899?style=for-the-badge" alt="XGBoost" />
    <img src="https://img.shields.io/badge/PyTorch-LSTM-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" />
    <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  </p>
</div>

---

## 1. Overview

**TwinSense AI** creates synchronized virtual representations (digital twins) of industrial machinery—starting with a primary **Industrial Motor** alongside Centrifugal Pumps, Industrial Compressors, CNC Machines, and Conveyor Systems. It streams multi-sensor telemetry over WebSockets, detects multivariate anomalies, predicts failure probabilities, estimates Remaining Useful Life (RUL), and lets reliability engineers test operating changes in an interactive What-If Simulation Lab.

> **Synthetic Data Disclosure:** All default telemetry streams, fault scenarios, and ML training trajectories are generated synthetically using deterministic seeds (`RANDOM_SEED=42`) and are clearly labeled across both the API and UI.

---

## 2. Problem Statement

Unplanned equipment downtime in manufacturing plants costs thousands of dollars per minute and leads to reactive, expensive emergency repairs. Traditional threshold-only alarms trigger too late and miss subtle multi-sensor degradation patterns.

## 3. Our Solution

TwinSense AI bridges physical telemetry, 3D spatial visualization, and machine learning in a unified dark-mode industrial interface:
- **Live 3D Digital Twins** that physically react to RPM, temperature, vibration, and pressure.
- **Trained ML Models** (XGBoost, Isolation Forest, Random Forest, PyTorch LSTM) rather than hardcoded rules.
- **What-If Simulation Lab** to evaluate load and thermal mitigations before touching physical equipment.

---

## 4. Key Features

### Implemented Features
- **Landing Page** (`/`) with interactive animated machine schematic and architecture overview.
- **Fleet Operations Dashboard** (`/dashboard`) with KPIs, failure probability charts, thermal/vibration snapshots, live machine feed, and type/location/status filters.
- **3D Digital Twin Simulator** (`/twin`) built with Three.js / React Three Fiber: RPM-driven rotor rotation, thermal emissive color mapping, vibration micro-oscillation, pressure manifold pulses, status beacons, clickable sub-components, and real-time fault scenario injection.
- **Live Sensor Monitoring** (`/sensors`) via WebSockets (`/ws/sensors/{machine_id}`) with configurable refresh rate (0.5s–5s), warning/critical threshold lines, and anomaly highlighting.
- **AI Predictive Maintenance** (`/predictive`) showing failure probability %, RUL in hours, predicted failure window, model confidence, Isolation Forest anomaly detection, feature importance, maintenance recommendations, and holdout test metrics.
- **What-If Simulation Lab** (`/simulator`) with parameter sliders, baseline vs. simulated comparison charts, and scenario comparison.
- **Machine Management** (`/machines`), **Alerts & Incidents** (`/alerts`), **Maintenance Scheduling** (`/maintenance`), and **SaaS Workspace Settings & Plans** (`/settings`) with JWT authentication (`/login`, `/register`).

### Planned Features (Future Scope)
- Direct OPC-UA / MQTT / Modbus industrial PLC ingestion connectors.
- Multi-step sliding-window training pipeline for the PyTorch `TimeSeriesRULNet` LSTM on real plant historian datasets.
- PDF/CSV automated reliability report exports and Stripe billing integration.

---

## 5. How TwinSense AI Works

```mermaid
flowchart LR
  A["1. Sensor Telemetry<br/>(Temp, Vib, Pressure, RPM, Load)"] --> B["2. WebSocket & REST<br/>FastAPI Ingestion"]
  B --> C["3. 3D Digital Twin<br/>Three.js Sync"]
  B --> D["4. ML Inference Engine<br/>XGBoost · Isolation Forest · RUL"]
  D --> E["5. Alerts & Maintenance<br/>Actionable Recommendations"]
```

---

## 6. System Architecture

```mermaid
flowchart TB
  subgraph Client["Frontend (React + Vite + Tailwind)"]
    UI["Dashboard & What-If Lab"]
    Twin["Three.js / R3F 3D Twin"]
    Charts["Recharts Live Telemetry"]
  end

  subgraph Server["Backend (FastAPI + Uvicorn)"]
    REST["REST APIs (/api/*)"]
    WS["WebSocket (/ws/sensors/:id)"]
    Sim["Sensor Simulator"]
    ML["ML Service (XGBoost / IF / RF / PyTorch)"]
  end

  subgraph Data["Persistence"]
    Mongo["MongoDB (Motor Async)"]
    Fallback["Local JSON Fallback Store"]
  end

  Client <-->|"HTTP / JSON"| REST
  Client <-->|"Live Stream"| WS
  WS --> Sim
  WS --> ML
  REST --> ML
  REST --> Mongo
  REST -.->|"If MongoDB offline"| Fallback
```

See [docs/architecture.md](docs/architecture.md) for detailed technical decisions.

---

## 7. AI/ML Methodology

- **Synthetic Lifecycle Dataset** (`backend/app/ml/data_generator.py`): 120 independent machine units × 80 steps (9,600 samples) across 5 machine categories and 5 scenarios (`normal`, `gradual_degradation`, `overheating`, `excessive_vibration`, `pressure_fluctuation`).
- **Leak-Free Split** (`backend/app/ml/preprocessing.py`): `GroupShuffleSplit` by `unit_id` (7,680 train / 1,920 test) so trajectories never leak across splits.
- **Models**:
  - **Failure Prediction** (`failure_prediction.py`): `XGBClassifier` (Accuracy `0.9505`, Precision `0.8431`, Recall `0.9527`, F1 `0.8946`, ROC-AUC `0.9866`).
  - **Anomaly Detection** (`anomaly_detection.py`): `IsolationForest` (Precision `0.9008`, Recall `0.7340`, F1 `0.8089`).
  - **RUL Estimation** (`rul_prediction.py`): `XGBRegressor` + `RandomForestRegressor` ensemble (MAE `64.62 hrs`, RMSE `88.93 hrs`, R² `0.8322`), plus an extensible PyTorch `TimeSeriesRULNet` LSTM.

---

## 8. Digital Twin Simulation

`DigitalTwin3D.jsx` renders a procedural Three.js industrial assembly with clickable sub-components (`housing`, `rotor`, `bearings`, `manifold`). Sensor telemetry drives rotor speed (RPM), thermal emissive glow (°C), assembly oscillation (mm/s), and manifold pulsation (bar).

---

## 9. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, Three.js (`@react-three/fiber`, `@react-three/drei`) |
| **Backend** | Python 3.9+, FastAPI, Uvicorn, WebSockets, Pydantic v2 |
| **AI / ML** | XGBoost, Scikit-learn, PyTorch, NumPy, Pandas, Joblib |
| **Database** | MongoDB (Motor async driver) with automatic local JSON fallback |

---

## 10. Project Folder Structure

```text
twinsense-ai/
├── backend/
│   ├── app/
│   │   ├── api/                 # auth, machines, sensors, predictions, alerts, maintenance
│   │   ├── database/            # connection.py (MongoDB + fallback), seed.py
│   │   ├── ml/                  # data_generator, preprocessing, models, training
│   │   ├── models/              # schemas.py
│   │   ├── services/            # ml_service, sensor_simulator, auth_service
│   │   ├── config.py
│   │   └── main.py
│   ├── datasets/
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # DigitalTwin3D.jsx, Layout.jsx, StatusBadge.jsx
│   │   ├── context/             # AuthContext.jsx
│   │   ├── lib/                 # api.js
│   │   ├── pages/               # Landing, Auth, Dashboard, 3D Twin, Sensors, Predictive, What-If, Machines, Alerts, Maintenance, Settings
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── architecture.md
│   ├── api-documentation.md
│   ├── banner.svg
│   └── screenshots/
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

---

## 11. Installation Instructions

```bash
git clone https://github.com/sarthakt7111-cell/twinsense-ai.git
cd twinsense-ai
```

## 12. Backend Setup

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# macOS only (for XGBoost OpenMP runtime):
# brew install libomp

# Train ML models
OMP_NUM_THREADS=1 python -m app.ml.model_training

# Start FastAPI server
OMP_NUM_THREADS=1 uvicorn app.main:app --host 127.0.0.1 --port 8100
```

## 13. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Demo login (pre-filled on `/login`): `demo@twinsense.ai` / `TwinSense2026!`.

## 14. Environment Variables

See [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), and [`frontend/.env.example`](frontend/.env.example).

## 15. API Documentation

Full endpoint reference is available in [docs/api-documentation.md](docs/api-documentation.md) and interactively at `/docs` when the backend is running.

## 16. Dataset Information

Details on the synthetic multi-sensor generator and fault scenarios are documented in [backend/datasets/README.md](backend/datasets/README.md).

## 17. Model Training Instructions

```bash
cd backend
OMP_NUM_THREADS=1 .venv/bin/python -m app.ml.model_training
```

This generates unit-grouped synthetic data (`seed=42`), trains all models, evaluates on the holdout test set, and saves `.joblib` artifacts + `metrics.json` to `backend/app/ml/artifacts/`.

## 18. Screenshots

> Placeholders in `docs/screenshots/` — capture and add screenshots of the running UI:
- `docs/screenshots/dashboard.png` — Fleet Operations Overview
- `docs/screenshots/digital-twin-3d.png` — Interactive 3D Digital Twin Simulator
- `docs/screenshots/what-if-lab.png` — What-If Simulation Lab

## 19. Future Scope

- OPC-UA / MQTT industrial gateway integration
- Multi-step PyTorch LSTM sequence training on real historian CSV/Parquet logs
- Automated PDF reliability reports & enterprise SSO

## 20. Contributing

Contributions, issues, and feature requests are welcome. Please open an issue or submit a pull request against `main`.

## 21. License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

## 22. Author

**Sarthak Thakur** — GitHub: [@sarthakt7111-cell](https://github.com/sarthakt7111-cell)
