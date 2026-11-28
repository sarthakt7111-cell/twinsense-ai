"""AI Predictive Maintenance & What-If Simulation API routes."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.database.connection import db_manager
from app.models.schemas import SimulationRequest, TelemetryInput
from app.services.ml_service import ml_service
from app.services.sensor_simulator import sensor_simulator

router = APIRouter(tags=["AI Predictions & Simulation"])


@router.post("/api/predict/failure")
async def predict_failure(payload: TelemetryInput):
    return ml_service.predict_failure(payload.model_dump())


@router.post("/api/predict/rul")
async def predict_rul(payload: TelemetryInput):
    return ml_service.predict_rul(payload.model_dump())


@router.post("/api/detect/anomaly")
async def detect_anomaly(payload: TelemetryInput):
    return ml_service.detect_anomaly(payload.model_dump())


@router.post("/api/predict/diagnose/{machine_id}")
async def diagnose_machine(machine_id: str):
    machine = await db_manager.collection("machines").find_one({"id": machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    tick = sensor_simulator.generate_tick(machine)
    diag = ml_service.run_full_diagnosis(
        {
            "machine_type": machine["machine_type"],
            "temperature": tick["temperature"],
            "vibration": tick["vibration"],
            "pressure": tick["pressure"],
            "rpm": tick["rpm"],
            "load": tick["load"],
            "operating_hours": tick["operating_hours"],
        }
    )
    return {
        "machine": machine,
        "telemetry": tick,
        "diagnosis": diag,
    }


@router.get("/api/predict/metrics")
async def get_model_metrics():
    ml_service.ensure_loaded()
    return {
        "metrics": ml_service.metrics,
        "architecture": {
            "failure_classifier": "XGBoost Classifier (140 estimators, max_depth=4)",
            "anomaly_detector": "Scikit-learn Isolation Forest (150 estimators)",
            "rul_regressor": "XGBoost + Random Forest Ensemble with PyTorch TimeSeriesRULNet (LSTM) architecture",
            "data_split": "Unit-grouped GroupShuffleSplit (80/20) to prevent temporal data leakage",
        },
    }


@router.post("/api/simulate")
async def run_what_if_simulation(payload: SimulationRequest):
    machine = await db_manager.collection("machines").find_one({"id": payload.machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    baseline_tick = sensor_simulator.generate_tick(machine)
    baseline_diag = ml_service.run_full_diagnosis(
        {
            "machine_type": machine["machine_type"],
            "temperature": baseline_tick["temperature"],
            "vibration": baseline_tick["vibration"],
            "pressure": baseline_tick["pressure"],
            "rpm": baseline_tick["rpm"],
            "load": baseline_tick["load"],
            "operating_hours": baseline_tick["operating_hours"],
        }
    )

    sim_hours = payload.operating_hours if payload.operating_hours is not None else machine.get("operating_hours", 1500.0)
    sim_diag = ml_service.run_full_diagnosis(
        {
            "machine_type": machine["machine_type"],
            "temperature": payload.temperature,
            "vibration": payload.vibration,
            "pressure": payload.pressure,
            "rpm": payload.rpm,
            "load": payload.load,
            "operating_hours": sim_hours,
        }
    )

    return {
        "machine_id": machine["id"],
        "machine_name": machine["name"],
        "machine_type": machine["machine_type"],
        "disclaimer": "Simulation uses synthetic-trained ML models (XGBoost, Isolation Forest, RF/LSTM) for illustrative scenario exploration, not certified physical FEA.",
        "baseline": {
            "telemetry": baseline_tick,
            "diagnosis": baseline_diag,
        },
        "simulated": {
            "telemetry": {
                "temperature": payload.temperature,
                "vibration": payload.vibration,
                "pressure": payload.pressure,
                "rpm": payload.rpm,
                "load": payload.load,
                "operating_hours": sim_hours,
            },
            "diagnosis": sim_diag,
        },
        "delta": {
            "health_score": round(sim_diag["health_score"] - baseline_diag["health_score"], 1),
            "failure_probability_pct": round(
                sim_diag["failure_prediction"]["failure_probability_pct"]
                - baseline_diag["failure_prediction"]["failure_probability_pct"],
                1,
            ),
            "rul_hours": round(sim_diag["rul_prediction"]["rul_hours"] - baseline_diag["rul_prediction"]["rul_hours"], 1),
        },
    }

