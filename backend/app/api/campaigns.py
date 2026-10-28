from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
import uuid

from app.core.database import get_db
from app.core.dependencies import get_current_user_context, require_roles, CurrentUserContext
from app.models.entities import Campaign, UserRole
from app.schemas.dtos import CampaignCreate, CampaignResponse

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])

@router.get("", response_model=List[CampaignResponse])
async def list_campaigns(
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db)
):
    """List all active campaigns strictly scoped to the caller's tenant."""
    stmt = select(Campaign).where(
        Campaign.tenant_id == ctx.tenant_id,
        Campaign.is_active == True
    )
    res = await db.execute(stmt)
    return res.scalars().all()

@router.post("", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign(
    req: CampaignCreate,
    ctx: CurrentUserContext = Depends(require_roles([UserRole.ADMIN, UserRole.SUPERVISOR])),
    db: AsyncSession = Depends(get_db)
):
    """Create a new campaign under the authenticated tenant."""
    campaign = Campaign(
        campaign_id=req.campaign_id or str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,  # Mandatory server-side tenant assignment
        name=req.name,
        target_area=req.target_area,
        survey_template=req.survey_template,
        taxonomy_version="v1.0",
        is_active=True
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    return campaign

