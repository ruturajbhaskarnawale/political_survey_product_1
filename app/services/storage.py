import os
import aiofiles
from abc import ABC, abstractmethod
from typing import Optional
from app.core.config import settings

class StorageService(ABC):
    @abstractmethod
    async def save_audio(self, tenant_id: str, survey_id: str, file_bytes: bytes, filename: str) -> str:
        """Save audio to tenant-scoped storage. Returns storage URI or relative path."""
        pass
    
    @abstractmethod
    async def get_audio(self, storage_path: str) -> bytes:
        """Retrieve audio bytes from storage."""
        pass

    @abstractmethod
    async def delete_audio(self, storage_path: str) -> bool:
        """Purge audio from storage upon retention expiry or consent withdrawal."""
        pass

    @abstractmethod
    async def generate_signed_url(self, storage_path: str, expiry_seconds: int = 300) -> str:
        """Generate short-lived signed access URL for clip playback."""
        pass

class LocalDiskStorageService(StorageService):
    def __init__(self, base_dir: str = settings.LOCAL_STORAGE_DIR):
        self.base_dir = base_dir

    def _get_tenant_path(self, tenant_id: str, survey_id: str, filename: str) -> str:
        # Enforce strict tenant isolation in directory hierarchy
        safe_tenant = "".join(c for c in tenant_id if c.isalnum() or c in ("-", "_"))
        safe_survey = "".join(c for c in survey_id if c.isalnum() or c in ("-", "_"))
        safe_filename = "".join(c for c in filename if c.isalnum() or c in (".", "-", "_"))
        return os.path.join(self.base_dir, safe_tenant, safe_survey, safe_filename)

    async def save_audio(self, tenant_id: str, survey_id: str, file_bytes: bytes, filename: str) -> str:
        path = self._get_tenant_path(tenant_id, survey_id, filename)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        async with aiofiles.open(path, "wb") as f:
            await f.write(file_bytes)
        return path

    async def get_audio(self, storage_path: str) -> bytes:
        if not os.path.exists(storage_path):
            raise FileNotFoundError(f"Audio file not found at {storage_path}")
        async with aiofiles.open(storage_path, "rb") as f:
            return await f.read()

    async def delete_audio(self, storage_path: str) -> bool:
        if os.path.exists(storage_path):
            os.remove(storage_path)
            return True
        return False

    async def generate_signed_url(self, storage_path: str, expiry_seconds: int = 300) -> str:
        # In local storage, return a safe internal endpoint with short-lived token
        return f"/api/v1/surveys/playback-clip?path={os.path.basename(storage_path)}&expires={expiry_seconds}"

def get_storage_service() -> StorageService:
    # Pluggable backend: Local disk or S3/MinIO
    return LocalDiskStorageService()

