# TwinSense AI — System Architecture

## 1. High-Level Overview

TwinSense AI follows a decoupled, event-capable client-server architecture:
- **Frontend SPA (`frontend/`)**: React 18 + Vite + Tailwind CSS + Framer Motion + Recharts + React Three Fiber (`@react-three/fiber` / `three`).
- **Backend API & Streaming (`backend/`)**: Python 3.9+ + FastAPI + Uvicorn + WebSockets.
- **AI/ML Inference Engine (`backend/app/ml/`)**: Scikit-learn (`StandardScaler`, `IsolationForest`, `RandomForestRegressor`), `XGBoost` (`XGBClassifier`, `XGBRegressor`), and `PyTorch` (`TimeSeriesRULNet` LSTM).
- **Database Layer (`backend/app/database/`)**: Async `Motor` MongoDB driver with an automatic JSON-backed fallback store (`LocalDatabase`) when MongoDB is unavailable.

```mermaid
flowchart LR
  Sim["Sensor Simulator / Telemetry"] -->|"WebSocket /ws/sensors/:id"| API["FastAPI Backend"]
  API -->|"Predict & Diagnose"| ML["ML Service (XGBoost / IF / RF / PyTorch)"]
  API -->|"Async CRUD & Time-Series"| DB["MongoDB (Motor) / Local Fallback"]
  API -->|"REST JSON + Live WS"| UI["React + Vite + Three.js Frontend"]
```

## 2. Key Technical Decisions

1. **Leak-Free ML Splitting**: `split_by_unit()` in `backend/app/ml/preprocessing.py` uses `GroupShuffleSplit` grouped by `unit_id` so no machine trajectory appears in both training and holdout test sets. `FeaturePipeline` fits `StandardScaler` exclusively on training data.
2. **Dual Tabular + Sequence RUL Architecture**: `RULPredictor` combines `XGBRegressor` and `RandomForestRegressor` for fast, low-latency tabular inference while maintaining a trained PyTorch `TimeSeriesRULNet` LSTM module ready for multi-step sliding-window sequences.
3. **Resilient Persistence**: `DatabaseManager` in `backend/app/database/connection.py` attempts a fast MongoDB ping on startup (`MONGO_URI`) and falls back seamlessly to a local JSON store if MongoDB is offline, while preserving identical collection interfaces.
4. **Procedural 3D Digital Twin**: `DigitalTwin3D.jsx` renders a procedural Three.js industrial assembly (baseplate, stator housing, cooling fins, rotating rotor/shaft, bearing pedestal, pressure manifold, and status beacon) that responds in real time to RPM, temperature, vibration, and pressure without external `.glb` asset dependencies.

