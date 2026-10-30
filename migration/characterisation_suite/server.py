import os
import sys

# Set test database URL before importing app to ensure lifespan engine connects cleanly
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./migration/characterisation_suite/char_dev.db"
sys.path.insert(0, os.path.abspath("backend"))

import uvicorn
from app.main import app
from app.core.database import get_db, Base
from app.core.security import hash_password
from app.models.entities import Tenant, User, UserRole, Campaign
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

# Isolated test engine for deterministic characterisation test execution
CHAR_DB_URL = "sqlite+aiosqlite:///./migration/characterisation_suite/char_dev.db"
test_engine = create_async_engine(CHAR_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(bind=test_engine, class_=AsyncSession, expire_on_commit=False)

async def override_get_db():
    async with TestSessionLocal() as session:
        yield session

app.dependency_overrides[get_db] = override_get_db

async def seed_characterisation_data():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with TestSessionLocal() as session:
        tenant_a = Tenant(tenant_id="tenant-alpha", name="Alpha Polling Agency")
        user_surveyor_a = User(
            user_id="user-surveyor-a",
            tenant_id="tenant-alpha",
            email="surveyor@alpha.com",
            hashed_password=hash_password("Password123!"),
            full_name="Alpha Surveyor",
            role=UserRole.SURVEYOR
        )
        user_supervisor_a = User(
            user_id="user-supervisor-a",
            tenant_id="tenant-alpha",
            email="supervisor@alpha.com",
            hashed_password=hash_password("Password123!"),
            full_name="Alpha Supervisor",
            role=UserRole.SUPERVISOR
        )
        campaign_a = Campaign(
            campaign_id="camp-alpha-1",
            tenant_id="tenant-alpha",
            name="Alpha Ward 10 Survey"
        )

        tenant_b = Tenant(tenant_id="tenant-beta", name="Beta Research Org")
        user_surveyor_b = User(
            user_id="user-surveyor-b",
            tenant_id="tenant-beta",
            email="surveyor@beta.com",
            hashed_password=hash_password("Password123!"),
            full_name="Beta Surveyor",
            role=UserRole.SURVEYOR
        )

        session.add_all([tenant_a, user_surveyor_a, user_supervisor_a, campaign_a, tenant_b, user_surveyor_b])
        await session.commit()
    print("[*] Seeded characterisation database with tenant-alpha and tenant-beta.")

if __name__ == "__main__":
    import asyncio
    asyncio.run(seed_characterisation_data())
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")
