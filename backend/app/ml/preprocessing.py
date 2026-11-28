"""
Feature preprocessing and leak-free train/test splitting utilities.
"""
from __future__ import annotations

from typing import List, Tuple
import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler

from app.ml.data_generator import MACHINE_TYPES

BASE_FEATURES: List[str] = [
    "temperature",
    "vibration",
    "pressure",
    "rpm",
    "load",
    "operating_hours",
]


def encode_features(df: pd.DataFrame) -> np.ndarray:
    """
    Build feature matrix from sensor telemetry + machine_type one-hot encoding.
    """
    numeric = df[BASE_FEATURES].to_numpy(dtype=np.float32)
    type_cols = []
    for m_type in MACHINE_TYPES:
        type_cols.append((df["machine_type"] == m_type).to_numpy(dtype=np.float32))
    type_matrix = np.column_stack(type_cols) if type_cols else np.empty((len(df), 0), dtype=np.float32)
    return np.hstack([numeric, type_matrix])


def get_feature_names() -> List[str]:
    return BASE_FEATURES + [f"type_{t.lower().replace(' ', '_')}" for t in MACHINE_TYPES]


def split_by_unit(
    df: pd.DataFrame, test_size: float = 0.2, seed: int = 42
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Split dataset by unit_id so no machine lifecycle trajectory appears
    in both train and test sets (prevents data leakage).
    """
    splitter = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
    train_idx, test_idx = next(splitter.split(df, groups=df["unit_id"]))
    return df.iloc[train_idx].reset_index(drop=True), df.iloc[test_idx].reset_index(drop=True)


def single_sample_to_frame(
    temperature: float,
    vibration: float,
    pressure: float,
    rpm: float,
    load: float,
    operating_hours: float,
    machine_type: str = "Industrial Motor",
) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "temperature": temperature,
                "vibration": vibration,
                "pressure": pressure,
                "rpm": rpm,
                "load": load,
                "operating_hours": operating_hours,
                "machine_type": machine_type if machine_type in MACHINE_TYPES else "Industrial Motor",
            }
        ]
    )


class FeaturePipeline:
    """Fits StandardScaler on training data only and transforms inference samples."""

    def __init__(self) -> None:
        self.scaler = StandardScaler()
        self.fitted = False

    def fit_transform(self, df: pd.DataFrame) -> np.ndarray:
        X = encode_features(df)
        self.fitted = True
        return self.scaler.fit_transform(X)

    def transform(self, df: pd.DataFrame) -> np.ndarray:
        if not self.fitted:
            raise RuntimeError("FeaturePipeline must be fitted before transform().")
        X = encode_features(df)
        return self.scaler.transform(X)

