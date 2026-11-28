"""Initial database seeding for TwinSense AI."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import uuid
from passlib.context import CryptContext

from app.database.connection import db_manager
from app.ml.data_generator import MACHINE_PROFILES

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

PLAN_LIMITS = {
    "Starter": 5,
    "Professional": 25,
    "Enterprise": 500,
}


async def seed_initial_data() -> None:
    users_col = db_manager.collection("users")
    machines_col = db_manager.collection("machines")
    alerts_col = db_manager.collection("alerts")
    maintenance_col = db_manager.collection("maintenance")
    sensors_col = db_manager.collection("sensor_readings")

    now = datetime.now(timezone.utc)

    # Seed demo user if none exists
    if await users_col.count() == 0:
        demo_user = {
            "id": "usr-demo-001",
            "full_name": "Elena Vance",
            "email": "demo@twinsense.ai",
            "password_hash": pwd_context.hash("TwinSense2026!"),
            "role": "Lead Reliability Engineer",
            "organization_id": "org-apex-001",
            "organization_name": "Apex Industrial Robotics",
            "plan": "Professional",
            "machine_limit": PLAN_LIMITS["Professional"],
            "created_at": now.isoformat(),
        }
        await users_col.insert_one(demo_user)

    # Seed 5 core industrial machines if empty
    if await machines_col.count() == 0:
        sample_machines = [
            {
                "id": "mch-motor-01",
                "name": "Stator Drive Motor M-101",
                "machine_type": "Industrial Motor",
                "location": "Plant A · Assembly Bay 1",
                "serial_number": "TS-IM-8841",
                "status": "healthy",
                "health_score": 94.2,
                "failure_probability": 0.06,
                "rul_hours": 512.0,
                "operating_hours": 1420.0,
                "load": 64.0,
                "description": "Primary 480V three-phase induction drive powering main assembly line.",
                "created_at": (now - timedelta(days=45)).isoformat(),
            },
            {
                "id": "mch-pump-02",
                "name": "Coolant Centrifugal Pump P-204",
                "machine_type": "Centrifugal Pump",
                "location": "Plant A · Thermal Loop",
                "serial_number": "TS-CP-3920",
                "status": "warning",
                "health_score": 71.5,
                "failure_probability": 0.48,
                "rul_hours": 108.5,
                "operating_hours": 2840.0,
                "load": 82.0,
                "description": "High-head centrifugal pump circulating chilled glycol to CNC spindles.",
                "created_at": (now - timedelta(days=60)).isoformat(),
            },
            {
                "id": "mch-comp-03",
                "name": "Rotary Screw Compressor C-301",
                "machine_type": "Industrial Compressor",
                "location": "Plant B · Pneumatic Hall",
                "serial_number": "TS-IC-7712",
                "status": "critical",
                "health_score": 43.8,
                "failure_probability": 0.84,
                "rul_hours": 31.2,
                "operating_hours": 4190.0,
                "load": 91.0,
                "description": "12-bar twin-screw air compressor supplying pneumatic actuators.",
                "created_at": (now - timedelta(days=90)).isoformat(),
            },
            {
                "id": "mch-cnc-04",
                "name": "5-Axis CNC Milling Center X-500",
                "machine_type": "CNC Machine",
                "location": "Plant B · Precision Cell 4",
                "serial_number": "TS-CNC-5509",
                "status": "healthy",
                "health_score": 91.8,
                "failure_probability": 0.09,
                "rul_hours": 468.0,
                "operating_hours": 980.0,
                "load": 58.0,
                "description": "High-speed titanium machining center with active spindle telemetry.",
                "created_at": (now - timedelta(days=30)).isoformat(),
            },
            {
                "id": "mch-conv-05",
                "name": "Automated Pallet Conveyor V-09",
                "machine_type": "Conveyor System",
                "location": "Plant C · Logistics Hub",
                "serial_number": "TS-CS-1194",
                "status": "healthy",
                "health_score": 88.6,
                "failure_probability": 0.14,
                "rul_hours": 392.0,
                "operating_hours": 2110.0,
                "load": 69.0,
                "description": "Heavy-duty roller conveyor with dual VFD tensioners.",
                "created_at": (now - timedelta(days=25)).isoformat(),
            },
        ]
        await machines_col.insert_many(sample_machines)

        # Seed initial historical sensor readings for each machine
        hist_readings = []
        for m in sample_machines:
            prof = MACHINE_PROFILES[m["machine_type"]]
            for i in range(24):
                ts = (now - timedelta(minutes=(24 - i) * 5)).isoformat()
                sev = 0.0
                if m["status"] == "warning":
                    sev = 0.45 + (i / 24.0) * 0.25
                elif m["status"] == "critical":
                    sev = 0.78 + (i / 24.0) * 0.22
                hist_readings.append(
                    {
                        "id": f"sns-{uuid.uuid4().hex[:10]}",
                        "machine_id": m["id"],
                        "timestamp": ts,
                        "temperature": round(prof["temp_base"] + sev * (prof["temp_crit"] - prof["temp_base"]) * 0.9, 2),
                        "vibration": round(prof["vib_base"] + sev * (prof["vib_crit"] - prof["vib_base"]) * 0.9, 2),
                        "pressure": round(prof["press_base"] + sev * (prof["press_warn"] - prof["press_base"]) * 0.85, 2),
                        "rpm": round(prof["rpm_base"] * (1.0 + sev * 0.12), 1),
                        "current": round(prof["current_base"] * (1.0 + sev * 0.35), 2),
                        "load": m["load"],
                        "operating_hours": m["operating_hours"],
                        "scenario": m["status"],
                        "is_synthetic": True,
                    }
                )
        await sensors_col.insert_many(hist_readings)

    # Seed alerts if empty
    if await alerts_col.count() == 0:
        sample_alerts = [
            {
                "id": "alt-001",
                "machine_id": "mch-comp-03",
                "machine_name": "Rotary Screw Compressor C-301",
                "severity": "critical",
                "sensor": "Temperature",
                "value": 108.4,
                "threshold": 110.0,
                "unit": "°C",
                "message": "Thermal runaway trend detected in compressor discharge stage.",
                "recommended_action": "Reduce operating load immediately and inspect cooling manifold & oil separator.",
                "status": "active",
                "timestamp": (now - timedelta(minutes=14)).isoformat(),
                "resolved_at": None,
            },
            {
                "id": "alt-002",
                "machine_id": "mch-comp-03",
                "machine_name": "Rotary Screw Compressor C-301",
                "severity": "critical",
                "sensor": "Vibration",
                "value": 8.9,
                "threshold": 9.2,
                "unit": "mm/s",
                "message": "High-frequency bearing vibration spike flagged by Isolation Forest.",
                "recommended_action": "Inspect rotor bearing assembly and verify shaft alignment.",
                "status": "active",
                "timestamp": (now - timedelta(minutes=22)).isoformat(),
                "resolved_at": None,
            },
            {
                "id": "alt-003",
                "machine_id": "mch-pump-02",
                "machine_name": "Coolant Centrifugal Pump P-204",
                "severity": "warning",
                "sensor": "Pressure",
                "value": 9.2,
                "threshold": 9.0,
                "unit": "bar",
                "message": "Discharge pressure exceeded warning threshold.",
                "recommended_action": "Check downstream coolant filter for partial blockage.",
                "status": "acknowledged",
                "timestamp": (now - timedelta(hours=2)).isoformat(),
                "resolved_at": None,
            },
            {
                "id": "alt-004",
                "machine_id": "mch-motor-01",
                "machine_name": "Stator Drive Motor M-101",
                "severity": "normal",
                "sensor": "Temperature",
                "value": 63.1,
                "threshold": 82.0,
                "unit": "°C",
                "message": "Post-calibration thermal baseline verified.",
                "recommended_action": "No action required. Continue automated monitoring.",
                "status": "resolved",
                "timestamp": (now - timedelta(days=1)).isoformat(),
                "resolved_at": (now - timedelta(hours=20)).isoformat(),
            },
        ]
        await alerts_col.insert_many(sample_alerts)

    # Seed maintenance records if empty
    if await maintenance_col.count() == 0:
        sample_maintenance = [
            {
                "id": "mnt-001",
                "machine_id": "mch-comp-03",
                "machine_name": "Rotary Screw Compressor C-301",
                "title": "Emergency Bearing & Cooling Manifold Overhaul",
                "maintenance_type": "Predictive",
                "scheduled_date": (now + timedelta(days=1)).strftime("%Y-%m-%d"),
                "completed_date": None,
                "technician": "Marcus Chen",
                "estimated_cost": 1850.0,
                "notes": "Triggered by XGBoost failure risk >80% and Isolation Forest anomaly.",
                "status": "scheduled",
                "created_at": now.isoformat(),
            },
            {
                "id": "mnt-002",
                "machine_id": "mch-pump-02",
                "machine_name": "Coolant Centrifugal Pump P-204",
                "title": "Impeller Seal & Filter Inspection",
                "maintenance_type": "Preventive",
                "scheduled_date": (now + timedelta(days=3)).strftime("%Y-%m-%d"),
                "completed_date": None,
                "technician": "Sarah Jenkins",
                "estimated_cost": 620.0,
                "notes": "Address elevated discharge pressure before reaching critical threshold.",
                "status": "scheduled",
                "created_at": (now - timedelta(days=1)).isoformat(),
            },
            {
                "id": "mnt-003",
                "machine_id": "mch-cnc-04",
                "machine_name": "5-Axis CNC Milling Center X-500",
                "title": "Spindle Runout Calibration & Lubrication",
                "maintenance_type": "Preventive",
                "scheduled_date": (now - timedelta(days=5)).strftime("%Y-%m-%d"),
                "completed_date": (now - timedelta(days=5)).strftime("%Y-%m-%d"),
                "technician": "Alex Rivera",
                "estimated_cost": 480.0,
                "notes": "Completed with zero anomalies. Vibration reduced by 12%.",
                "status": "completed",
                "created_at": (now - timedelta(days=10)).isoformat(),
            },
            {
                "id": "mnt-004",
                "machine_id": "mch-motor-01",
                "machine_name": "Stator Drive Motor M-101",
                "title": "Thermal Imaging & Winding Insulation Test",
                "maintenance_type": "Inspection",
                "scheduled_date": (now - timedelta(days=12)).strftime("%Y-%m-%d"),
                "completed_date": (now - timedelta(days=12)).strftime("%Y-%m-%d"),
                "technician": "Elena Vance",
                "estimated_cost": 350.0,
                "notes": "Insulation resistance nominal.",
                "status": "completed",
                "created_at": (now - timedelta(days=15)).isoformat(),
            },
        ]
        await maintenance_col.insert_many(sample_maintenance)

