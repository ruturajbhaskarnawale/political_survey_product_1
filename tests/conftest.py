import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
import os
import uuid
import hashlib
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.core.database import Base, get_db
from app.core.security import hash_password, create_access_token
from app.models.entities import Tenant, User, UserRole, Campaign, SurveyState
from app.main import app

# Test SQLite async in-memory database
TEST_DB_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(TEST_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(bind=test_engine, class_=AsyncSession, expire_on_commit=False)

@pytest_asyncio.fixture(scope="function")
async def db_session():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async with TestSessionLocal() as session:
        # Seed Tenant A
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
            hashed_password=hash_password("Password123!"), # pragma: allowlist secret
            full_name="Alpha Supervisor",
            role=UserRole.SUPERVISOR
        )
        user_admin_a = User(
            user_id="user-admin-a",
            tenant_id="tenant-alpha",
            email="admin@alpha.com",
            hashed_password=hash_password("Password123!"), # pragma: allowlist secret
            full_name="Alpha Admin",
            role=UserRole.ADMIN
        )
        campaign_a = Campaign(
            campaign_id="camp-alpha-1",
            tenant_id="tenant-alpha",
            name="Alpha Ward 10 Survey"
        )

        # Seed Tenant B (Adversary / Competitor)
        tenant_b = Tenant(tenant_id="tenant-beta", name="Beta Research Org")
        user_surveyor_b = User(
            user_id="user-surveyor-b",
            tenant_id="tenant-beta",
            email="surveyor@beta.com",
            hashed_password=hash_password("Password123!"),
            full_name="Beta Surveyor",
            role=UserRole.SURVEYOR
        )
        campaign_b = Campaign(
            campaign_id="camp-beta-1",
            tenant_id="tenant-beta",
            name="Beta Election Poll"
        )

        session.add_all([tenant_a, user_surveyor_a, user_supervisor_a, user_admin_a, campaign_a,
                         tenant_b, user_surveyor_b, campaign_b])
        await session.commit()
        yield session

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest_asyncio.fixture(scope="function")
async def client(db_session):
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()

def auth_header(user_id: str, tenant_id: str, role: str, email: str) -> dict:
    token = create_access_token({
        "sub": user_id,
        "tenant_id": tenant_id,
        "role": role,
        "email": email
    })
    return {"Authorization": f"Bearer {token}"}

