"""
ML Inference Service.
Loads trained XGBoost, Isolation Forest, Random Forest, and PyTorch LSTM models,
training them automatically on first startup if artifacts are not yet present.
"""
from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict
import joblib

from app.config import get_settings
from app.ml.model_training import train_and_save_models
from app.ml.preprocessing import single_sample_to_frame
from app.ml.recommendation_engine import generate_recommendations

logger = logging.getLogger("twinsense.ml")


class MLService:
    def __init__(self) -> None:
        self.pipeline = None
        self.failure_model = None
        self.anomaly_model = None
        self.rul_model = None
        self.metrics: Dict[str, Any] = {}
        self.loaded = False

    def ensure_loaded(self) -> None:
        if self.loaded:
            return
        settings = get_settings()
        artifact_dir = Path(settings.MODEL_DIR)
        required = [
            artifact_dir / "pipeline.joblib",
            artifact_dir / "failure_model.joblib",
            artifact_dir / "anomaly_model.joblib",
            artifact_dir / "rul_model.joblib",
            artifact_dir / "metrics.json",
        ]
        if not all(p.exists() for p in required):
            logger.info("ML artifacts not found. Training models on synthetic dataset...")
            train_and_save_models(artifact_dir=artifact_dir, seed=settings.RANDOM_SEED)

        self.pipeline = joblib.load(artifact_dir / "pipeline.joblib")
        self.failure_model = joblib.load(artifact_dir / "failure_model.joblib")
        self.anomaly_model = joblib.load(artifact_dir / "anomaly_model.joblib")
        self.rul_model = joblib.load(artifact_dir / "rul_model.joblib")
        self.metrics = json.loads((artifact_dir / "metrics.json").read_text(encoding="utf-8"))
        self.loaded = True
        logger.info("ML models loaded successfully.")

    def _transform(
        self,
        temperature: float,
        vibration: float,
        pressure: float,
        rpm: float,
        load: float,
        operating_hours: float,
        machine_type: str,
    ):
        self.ensure_loaded()
        df = single_sample_to_frame(
            temperature=temperature,
            vibration=vibration,
            pressure=pressure,
            rpm=rpm,
            load=load,
            operating_hours=operating_hours,
            machine_type=machine_type,
        )
        return self.pipeline.transform(df)

    def predict_failure(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        X_scaled = self._transform(
            temperature=payload["temperature"],
            vibration=payload["vibration"],
            pressure=payload["pressure"],
            rpm=payload["rpm"],
            load=payload.get("load", 70.0),
            operating_hours=payload.get("operating_hours", 1500.0),
            machine_type=payload.get("machine_type", "Industrial Motor"),
        )
        res = self.failure_model.predict_single(X_scaled, X_raw=X_scaled)
        res["is_synthetic_model"] = True
        res["model_type"] = "XGBoost Classifier (Synthetic Training Data)"
        return res

    def detect_anomaly(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        X_scaled = self._transform(
            temperature=payload["temperature"],
            vibration=payload["vibration"],
            pressure=payload["pressure"],
            rpm=payload["rpm"],
            load=payload.get("load", 70.0),
            operating_hours=payload.get("operating_hours", 1500.0),
            machine_type=payload.get("machine_type", "Industrial Motor"),
        )
        res = self.anomaly_model.detect_single(X_scaled)
        res["is_synthetic_model"] = True
        res["model_type"] = "Isolation Forest (Scikit-learn)"
        return res

    def predict_rul(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        X_scaled = self._transform(
            temperature=payload["temperature"],
            vibration=payload["vibration"],
            pressure=payload["pressure"],
            rpm=payload["rpm"],
            load=payload.get("load", 70.0),
            operating_hours=payload.get("operating_hours", 1500.0),
            machine_type=payload.get("machine_type", "Industrial Motor"),
        )
        res = self.rul_model.predict_single(X_scaled)
        res["is_synthetic_model"] = True
        res["model_type"] = "XGBoost + Random Forest Ensemble (PyTorch LSTM Ready)"
        return res

    def run_full_diagnosis(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        failure = self.predict_failure(payload)
        anomaly = self.detect_anomaly(payload)
        rul = self.predict_rul(payload)
        machine_type = payload.get("machine_type", "Industrial Motor")
        recs = generate_recommendations(
            machine_type=machine_type,
            telemetry=payload,
            failure_result=failure,
            anomaly_result=anomaly,
            rul_result=rul,
        )

        # Compute composite health score (0-100) from failure prob and anomaly score
        prob = failure["failure_probability"]
        anom_penalty = anomaly["anomaly_score"] * 18.0 if anomaly["is_anomaly"] else anomaly["anomaly_score"] * 6.0
        health_score = round(max(5.0, min(99.5, (1.0 - prob) * 95.0 - anom_penalty + 4.0)), 1)

        if prob >= 0.70 or health_score < 50.0:
            status = "critical"
        elif prob >= 0.35 or anomaly["is_anomaly"] or health_score < 75.0:
            status = "warning"
        else:
            status = "healthy"

        return {
            "health_score": health_score,
            "status": status,
            "failure_prediction": failure,
            "anomaly_detection": anomaly,
            "rul_prediction": rul,
            "recommendations": recs,
            "evaluation_metrics": self.metrics,
            "is_synthetic_data": True,
        }


ml_service = MLService()

