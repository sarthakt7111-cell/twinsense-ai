"""
Maintenance Recommendation Engine.
Translates ML failure probability, RUL, and Isolation Forest sensor deviations
into actionable industrial maintenance recommendations.
"""
from __future__ import annotations

from typing import Any, Dict, List
from app.ml.data_generator import MACHINE_PROFILES


def generate_recommendations(
    machine_type: str,
    telemetry: Dict[str, float],
    failure_result: Dict[str, Any],
    anomaly_result: Dict[str, Any],
    rul_result: Dict[str, Any],
) -> Dict[str, Any]:
    prof = MACHINE_PROFILES.get(machine_type, MACHINE_PROFILES["Industrial Motor"])
    actions: List[str] = []

    temp = telemetry.get("temperature", 0.0)
    vib = telemetry.get("vibration", 0.0)
    press = telemetry.get("pressure", 0.0)
    rpm = telemetry.get("rpm", 0.0)

    if temp >= prof["temp_crit"]:
        actions.append("CRITICAL: Reduce operating load immediately and inspect cooling manifold, heat exchanger, and lubrication flow.")
    elif temp >= prof["temp_warn"]:
        actions.append("Schedule thermal inspection: check coolant levels, airflow vents, and bearing friction.")

    if vib >= prof["vib_crit"]:
        actions.append("CRITICAL: High vibration detected — inspect rotor/shaft alignment, bearing wear, and mounting bolts.")
    elif vib >= prof["vib_warn"]:
        actions.append("Perform vibration spectrum check and verify shaft balance during next shift.")

    if press >= prof["press_crit"] or press <= prof["press_base"] * 0.45:
        actions.append("CRITICAL: Abnormal pressure regime — inspect relief valves, seals, and intake/discharge lines.")
    elif press >= prof["press_warn"]:
        actions.append("Verify pressure regulator calibration and check for downstream line restrictions.")

    if rpm >= prof["rpm_crit"]:
        actions.append("CRITICAL: Overspeed condition — verify VFD/governor control loop and tachometer feedback.")
    elif rpm >= prof["rpm_warn"]:
        actions.append("Monitor drive speed stability and inspect VFD frequency command.")

    if anomaly_result.get("is_anomaly") and not actions:
        primary = anomaly_result.get("primary_sensor", "sensor")
        actions.append(f"Multivariate anomaly flagged by Isolation Forest (primary driver: {primary}). Run diagnostic sweep.")

    rul_hours = float(rul_result.get("rul_hours", 500.0))
    prob = float(failure_result.get("failure_probability", 0.0))

    if prob >= 0.75 or rul_hours < 48:
        urgency = "Immediate"
        if not actions:
            actions.append("High failure risk predicted by XGBoost model. Plan immediate controlled shutdown and component overhaul.")
    elif prob >= 0.45 or rul_hours < 120:
        urgency = "Within 48 Hours"
        if not actions:
            actions.append("Elevated degradation trend. Schedule preventive maintenance within 48 hours.")
    elif prob >= 0.20 or rul_hours < 240:
        urgency = "Scheduled"
        if not actions:
            actions.append("Minor wear indicators present. Include inspection in next planned maintenance window.")
    else:
        urgency = "Nominal"
        if not actions:
            actions.append("Operating within nominal synthetic baseline parameters. Continue automated monitoring.")

    return {
        "urgency": urgency,
        "recommended_actions": actions,
        "primary_recommendation": actions[0],
    }

