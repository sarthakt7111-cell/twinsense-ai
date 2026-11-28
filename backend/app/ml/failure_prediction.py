"""
Failure Prediction Model using XGBoost Classifier.
Outputs failure probability, risk classification, confidence score,
and feature importance attributions.
"""
from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
from xgboost import XGBClassifier

from app.ml.preprocessing import get_feature_names


class FailurePredictor:
    def __init__(self, random_state: int = 42) -> None:
        self.model = XGBClassifier(
            n_estimators=140,
            max_depth=4,
            learning_rate=0.07,
            subsample=0.85,
            colsample_bytree=0.85,
            eval_metric="logloss",
            random_state=random_state,
        )
        self.feature_names = get_feature_names()
        self.is_trained = False

    def fit(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        self.model.fit(X_train, y_train)
        self.is_trained = True

    def evaluate(self, X_test: np.ndarray, y_test: np.ndarray) -> Dict[str, float]:
        preds = self.model.predict(X_test)
        probs = self.model.predict_proba(X_test)[:, 1]
        return {
            "accuracy": round(float(accuracy_score(y_test, preds)), 4),
            "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, preds, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, probs)), 4),
        }

    def predict_single(self, X_scaled: np.ndarray, X_raw: np.ndarray | None = None) -> Dict[str, Any]:
        if not self.is_trained:
            raise RuntimeError("FailurePredictor is not trained.")
        prob = float(self.model.predict_proba(X_scaled)[0, 1])
        prob = float(np.clip(prob, 0.0, 1.0))

        if prob >= 0.75:
            risk = "Critical"
        elif prob >= 0.45:
            risk = "High"
        elif prob >= 0.20:
            risk = "Moderate"
        else:
            risk = "Low"

        # Confidence reflects distance from the 0.5 decision boundary
        confidence = float(round(0.65 + 0.34 * abs(prob - 0.5) * 2.0, 3))

        # Global + local weighted sensor importance for top 6 physical parameters
        importances = self.model.feature_importances_[:6]
        sensor_labels = ["Temperature", "Vibration", "Pressure", "RPM", "Operating Load", "Operating Hours"]
        if X_raw is not None:
            # Weight global importance by normalized local magnitude of z-score
            local_mag = np.abs(X_scaled[0, :6]) + 0.25
            weighted = importances * local_mag
        else:
            weighted = importances

        total = float(np.sum(weighted)) or 1.0
        influential: List[Dict[str, Any]] = [
            {
                "parameter": sensor_labels[i],
                "importance": round(float(weighted[i] / total), 4),
            }
            for i in range(6)
        ]
        influential.sort(key=lambda x: x["importance"], reverse=True)

        return {
            "failure_probability": round(prob, 4),
            "failure_probability_pct": round(prob * 100.0, 1),
            "risk_classification": risk,
            "confidence_score": confidence,
            "influential_parameters": influential,
        }

