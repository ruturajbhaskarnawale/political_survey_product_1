from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import timedelta
import uuid

from app.core.database import get_db
from app.core.security import verify_password, create_access_token, create_refresh_token, decode_token
from app.core.config import settings
from app.models.entities import User, AccessLog, utc_now
from app.schemas.dtos import LoginRequest, RefreshTokenRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    # Look up user across tenants by email
    stmt = select(User).where(User.email == req.email, User.is_active == True)
    res = await db.execute(stmt)
    user = res.scalars().first()
    
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    token_payload = {
        "sub": user.user_id,
        "tenant_id": user.tenant_id,
        "role": user.role.value,
        "email": user.email
    }
    
    access_token = create_access_token(token_payload)
    refresh_token = create_refresh_token(token_payload)
    
    # Audit log login event
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=user.tenant_id,
        user_id=user.user_id,
        resource_type="auth",
        resource_id=user.user_id,
        action="login",
        reason="User successfully authenticated"
    )
    db.add(log)
    await db.commit()
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        role=user.role,
        tenant_id=user.tenant_id,
        user_id=user.user_id
    )

@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(req: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    try:
        payload = decode_token(req.refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type: expected refresh token")
        
        user_id = payload.get("sub")
        tenant_id = payload.get("tenant_id")
        
        stmt = select(User).where(User.user_id == user_id, User.tenant_id == tenant_id, User.is_active == True)
        res = await db.execute(stmt)
        user = res.scalars().first()
        if not user:
            raise HTTPException(status_code=401, detail="User account not found or disabled")
            
        token_payload = {
            "sub": user.user_id,
            "tenant_id": user.tenant_id,
            "role": user.role.value,
            "email": user.email
        }
        
        new_access = create_access_token(token_payload)
        new_refresh = create_refresh_token(token_payload)
        
        return TokenResponse(
            access_token=new_access,
            refresh_token=new_refresh,
            expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
            role=user.role,
            tenant_id=user.tenant_id,
            user_id=user.user_id
        )
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")

