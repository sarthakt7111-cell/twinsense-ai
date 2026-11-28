"""End-to-end tests for TwinSense AI ML models and FastAPI endpoints."""
from __future__ import annotations

from fastapi.testclient import TestClient
from app.main import app


def test_health_and_overview():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert data["ml_loaded"] is True

        ov = client.get("/api/analytics/overview")
        assert ov.status_code == 200
        kpis = ov.json()["kpis"]
        assert kpis["total_machines"] >= 5


def test_ml_predictions_and_simulation():
    with TestClient(app) as client:
        payload = {
            "machine_type": "Industrial Compressor",
            "temperature": 106.0,
            "vibration": 8.6,
            "pressure": 12.1,
            "rpm": 1780.0,
            "load": 92.0,
            "operating_hours": 3900.0,
        }
        f_res = client.post("/api/predict/failure", json=payload)
        assert f_res.status_code == 200
        assert 0.0 <= f_res.json()["failure_probability"] <= 1.0

        r_res = client.post("/api/predict/rul", json=payload)
        assert r_res.status_code == 200
        assert r_res.json()["rul_hours"] >= 0.0

        a_res = client.post("/api/detect/anomaly", json=payload)
        assert a_res.status_code == 200
        assert "is_anomaly" in a_res.json()

        sim_res = client.post(
            "/api/simulate",
            json={
                "machine_id": "mch-comp-03",
                "temperature": 72.0,
                "vibration": 2.8,
                "pressure": 8.4,
                "rpm": 1480.0,
                "load": 65.0,
            },
        )
        assert sim_res.status_code == 200
        assert "baseline" in sim_res.json()
        assert "simulated" in sim_res.json()


def test_machines_alerts_maintenance_crud():
    with TestClient(app) as client:
        m_res = client.get("/api/machines")
        assert m_res.status_code == 200
        assert len(m_res.json()["machines"]) >= 5

        al_res = client.get("/api/alerts")
        assert al_res.status_code == 200
        assert len(al_res.json()["alerts"]) >= 1

        mnt_res = client.get("/api/maintenance")
        assert mnt_res.status_code == 200
        assert len(mnt_res.json()["records"]) >= 1

