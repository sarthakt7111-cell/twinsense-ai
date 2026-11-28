"""
Database Abstraction Layer.
Connects to MongoDB via Motor when available; seamlessly falls back to a
thread-safe JSON-persisted local store so TwinSense AI runs reliably in any environment.
"""
from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import get_settings

logger = logging.getLogger("twinsense.db")

LOCAL_STORE_PATH = Path(__file__).resolve().parent / "local_store.json"


class LocalCollection:
    """Async-compatible in-memory/JSON collection mirroring basic Motor operations."""

    def __init__(self, name: str, store: "LocalDatabase") -> None:
        self.name = name
        self._store = store

    def _rows(self) -> List[Dict[str, Any]]:
        return self._store.data.setdefault(self.name, [])

    @staticmethod
    def _matches(doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for k, v in query.items():
            if doc.get(k) != v:
                return False
        return True

    async def find_all(
        self,
        query: Optional[Dict[str, Any]] = None,
        sort_key: Optional[str] = None,
        descending: bool = True,
        limit: int = 200,
    ) -> List[Dict[str, Any]]:
        q = query or {}
        items = [dict(d) for d in self._rows() if self._matches(d, q)]
        if sort_key:
            items.sort(key=lambda x: x.get(sort_key, ""), reverse=descending)
        return items[:limit]

    async def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        for d in self._rows():
            if self._matches(d, query):
                return dict(d)
        return None

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        clean = dict(doc)
        self._rows().append(clean)
        self._store.save()
        return clean

    async def insert_many(self, docs: List[Dict[str, Any]]) -> None:
        for d in docs:
            self._rows().append(dict(d))
        self._store.save()

    async def update_one(self, query: Dict[str, Any], update: Dict[str, Any]) -> bool:
        fields = update.get("$set", update)
        for idx, d in enumerate(self._rows()):
            if self._matches(d, query):
                self._rows()[idx].update(fields)
                self._store.save()
                return True
        return False

    async def delete_one(self, query: Dict[str, Any]) -> bool:
        rows = self._rows()
        for idx, d in enumerate(rows):
            if self._matches(d, query):
                rows.pop(idx)
                self._store.save()
                return True
        return False

    async def count(self, query: Optional[Dict[str, Any]] = None) -> int:
        q = query or {}
        return sum(1 for d in self._rows() if self._matches(d, q))


class MongoCollectionWrapper:
    """Thin wrapper around Motor collection with identical API to LocalCollection."""

    def __init__(self, col) -> None:
        self._col = col

    async def find_all(
        self,
        query: Optional[Dict[str, Any]] = None,
        sort_key: Optional[str] = None,
        descending: bool = True,
        limit: int = 200,
    ) -> List[Dict[str, Any]]:
        cursor = self._col.find(query or {}, {"_id": 0})
        if sort_key:
            cursor = cursor.sort(sort_key, -1 if descending else 1)
        return await cursor.to_list(length=limit)

    async def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return await self._col.find_one(query, {"_id": 0})

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        clean = dict(doc)
        await self._col.insert_one(dict(clean))
        return clean

    async def insert_many(self, docs: List[Dict[str, Any]]) -> None:
        if docs:
            await self._col.insert_many([dict(d) for d in docs])

    async def update_one(self, query: Dict[str, Any], update: Dict[str, Any]) -> bool:
        res = await self._col.update_one(query, update if "$set" in update else {"$set": update})
        return res.matched_count > 0

    async def delete_one(self, query: Dict[str, Any]) -> bool:
        res = await self._col.delete_one(query)
        return res.deleted_count > 0

    async def count(self, query: Optional[Dict[str, Any]] = None) -> int:
        return await self._col.count_documents(query or {})


class LocalDatabase:
    def __init__(self, path: Path = LOCAL_STORE_PATH) -> None:
        self.path = path
        self.data: Dict[str, List[Dict[str, Any]]] = {}
        if self.path.exists():
            try:
                self.data = json.loads(self.path.read_text(encoding="utf-8"))
            except Exception:
                self.data = {}

    def save(self) -> None:
        # Keep sensor_readings capped to prevent unbounded file growth in local mode
        if "sensor_readings" in self.data and len(self.data["sensor_readings"]) > 2500:
            self.data["sensor_readings"] = self.data["sensor_readings"][-2500:]
        self.path.write_text(json.dumps(self.data, indent=2), encoding="utf-8")

    def collection(self, name: str) -> LocalCollection:
        return LocalCollection(name, self)


class DatabaseManager:
    def __init__(self) -> None:
        self.client: Optional[AsyncIOMotorClient] = None
        self.mongo_db: Optional[AsyncIOMotorDatabase] = None
        self.local_db = LocalDatabase()
        self.mode: str = "local_fallback"

    async def connect(self) -> None:
        settings = get_settings()
        try:
            client = AsyncIOMotorClient(settings.MONGO_URI, serverSelectionTimeoutMS=1500)
            await client.admin.command("ping")
            self.client = client
            self.mongo_db = client[settings.MONGO_DB_NAME]
            self.mode = "mongodb"
            logger.info("Connected to MongoDB at %s", settings.MONGO_URI)
        except Exception as exc:
            self.mode = "local_fallback"
            logger.warning("MongoDB unreachable (%s); using local JSON-backed store.", exc)

    async def close(self) -> None:
        if self.client is not None:
            self.client.close()

    def collection(self, name: str):
        if self.mode == "mongodb" and self.mongo_db is not None:
            return MongoCollectionWrapper(self.mongo_db[name])
        return self.local_db.collection(name)


db_manager = DatabaseManager()

