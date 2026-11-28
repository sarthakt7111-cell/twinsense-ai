"""
Remaining Useful Life (RUL) Prediction Module.
Provides:
1. XGBoost / Random Forest tabular baseline regressor.
2. Extensible PyTorch LSTM time-series architecture (TimeSeriesRULNet)
   ready for sliding-window sequence forecasting.
"""
from __future__ import annotations

from typing import Dict
import numpy as np
import torch
import torch.nn as nn
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor


class TimeSeriesRULNet(nn.Module):
    """
    PyTorch LSTM architecture for sequence-based Remaining Useful Life estimation.
    Designed to consume sliding windows of shape (batch, seq_len, num_features).
    """

    def __init__(self, input_dim: int, hidden_dim: int = 64, num_layers: int = 2) -> None:
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=0.15 if num_layers > 1 else 0.0,
        )
        self.head = nn.Sequential(
            nn.Linear(hidden_dim, 32),
            nn.ReLU(),
            nn.Linear(32, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out, _ = self.lstm(x)
        last_hidden = out[:, -1, :]
        return self.head(last_hidden).squeeze(-1)


class RULPredictor:
    def __init__(self, random_state: int = 42) -> None:
        self.xgb_model = XGBRegressor(
            n_estimators=150,
            max_depth=5,
            learning_rate=0.06,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=random_state,
        )
        self.rf_model = RandomForestRegressor(
            n_estimators=80,
            max_depth=10,
            random_state=random_state,
            n_jobs=1,
        )
        self.pytorch_net: TimeSeriesRULNet | None = None
        self.is_trained = False

    def fit(self, X_train: np.ndarray, y_train: np.ndarray) -> None:
        self.xgb_model.fit(X_train, y_train)
        self.rf_model.fit(X_train, y_train)

        # Initialize and lightly train PyTorch TimeSeriesRULNet on single-step sequences
        # so the PyTorch pipeline is active and extensible for multi-step windows.
        torch.manual_seed(42)
        self.pytorch_net = TimeSeriesRULNet(input_dim=X_train.shape[1], hidden_dim=32, num_layers=1)
        optimizer = torch.optim.Adam(self.pytorch_net.parameters(), lr=0.01)
        loss_fn = nn.MSELoss()

        X_seq = torch.tensor(X_train[:1200], dtype=torch.float32).unsqueeze(1)
        y_t = torch.tensor(y_train[:1200], dtype=torch.float32)

        self.pytorch_net.train()
        for _ in range(25):
            optimizer.zero_grad()
            pred = self.pytorch_net(X_seq)
            loss = loss_fn(pred, y_t)
            loss.backward()
            optimizer.step()
        self.pytorch_net.eval()
        self.is_trained = True

    def evaluate(self, X_test: np.ndarray, y_test: np.ndarray) -> Dict[str, float]:
        xgb_pred = np.clip(self.xgb_model.predict(X_test), 0.0, 720.0)
        rf_pred = np.clip(self.rf_model.predict(X_test), 0.0, 720.0)
        blended = 0.7 * xgb_pred + 0.3 * rf_pred
        mae = mean_absolute_error(y_test, blended)
        rmse = float(np.sqrt(mean_squared_error(y_test, blended)))
        r2 = r2_score(y_test, blended)
        return {
            "mae_hours": round(float(mae), 2),
            "rmse_hours": round(float(rmse), 2),
            "r2_score": round(float(r2), 4),
        }

    def predict_single(self, X_scaled: np.ndarray) -> Dict[str, float | str]:
        if not self.is_trained:
            raise RuntimeError("RULPredictor is not trained.")
        xgb_p = float(np.clip(self.xgb_model.predict(X_scaled)[0], 0.0, 720.0))
        rf_p = float(np.clip(self.rf_model.predict(X_scaled)[0], 0.0, 720.0))
        blended = 0.7 * xgb_p + 0.3 * rf_p

        # Also run PyTorch forward pass for architectural parity
        pt_estimate = blended
        if self.pytorch_net is not None:
            with torch.no_grad():
                x_t = torch.tensor(X_scaled, dtype=torch.float32).unsqueeze(1)
                pt_estimate = float(np.clip(self.pytorch_net(x_t).item(), 0.0, 720.0))

        # Predicted failure window based on ensemble spread
        spread = max(8.0, abs(xgb_p - rf_p) * 1.2 + blended * 0.08)
        low_win = max(0.0, blended - spread)
        high_win = min(720.0, blended + spread)

        return {
            "rul_hours": round(blended, 1),
            "rul_days": round(blended / 24.0, 1),
            "xgb_rul_hours": round(xgb_p, 1),
            "rf_rul_hours": round(rf_p, 1),
            "pytorch_lstm_rul_hours": round(pt_estimate, 1),
            "predicted_failure_window": f"{int(round(low_win))}h – {int(round(high_win))}h",
        }

