"""
End-to-End ML Model Training & Artifact Persistence Script.
Trains XGBoost Failure Classifier, Isolation Forest Anomaly Detector,
and XGBoost+RF+PyTorch RUL Predictor on leak-free unit-grouped synthetic data.
"""
from __future__ import annotations

import json
from pathlib import Path
import joblib

from app.ml.anomaly_detection import AnomalyDetector
from app.ml.data_generator import generate_synthetic_dataset
from app.ml.failure_prediction import FailurePredictor
from app.ml.preprocessing import FeaturePipeline, split_by_unit
from app.ml.rul_prediction import RULPredictor

DEFAULT_ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"


def train_and_save_models(artifact_dir: Path = DEFAULT_ARTIFACT_DIR, seed: int = 42) -> dict:
    artifact_dir.mkdir(parents=True, exist_ok=True)

    df = generate_synthetic_dataset(n_units=120, steps_per_unit=80, seed=seed)
    train_df, test_df = split_by_unit(df, test_size=0.2, seed=seed)

    pipeline = FeaturePipeline()
    X_train = pipeline.fit_transform(train_df)
    X_test = pipeline.transform(test_df)

    y_fail_train = train_df["failure_imminent"].to_numpy()
    y_fail_test = test_df["failure_imminent"].to_numpy()
    y_rul_train = train_df["rul_hours"].to_numpy()
    y_rul_test = test_df["rul_hours"].to_numpy()
    y_anom_test = test_df["is_anomaly"].to_numpy()

    failure_model = FailurePredictor(random_state=seed)
    failure_model.fit(X_train, y_fail_train)
    failure_metrics = failure_model.evaluate(X_test, y_fail_test)

    anomaly_model = AnomalyDetector(contamination=0.14, random_state=seed)
    anomaly_model.fit(X_train)
    anomaly_metrics = anomaly_model.evaluate(X_test, y_anom_test)

    rul_model = RULPredictor(random_state=seed)
    rul_model.fit(X_train, y_rul_train)
    rul_metrics = rul_model.evaluate(X_test, y_rul_test)

    metrics = {
        "data_source": "Synthetic Industrial Telemetry (seed=42, unit-grouped split)",
        "train_samples": int(len(train_df)),
        "test_samples": int(len(test_df)),
        "failure_prediction": failure_metrics,
        "anomaly_detection": anomaly_metrics,
        "rul_prediction": rul_metrics,
    }

    joblib.dump(pipeline, artifact_dir / "pipeline.joblib")
    joblib.dump(failure_model, artifact_dir / "failure_model.joblib")
    joblib.dump(anomaly_model, artifact_dir / "anomaly_model.joblib")
    joblib.dump(rul_model, artifact_dir / "rul_model.joblib")

    with open(artifact_dir / "metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return metrics


if __name__ == "__main__":
    results = train_and_save_models()
    print(json.dumps(results, indent=2))

