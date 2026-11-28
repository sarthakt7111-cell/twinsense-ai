"""
Synthetic Industrial Telemetry Data Generator.
Generates reproducible, realistic multi-sensor time-series trajectories for
5 industrial machine categories under normal, degrading, and fault scenarios.
Clearly marked as synthetic training/simulation data.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

MACHINE_PROFILES = {
    "Industrial Motor": {
        "temp_base": 62.0, "temp_std": 2.5, "temp_warn": 82.0, "temp_crit": 95.0,
        "vib_base": 2.1, "vib_std": 0.35, "vib_warn": 5.5, "vib_crit": 8.0,
        "press_base": 1.2, "press_std": 0.1, "press_warn": 2.0, "press_crit": 2.5,
        "rpm_base": 1750.0, "rpm_std": 25.0, "rpm_warn": 1950.0, "rpm_crit": 2100.0,
        "current_base": 28.0, "current_std": 1.5, "current_warn": 38.0, "current_crit": 45.0,
    },
    "Centrifugal Pump": {
        "temp_base": 54.0, "temp_std": 2.0, "temp_warn": 75.0, "temp_crit": 88.0,
        "vib_base": 2.6, "vib_std": 0.4, "vib_warn": 6.0, "vib_crit": 8.5,
        "press_base": 6.8, "press_std": 0.35, "press_warn": 9.0, "press_crit": 10.5,
        "rpm_base": 2900.0, "rpm_std": 40.0, "rpm_warn": 3250.0, "rpm_crit": 3500.0,
        "current_base": 22.0, "current_std": 1.2, "current_warn": 31.0, "current_crit": 37.0,
    },
    "Industrial Compressor": {
        "temp_base": 74.0, "temp_std": 3.0, "temp_warn": 95.0, "temp_crit": 110.0,
        "vib_base": 3.0, "vib_std": 0.45, "vib_warn": 6.5, "vib_crit": 9.2,
        "press_base": 8.5, "press_std": 0.4, "press_warn": 11.0, "press_crit": 12.8,
        "rpm_base": 1480.0, "rpm_std": 30.0, "rpm_warn": 1700.0, "rpm_crit": 1850.0,
        "current_base": 44.0, "current_std": 2.0, "current_warn": 58.0, "current_crit": 68.0,
    },
    "CNC Machine": {
        "temp_base": 48.0, "temp_std": 2.0, "temp_warn": 68.0, "temp_crit": 80.0,
        "vib_base": 1.4, "vib_std": 0.25, "vib_warn": 3.8, "vib_crit": 5.5,
        "press_base": 5.2, "press_std": 0.25, "press_warn": 7.0, "press_crit": 8.2,
        "rpm_base": 4200.0, "rpm_std": 120.0, "rpm_warn": 5000.0, "rpm_crit": 5600.0,
        "current_base": 18.0, "current_std": 1.0, "current_warn": 26.0, "current_crit": 32.0,
    },
    "Conveyor System": {
        "temp_base": 44.0, "temp_std": 1.8, "temp_warn": 64.0, "temp_crit": 76.0,
        "vib_base": 1.9, "vib_std": 0.3, "vib_warn": 4.8, "vib_crit": 7.0,
        "press_base": 2.4, "press_std": 0.15, "press_warn": 3.6, "press_crit": 4.5,
        "rpm_base": 620.0, "rpm_std": 15.0, "rpm_warn": 740.0, "rpm_crit": 820.0,
        "current_base": 14.0, "current_std": 0.8, "current_warn": 21.0, "current_crit": 26.0,
    },
}

MACHINE_TYPES = list(MACHINE_PROFILES.keys())


def generate_synthetic_dataset(
    n_units: int = 120,
    steps_per_unit: int = 80,
    seed: int = 42,
) -> pd.DataFrame:
    """
    Generate synthetic run-to-failure and healthy/faulty trajectories.
    Each unit_id represents an independent machine lifecycle so train/test
    splits can be grouped by unit_id to prevent temporal data leakage.
    """
    rng = np.random.default_rng(seed)
    records = []

    for unit_id in range(n_units):
        m_type = MACHINE_TYPES[unit_id % len(MACHINE_TYPES)]
        prof = MACHINE_PROFILES[m_type]

        # Assign scenario type for this unit
        scenario_roll = rng.random()
        if scenario_roll < 0.35:
            scenario = "normal"
        elif scenario_roll < 0.70:
            scenario = "gradual_degradation"
        elif scenario_roll < 0.82:
            scenario = "overheating"
        elif scenario_roll < 0.92:
            scenario = "excessive_vibration"
        else:
            scenario = "pressure_fluctuation"

        max_rul = float(rng.integers(450, 720))
        base_hours = float(rng.integers(200, 3500))
        fault_onset = int(steps_per_unit * rng.uniform(0.45, 0.75))

        for step in range(steps_per_unit):
            progress = step / max(1, steps_per_unit - 1)
            load = float(np.clip(rng.normal(68.0, 12.0), 25.0, 100.0))
            load_factor = (load - 65.0) / 35.0
            operating_hours = base_hours + step * (max_rul / steps_per_unit)

            # Baseline sensor values
            temp = prof["temp_base"] + load_factor * 6.0 + rng.normal(0, prof["temp_std"])
            vib = prof["vib_base"] + load_factor * 0.4 + rng.normal(0, prof["vib_std"])
            press = prof["press_base"] + load_factor * 0.3 + rng.normal(0, prof["press_std"])
            rpm = prof["rpm_base"] + load_factor * (prof["rpm_base"] * 0.05) + rng.normal(0, prof["rpm_std"])
            current = prof["current_base"] + load_factor * 5.0 + rng.normal(0, prof["current_std"])

            is_anomaly = 0
            if scenario == "normal":
                rul = max_rul * (1.0 - 0.35 * progress) + rng.normal(0, 10.0)
            elif scenario == "gradual_degradation":
                deg = max(0.0, (progress - 0.25) / 0.75) ** 1.6
                temp += deg * (prof["temp_crit"] - prof["temp_base"]) * 0.85
                vib += deg * (prof["vib_crit"] - prof["vib_base"]) * 0.90
                press += deg * (prof["press_warn"] - prof["press_base"]) * 0.65
                current += deg * (prof["current_warn"] - prof["current_base"]) * 0.80
                rul = max_rul * (1.0 - progress) * 0.75
                if deg > 0.55:
                    is_anomaly = 1
            elif scenario == "overheating":
                if step >= fault_onset:
                    sev = (step - fault_onset) / max(1, steps_per_unit - fault_onset)
                    temp += 18.0 + sev * 26.0 + rng.normal(0, 2.0)
                    current += 6.0 + sev * 8.0
                    rul = max(4.0, (1.0 - sev) * 95.0)
                    is_anomaly = 1
                else:
                    rul = max_rul * (1.0 - 0.5 * progress)
            elif scenario == "excessive_vibration":
                if step >= fault_onset:
                    sev = (step - fault_onset) / max(1, steps_per_unit - fault_onset)
                    vib += 3.5 + sev * 5.2 + rng.normal(0, 0.5)
                    temp += 6.0 + sev * 10.0
                    rul = max(6.0, (1.0 - sev) * 110.0)
                    is_anomaly = 1
                else:
                    rul = max_rul * (1.0 - 0.5 * progress)
            else:  # pressure_fluctuation
                if step >= fault_onset:
                    sev = (step - fault_onset) / max(1, steps_per_unit - fault_onset)
                    spike = rng.choice([-1.0, 1.0]) * (1.8 + sev * 2.4)
                    press = max(0.2, press + spike)
                    vib += 1.2 + sev * 2.0
                    rul = max(8.0, (1.0 - sev) * 120.0)
                    is_anomaly = 1
                else:
                    rul = max_rul * (1.0 - 0.5 * progress)

            rul = float(np.clip(rul, 0.0, 720.0))
            failure_imminent = int(
                rul < 72.0
                or temp >= prof["temp_crit"]
                or vib >= prof["vib_crit"]
                or press >= prof["press_crit"]
            )

            records.append(
                {
                    "unit_id": unit_id,
                    "step": step,
                    "machine_type": m_type,
                    "scenario": scenario,
                    "temperature": round(float(temp), 2),
                    "vibration": round(float(max(0.1, vib)), 2),
                    "pressure": round(float(max(0.1, press)), 2),
                    "rpm": round(float(max(50.0, rpm)), 1),
                    "load": round(float(load), 1),
                    "operating_hours": round(float(operating_hours), 1),
                    "current": round(float(max(1.0, current)), 2),
                    "rul_hours": round(rul, 1),
                    "failure_imminent": failure_imminent,
                    "is_anomaly": is_anomaly,
                }
            )

    return pd.DataFrame(records)

