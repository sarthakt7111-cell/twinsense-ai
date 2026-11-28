# Synthetic Industrial Telemetry Datasets

TwinSense AI uses a deterministic synthetic dataset generator (`backend/app/ml/data_generator.py`, `RANDOM_SEED=42`) to produce realistic multi-sensor run-to-failure and healthy/faulty trajectories across 5 industrial machine categories:

1. **Industrial Motor** (Primary reference asset)
2. **Centrifugal Pump**
3. **Industrial Compressor**
4. **CNC Machine**
5. **Conveyor System**

## Generated Scenarios
- `normal`: Baseline nominal operation with load-correlated variance
- `gradual_degradation`: Progressive thermal, vibration, and current drift with declining RUL
- `overheating`: Thermal runaway fault onset
- `excessive_vibration`: High-frequency bearing/shaft vibration fault onset
- `pressure_fluctuation`: Oscillatory pressure spikes and flow instability

All synthetic streams and predictions are clearly labeled in both API responses (`is_synthetic: true`) and the frontend UI.

