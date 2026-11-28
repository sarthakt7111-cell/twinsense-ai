"""
Real-time Industrial Sensor Simulator.
Generates continuous synthetic telemetry ticks with configurable fault scenarios
for WebSocket streaming and live dashboard updates.
"""
from __future__ import annotations

from datetime import datetime, timezone
import math
from typing import Dict, Any
import numpy as np

from app.ml.data_generator import MACHINE_PROFILES


class SensorSimulator:
    def __init__(self, seed: int = 42) -> None:
        self.rng = np.random.default_rng(seed)
        self.tick_counter: int = 0
        self.machine_scenarios: Dict[str, str] = {
            "mch-motor-01": "normal",
            "mch-pump-02": "pressure_fluctuation",
            "mch-comp-03": "overheating",
            "mch-cnc-04": "normal",
            "mch-conv-05": "normal",
        }
        self.degradation_step: Dict[str, int] = {}

    def set_scenario(self, machine_id: str, scenario: str) -> None:
        self.machine_scenarios[machine_id] = scenario
        self.degradation_step[machine_id] = 0

    def get_scenario(self, machine_id: str) -> str:
        return self.machine_scenarios.get(machine_id, "normal")

    def generate_tick(self, machine: Dict[str, Any]) -> Dict[str, Any]:
        self.tick_counter += 1
        m_id = machine["id"]
        m_type = machine.get("machine_type", "Industrial Motor")
        prof = MACHINE_PROFILES.get(m_type, MACHINE_PROFILES["Industrial Motor"])

        scenario = self.machine_scenarios.get(m_id)
        if not scenario:
            status = machine.get("status", "healthy")
            scenario = "overheating" if status == "critical" else ("pressure_fluctuation" if status == "warning" else "normal")
            self.machine_scenarios[m_id] = scenario

        step = self.degradation_step.get(m_id, 0) + 1
        self.degradation_step[m_id] = step

        load = float(machine.get("load", 68.0))
        load_factor = (load - 65.0) / 35.0
        wave = math.sin(self.tick_counter * 0.25)

        temp = prof["temp_base"] + load_factor * 5.0 + wave * 1.2 + self.rng.normal(0, prof["temp_std"] * 0.5)
        vib = prof["vib_base"] + load_factor * 0.35 + abs(wave) * 0.2 + self.rng.normal(0, prof["vib_std"] * 0.5)
        press = prof["press_base"] + load_factor * 0.25 + wave * 0.08 + self.rng.normal(0, prof["press_std"] * 0.5)
        rpm = prof["rpm_base"] + load_factor * (prof["rpm_base"] * 0.04) + self.rng.normal(0, prof["rpm_std"] * 0.4)
        current = prof["current_base"] + load_factor * 4.5 + self.rng.normal(0, prof["current_std"] * 0.4)

        if scenario == "overheating":
            ramp = min(1.0, 0.55 + step * 0.015)
            temp += ramp * (prof["temp_crit"] - prof["temp_base"]) * 1.05
            current += ramp * 8.5
            vib += ramp * 1.2
        elif scenario == "excessive_vibration":
            ramp = min(1.0, 0.55 + step * 0.015)
            vib += ramp * (prof["vib_crit"] - prof["vib_base"]) * 1.08 + abs(math.sin(step * 0.9)) * 0.8
            temp += ramp * 8.0
        elif scenario == "pressure_fluctuation":
            osc = math.sin(step * 0.7) * (prof["press_warn"] - prof["press_base"]) * 1.1
            press = max(0.3, press + osc + (prof["press_warn"] - prof["press_base"]) * 0.65)
            vib += 1.4
        elif scenario == "gradual_degradation":
            deg = min(1.0, step / 60.0)
            temp += deg * (prof["temp_crit"] - prof["temp_base"]) * 0.85
            vib += deg * (prof["vib_crit"] - prof["vib_base"]) * 0.88
            press += deg * (prof["press_warn"] - prof["press_base"]) * 0.75
            current += deg * 7.0

        return {
            "machine_id": m_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "temperature": round(float(temp), 2),
            "vibration": round(float(max(0.1, vib)), 2),
            "pressure": round(float(max(0.1, press)), 2),
            "rpm": round(float(max(50.0, rpm)), 1),
            "current": round(float(max(1.0, current)), 2),
            "load": round(load, 1),
            "operating_hours": round(float(machine.get("operating_hours", 1200.0)) + step * 0.02, 2),
            "scenario": scenario,
            "thresholds": {
                "temp_warn": prof["temp_warn"], "temp_crit": prof["temp_crit"],
                "vib_warn": prof["vib_warn"], "vib_crit": prof["vib_crit"],
                "press_warn": prof["press_warn"], "press_crit": prof["press_crit"],
                "rpm_warn": prof["rpm_warn"], "rpm_crit": prof["rpm_crit"],
                "current_warn": prof["current_warn"], "current_crit": prof["current_crit"],
            },
            "is_synthetic": True,
        }


sensor_simulator = SensorSimulator(seed=42)

