"""Authentication, User Profile, and Subscription Plan API routes."""
from __future__ import annotations

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status

from app.database.connection import db_manager
from app.database.seed import PLAN_LIMITS
from app.models.schemas import TokenResponse, UserLogin, UserProfile, UserRegister, UserUpdate
from app.services.auth_service import (
    create_access_token,
    get_current_user,
    get_optional_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication & SaaS"])


def _to_profile(user: dict) -> UserProfile:
    plan = user.get("plan", "Professional")
    return UserProfile(
        id=user["id"],
        full_name=user["full_name"],
        email=user["email"],
        role=user.get("role", "Reliability Engineer"),
        organization_id=user.get("organization_id", "org-001"),
        organization_name=user.get("organization_name", "TwinSense Workspace"),
        plan=plan,
        machine_limit=user.get("machine_limit", PLAN_LIMITS.get(plan, 25)),
        created_at=user["created_at"],
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister):
    users_col = db_manager.collection("users")
    existing = await users_col.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")

    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": f"usr-{uuid.uuid4().hex[:8]}",
        "full_name": payload.full_name,
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": "Organization Admin",
        "organization_id": f"org-{uuid.uuid4().hex[:8]}",
        "organization_name": payload.organization_name,
        "plan": payload.plan,
        "machine_limit": PLAN_LIMITS[payload.plan],
        "created_at": now,
    }
    await users_col.insert_one(user_doc)
    token = create_access_token(user_doc["id"])
    return TokenResponse(access_token=token, user=_to_profile(user_doc))


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin):
    users_col = db_manager.collection("users")
    user = await users_col.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user["id"])
    return TokenResponse(access_token=token, user=_to_profile(user))


@router.get("/me", response_model=UserProfile)
async def get_me(user: dict = Depends(get_optional_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return _to_profile(user)


@router.put("/profile", response_model=UserProfile)
async def update_profile(payload: UserUpdate, user: dict = Depends(get_optional_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    updates = {}
    if payload.full_name:
        updates["full_name"] = payload.full_name
    if payload.organization_name:
        updates["organization_name"] = payload.organization_name
    if payload.plan:
        updates["plan"] = payload.plan
        updates["machine_limit"] = PLAN_LIMITS[payload.plan]

    if updates:
        await db_manager.collection("users").update_one({"id": user["id"]}, {"$set": updates})
        user.update(updates)
    return _to_profile(user)


@router.get("/plans")
async def get_subscription_plans():
    return {
        "plans": [
            {
                "name": "Starter",
                "price_monthly": 199,
                "machine_limit": 5,
                "features": [
                    "Up to 5 digital twin assets",
                    "Real-time WebSocket telemetry (1s)",
                    "Isolation Forest anomaly alerts",
                    "7-day sensor history retention",
                ],
            },
            {
                "name": "Professional",
                "price_monthly": 699,
                "machine_limit": 25,
                "recommended": True,
                "features": [
                    "Up to 25 digital twin assets",
                    "XGBoost Failure & RUL prediction",
                    "Interactive 3D Digital Twin & What-If Lab",
                    "Preventive maintenance scheduler",
                    "90-day sensor history retention",
                ],
            },
            {
                "name": "Enterprise",
                "price_monthly": 1999,
                "machine_limit": 500,
                "features": [
                    "Up to 500 digital twin assets",
                    "Custom PyTorch LSTM time-series models",
                    "Multi-plant workspace RBAC",
                    "Dedicated OPC-UA / MQTT ingestion bridge",
                    "Unlimited telemetry retention & SLA",
                ],
            },
        ]
    }

