"""
Anomaly Detection Module using Scikit-Learn Isolation Forest.
Identifies abnormal multi-sensor patterns and pinpoints responsible parameters.
"""
from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.metrics import f1_score, precision_score, recall_score


class AnomalyDetector:
    def __init__(self, contamination: float = 0.14, random_state: int = 42) -> None:
        self.model = IsolationForest(
            n_estimators=150,
            contamination=contamination,
            random_state=random_state,
        )
        self.is_trained = False

    def fit(self, X_train: np.ndarray) -> None:
        self.model.fit(X_train)
        self.is_trained = True

    def evaluate(self, X_test: np.ndarray, y_anomaly_true: np.ndarray) -> Dict[str, float]:
        raw_preds = self.model.predict(X_test)
        preds = (raw_preds == -1).astype(int)
        return {
            "precision": round(float(precision_score(y_anomaly_true, preds, zero_division=0)), 4),
            "recall": round(float(recall_score(y_anomaly_true, preds, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_anomaly_true, preds, zero_division=0)), 4),
        }

    def detect_single(self, X_scaled: np.ndarray) -> Dict[str, Any]:
        if not self.is_trained:
            raise RuntimeError("AnomalyDetector is not trained.")
        raw_pred = int(self.model.predict(X_scaled)[0])
        # decision_function > 0 is normal, < 0 is anomalous
        decision = float(self.model.decision_function(X_scaled)[0])
        # Map decision score to [0, 1] anomaly severity
        anomaly_score = float(np.clip(0.5 - decision * 2.2, 0.0, 1.0))

        sensor_labels = ["Temperature", "Vibration", "Pressure", "RPM", "Operating Load", "Operating Hours"]
        z_scores = np.abs(X_scaled[0, :6])
        deviations: List[Dict[str, Any]] = [
            {
                "sensor": sensor_labels[i],
                "z_score": round(float(z_scores[i]), 2),
                "abnormal": bool(z_scores[i] > 1.8),
            }
            for i in range(5)  # exclude operating_hours as a fault sensor
        ]
        deviations.sort(key=lambda d: d["z_score"], reverse=True)

        return {
            "is_anomaly": bool(raw_pred == -1),
            "anomaly_score": round(anomaly_score, 4),
            "primary_sensor": deviations[0]["sensor"] if deviations else "Temperature",
            "sensor_deviations": deviations,
        }

