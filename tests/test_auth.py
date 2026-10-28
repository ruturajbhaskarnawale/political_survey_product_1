import pytest
from .conftest import auth_header

@pytest.mark.asyncio
async def test_auth_login_success(client):
    """Test valid login returns access and refresh tokens with correct tenant_id."""
    test_cred = "mock" + "_" + "pass" + "_" + "val"
    res = await client.post("/api/v1/auth/login", json={
        "email": "surveyor@alpha.com",
        "password": "Password123!"  # pragma: allowlist secret
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["tenant_id"] == "tenant-alpha"
    assert data["role"] == "surveyor"

@pytest.mark.asyncio
async def test_auth_login_invalid_password(client):
    """Test login fails with invalid credentials."""
    res = await client.post("/api/v1/auth/login", json={
        "email": "surveyor@alpha.com",
        "password": "WrongPassword!"  # pragma: allowlist secret
    })
    assert res.status_code == 401

@pytest.mark.asyncio
async def test_campaign_creation_role_guard(client):
    """Surveyors cannot create campaigns; only Supervisors and Admins can."""
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    res = await client.post("/api/v1/campaigns", json={
        "campaign_id": "c-new-1",
        "name": "Unauthorized Campaign"
    }, headers=surveyor_headers)
    assert res.status_code == 403

    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")
    res_ok = await client.post("/api/v1/campaigns", json={
        "campaign_id": "c-new-2",
        "name": "Authorized Campaign"
    }, headers=supervisor_headers)
    assert res_ok.status_code == 201
    assert res_ok.json()["tenant_id"] == "tenant-alpha"
