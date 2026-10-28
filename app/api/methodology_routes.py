"""
Methodology & Governance API Routes (F13, F14, F15, F16, F17, F18)
Exposes endpoints for accuracy metrics, campaign glossary & code-switching,
editable issue taxonomy, sampling weighting, election silent period guardrails,
and verified multi-format exports.
"""
from fastapi import APIRouter, Depends, HTTPException, Response, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import datetime
import uuid

from app.core.database import get_db
from app.core.dependencies import get_current_user_context, require_roles, CurrentUserContext
from app.models.entities import Campaign, UserRole, AccessLog, utc_now
from app.services.methodology.statistics import StatisticsService
from app.services.methodology.export_service import ExportService, BlackoutViolationError

router = APIRouter(prefix="/methodology", tags=["Survey Methodology & Governance"])

class GlossaryUpdateRequest(BaseModel):
    terms: Dict[str, str] # e.g. {"Ladki Bahin": "Direct financial transfer scheme for women"}

class TaxonomyUpdateRequest(BaseModel):
    taxonomy_version: str # e.g. "v2.0"
    categories: List[str] # e.g. ["Water Supply", "Roads & Potholes", "Electricity", "Healthcare"]

class QuotasUpdateRequest(BaseModel):
    quotas: Dict[str, int] # e.g. {"booth_101": 120, "booth_102": 150}

class BlackoutUpdateRequest(BaseModel):
    blackout_start: Optional[datetime] = None
    blackout_end: Optional[datetime] = None

@router.get("/accuracy-metrics", summary="Get model accuracy metrics and latency benchmarks")
async def get_accuracy_metrics(
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST]))
):
    """F13: Measured accuracy metrics (WER, precision, recall, latency percentiles)."""
    return await StatisticsService.compute_accuracy_metrics(db, user.tenant_id)

@router.post("/campaigns/{campaign_id}/glossary", summary="Update campaign vernacular glossary")
async def update_glossary(
    campaign_id: str,
    req: GlossaryUpdateRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """F14: Campaign-specific vernacular terminology & code-switching dictionary."""
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    camp.glossary = req.terms
    await db.commit()
    return {"campaign_id": campaign_id, "glossary_terms_count": len(req.terms), "terms": req.terms}

@router.get("/campaigns/{campaign_id}/glossary", summary="Get campaign vernacular glossary")
async def get_glossary(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(get_current_user_context)
):
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    return {"campaign_id": campaign_id, "glossary": camp.glossary or {}}

@router.post("/campaigns/{campaign_id}/taxonomy", summary="Update versioned civic issue taxonomy")
async def update_taxonomy(
    campaign_id: str,
    req: TaxonomyUpdateRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """F15: Editable versioned civic issue taxonomy."""
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    camp.taxonomy_version = req.taxonomy_version
    camp.custom_taxonomy = req.categories
    await db.commit()
    return {
        "campaign_id": campaign_id,
        "taxonomy_version": camp.taxonomy_version,
        "categories": camp.custom_taxonomy
    }

@router.get("/campaigns/{campaign_id}/taxonomy", summary="Get current issue taxonomy")
async def get_taxonomy(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(get_current_user_context)
):
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    return {
        "campaign_id": campaign_id,
        "taxonomy_version": camp.taxonomy_version,
        "categories": camp.custom_taxonomy or ["Roads", "Water Supply", "Electricity", "Sanitation", "Healthcare", "Education"]
    }

@router.post("/campaigns/{campaign_id}/quotas", summary="Configure booth/ward sampling quotas")
async def set_quotas(
    campaign_id: str,
    req: QuotasUpdateRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """F16: Sampling quotas for booths/wards."""
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    camp.quotas = req.quotas
    await db.commit()
    return {"campaign_id": campaign_id, "quotas": camp.quotas}

@router.get("/campaigns/{campaign_id}/sampling-analysis", summary="Get sampling quota and statistical weighting analysis")
async def get_sampling_analysis(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST]))
):
    """F16: Post-stratification weights, MoE calculation, and under-sampled warnings."""
    try:
        res = await StatisticsService.compute_sampling_analysis(db, user.tenant_id, campaign_id)
        return {
            "campaign_id": campaign_id,
            "total_surveys": res.total_surveys,
            "target_total": res.target_total,
            "margin_of_error_percent": res.margin_of_error_percent,
            "booth_stats": res.booth_stats,
            "warnings": res.warnings
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post("/campaigns/{campaign_id}/blackout", summary="Set publication blackout window (election silent period)")
async def set_blackout_window(
    campaign_id: str,
    req: BlackoutUpdateRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.ADMIN]))
):
    """F17: Publication Guardrail under Representation of the People Act 1951 Section 126."""
    camp_res = await db.execute(
        select(Campaign).where(and_(Campaign.tenant_id == user.tenant_id, Campaign.campaign_id == campaign_id))
    )
    camp = camp_res.scalar_one_or_none()
    if not camp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Campaign {campaign_id} not found")

    camp.blackout_start = req.blackout_start
    camp.blackout_end = req.blackout_end
    await db.commit()
    return {
        "campaign_id": campaign_id,
        "blackout_start": camp.blackout_start.isoformat() if camp.blackout_start else None,
        "blackout_end": camp.blackout_end.isoformat() if camp.blackout_end else None
    }

@router.get("/campaigns/{campaign_id}/export", summary="Export survey data with SHA-256 manifest")
async def export_campaign_data(
    campaign_id: str,
    format: str = Query("csv", pattern="^(csv|json|odk)$"),
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST]))
):
    """
    F18: Multi-format export (CSV, JSON, ODK/KoboToolbox).
    F17: Blocks export if within election silent period blackout window.
    Logs action and hash manifest in AccessLog.
    """
    try:
        content, mime_type, sha256_hash = await ExportService.generate_export(
            session=db,
            tenant_id=user.tenant_id,
            campaign_id=campaign_id,
            format_type=format
        )

        # Log access event
        log = AccessLog(
            log_id=f"log_{campaign_id[:8]}_{uuid.uuid4().hex[:12]}",
            tenant_id=user.tenant_id,
            user_id=user.user_id,
            resource_type="campaign_data",
            resource_id=campaign_id,
            action="export",
            reason=f"Export format: {format}, SHA256: {sha256_hash}"
        )
        db.add(log)
        await db.commit()

        headers = {
            "Content-Disposition": f"attachment; filename=survey_export_{campaign_id}.{ 'csv' if format == 'csv' else 'json' }",
            "X-Export-SHA256": sha256_hash
        }
        return Response(content=content, media_type=mime_type, headers=headers)

    except BlackoutViolationError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
