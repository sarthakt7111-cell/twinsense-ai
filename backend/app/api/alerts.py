"""Alerts & Notifications API routes."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from app.database.connection import db_manager

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


@router.get("")
async def list_alerts(
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
):
    alerts = await db_manager.collection("alerts").find_all(sort_key="timestamp", descending=True)
    filtered = []
    for a in alerts:
        if severity and severity != "All" and a.get("severity") != severity:
            continue
        if status and status != "All" and a.get("status") != status:
            continue
        filtered.append(a)
    return {"alerts": filtered, "total": len(filtered)}


@router.put("/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str):
    alerts_col = db_manager.collection("alerts")
    alert = await alerts_col.find_one({"id": alert_id})
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    await alerts_col.update_one({"id": alert_id}, {"$set": {"status": "acknowledged"}})
    alert["status"] = "acknowledged"
    return alert


@router.put("/{alert_id}/resolve")
async def resolve_alert(alert_id: str):
    alerts_col = db_manager.collection("alerts")
    alert = await alerts_col.find_one({"id": alert_id})
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    now = datetime.now(timezone.utc).isoformat()
    await alerts_col.update_one({"id": alert_id}, {"$set": {"status": "resolved", "resolved_at": now}})
    alert["status"] = "resolved"
    alert["resolved_at"] = now
    return alert

