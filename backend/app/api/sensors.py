"""Live Sensor Telemetry & WebSocket Streaming API routes."""
from __future__ import annotations

import asyncio
import uuid
from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel

from app.database.connection import db_manager
from app.services.ml_service import ml_service
from app.services.sensor_simulator import sensor_simulator

router = APIRouter(tags=["Sensors & Telemetry"])


class ScenarioPayload(BaseModel):
    scenario: str


@router.get("/api/sensors/{machine_id}")
async def get_live_sensor_snapshot(machine_id: str):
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

    reading_doc = {"id": f"sns-{uuid.uuid4().hex[:10]}", **tick}
    reading_doc.pop("thresholds", None)
    await db_manager.collection("sensor_readings").insert_one(reading_doc)

    return {
        "machine": machine,
        "telemetry": tick,
        "diagnosis": diag,
    }


@router.get("/api/sensors/{machine_id}/history")
async def get_sensor_history(machine_id: str, limit: int = Query(default=40, ge=5, le=200)):
    machine = await db_manager.collection("machines").find_one({"id": machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    readings = await db_manager.collection("sensor_readings").find_all(
        query={"machine_id": machine_id},
        sort_key="timestamp",
        descending=True,
        limit=limit,
    )
    readings.reverse()
    return {
        "machine_id": machine_id,
        "machine_name": machine["name"],
        "is_synthetic": True,
        "readings": readings,
    }


@router.post("/api/sensors/{machine_id}/scenario")
async def set_machine_scenario(machine_id: str, payload: ScenarioPayload):
    allowed = {"normal", "overheating", "excessive_vibration", "pressure_fluctuation", "gradual_degradation"}
    if payload.scenario not in allowed:
        raise HTTPException(status_code=400, detail=f"Scenario must be one of {sorted(allowed)}")

    machine = await db_manager.collection("machines").find_one({"id": machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    sensor_simulator.set_scenario(machine_id, payload.scenario)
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
    await db_manager.collection("machines").update_one(
        {"id": machine_id},
        {
            "$set": {
                "status": diag["status"],
                "health_score": diag["health_score"],
                "failure_probability": diag["failure_prediction"]["failure_probability"],
                "rul_hours": diag["rul_prediction"]["rul_hours"],
            }
        },
    )
    return {"machine_id": machine_id, "scenario": payload.scenario, "telemetry": tick, "diagnosis": diag}


@router.websocket("/ws/sensors/{machine_id}")
async def websocket_machine_sensors(websocket: WebSocket, machine_id: str):
    await websocket.accept()
    interval_sec = 1.0
    try:
        while True:
            # Check if client sent a refresh interval update
            try:
                msg = await asyncio.wait_for(websocket.receive_json(), timeout=interval_sec)
                if isinstance(msg, dict):
                    if "interval_ms" in msg:
                        interval_sec = max(0.3, min(10.0, float(msg["interval_ms"]) / 1000.0))
                    if "scenario" in msg:
                        sensor_simulator.set_scenario(machine_id, str(msg["scenario"]))
            except asyncio.TimeoutError:
                pass

            machine = await db_manager.collection("machines").find_one({"id": machine_id})
            if not machine:
                await websocket.send_json({"error": "Machine not found"})
                break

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
            await websocket.send_json(
                {
                    "type": "sensor_update",
                    "telemetry": tick,
                    "diagnosis": {
                        "health_score": diag["health_score"],
                        "status": diag["status"],
                        "failure_probability": diag["failure_prediction"]["failure_probability"],
                        "failure_probability_pct": diag["failure_prediction"]["failure_probability_pct"],
                        "risk_classification": diag["failure_prediction"]["risk_classification"],
                        "rul_hours": diag["rul_prediction"]["rul_hours"],
                        "is_anomaly": diag["anomaly_detection"]["is_anomaly"],
                        "anomaly_score": diag["anomaly_detection"]["anomaly_score"],
                        "primary_sensor": diag["anomaly_detection"]["primary_sensor"],
                    },
                }
            )
    except WebSocketDisconnect:
        return

