"""Pydantic schemas for TwinSense AI REST & WebSocket APIs."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & SaaS ---
class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    organization_name: str = Field(default="Apex Manufacturing", min_length=2, max_length=100)
    plan: Literal["Starter", "Professional", "Enterprise"] = "Professional"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserProfile(BaseModel):
    id: str
    full_name: str
    email: str
    role: str
    organization_id: str
    organization_name: str
    plan: Literal["Starter", "Professional", "Enterprise"]
    machine_limit: int
    created_at: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    organization_name: Optional[str] = None
    plan: Optional[Literal["Starter", "Professional", "Enterprise"]] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


# --- Machines ---
MachineCategory = Literal[
    "Industrial Motor",
    "Centrifugal Pump",
    "Industrial Compressor",
    "CNC Machine",
    "Conveyor System",
]
MachineStatus = Literal["healthy", "warning", "critical"]


class MachineCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    machine_type: MachineCategory
    location: str = Field(..., min_length=2, max_length=120)
    serial_number: str = Field(default="TS-AUTO-001", max_length=60)
    operating_hours: float = Field(default=1200.0, ge=0.0)
    load: float = Field(default=68.0, ge=0.0, le=100.0)
    description: str = Field(default="", max_length=500)


class MachineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    machine_type: Optional[MachineCategory] = None
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    serial_number: Optional[str] = None
    operating_hours: Optional[float] = Field(default=None, ge=0.0)
    load: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    status: Optional[MachineStatus] = None
    description: Optional[str] = None


class SensorSnapshot(BaseModel):
    machine_id: str
    timestamp: str
    temperature: float
    vibration: float
    pressure: float
    rpm: float
    current: float
    load: float
    operating_hours: float
    scenario: str = "normal"
    is_synthetic: bool = True


class MachineOut(BaseModel):
    id: str
    name: str
    machine_type: str
    location: str
    serial_number: str
    status: str
    health_score: float
    failure_probability: float
    rul_hours: float
    operating_hours: float
    load: float
    description: str
    latest_sensors: Optional[SensorSnapshot] = None
    created_at: str


# --- ML Prediction & Simulation ---
class TelemetryInput(BaseModel):
    machine_id: Optional[str] = None
    machine_type: MachineCategory = "Industrial Motor"
    temperature: float = Field(..., ge=-20.0, le=300.0)
    vibration: float = Field(..., ge=0.0, le=50.0)
    pressure: float = Field(..., ge=0.0, le=50.0)
    rpm: float = Field(..., ge=0.0, le=20000.0)
    load: float = Field(default=70.0, ge=0.0, le=100.0)
    operating_hours: float = Field(default=1500.0, ge=0.0)


class SimulationRequest(BaseModel):
    machine_id: str
    temperature: float = Field(..., ge=-20.0, le=300.0)
    vibration: float = Field(..., ge=0.0, le=50.0)
    pressure: float = Field(..., ge=0.0, le=50.0)
    rpm: float = Field(..., ge=0.0, le=20000.0)
    load: float = Field(default=70.0, ge=0.0, le=100.0)
    operating_hours: Optional[float] = None


# --- Alerts ---
class AlertOut(BaseModel):
    id: str
    machine_id: str
    machine_name: str
    severity: Literal["normal", "warning", "critical"]
    sensor: str
    value: float
    threshold: float
    unit: str
    message: str
    recommended_action: str
    status: Literal["active", "acknowledged", "resolved"]
    timestamp: str
    resolved_at: Optional[str] = None


# --- Maintenance ---
class MaintenanceCreate(BaseModel):
    machine_id: str
    title: str = Field(..., min_length=2, max_length=150)
    maintenance_type: Literal["Preventive", "Corrective", "Predictive", "Inspection"] = "Predictive"
    scheduled_date: str
    technician: str = Field(default="Alex Rivera", max_length=100)
    estimated_cost: float = Field(default=450.0, ge=0.0)
    notes: str = Field(default="", max_length=500)
    status: Literal["scheduled", "in_progress", "completed"] = "scheduled"


class MaintenanceOut(BaseModel):
    id: str
    machine_id: str
    machine_name: str
    title: str
    maintenance_type: str
    scheduled_date: str
    completed_date: Optional[str] = None
    technician: str
    estimated_cost: float
    notes: str
    status: str
    created_at: str

