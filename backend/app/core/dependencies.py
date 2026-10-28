from fastapi import Depends, HTTPException, status, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import jwt
from app.core.security import decode_token
from app.core.database import get_db
from app.models.entities import User, UserRole

security_scheme = HTTPBearer()

class CurrentUserContext:
    def __init__(self, user_id: str, tenant_id: str, role: UserRole, email: str):
        self.user_id = user_id
        self.tenant_id = tenant_id
        self.role = role
        self.email = email

async def get_current_user_context(
    credentials: HTTPAuthorizationCredentials = Security(security_scheme),
    db: AsyncSession = Depends(get_db)
) -> CurrentUserContext:
    token = credentials.credentials
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type: expected access token"
            )
        user_id = payload.get("sub")
        tenant_id = payload.get("tenant_id")
        role_str = payload.get("role")
        email = payload.get("email")
        
        if not user_id or not tenant_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token missing user identity or tenant scoping"
            )
        
        # Verify user exists and is active in database
        stmt = select(User).where(
            User.user_id == user_id,
            User.tenant_id == tenant_id,
            User.is_active == True
        )
        res = await db.execute(stmt)
        user = res.scalars().first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account inactive or not found in specified tenant"
            )
            
        return CurrentUserContext(
            user_id=user.user_id,
            tenant_id=user.tenant_id,
            role=user.role,
            email=user.email
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired"
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )

def require_roles(allowed_roles: List[UserRole]):
    """Role-based authorization guard."""
    def role_checker(ctx: CurrentUserContext = Depends(get_current_user_context)) -> CurrentUserContext:
        if ctx.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation not permitted for role: {ctx.role.value}"
            )
        return ctx
    return role_checker

