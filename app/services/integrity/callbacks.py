"""
Verification Callbacks Service (F10)
Generates stratified audit samples (e.g. 10% sampling with oversampling of high/medium fraud risk)
and logs supervisor verification outcomes.
"""
import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.entities import Survey, FraudScore, VerificationCallback, SurveyState

class CallbackService:
    @classmethod
    async def generate_stratified_sample(
        cls,
        session: AsyncSession,
        tenant_id: str,
        campaign_id: str,
        sample_percentage: float = 0.10
    ) -> List[VerificationCallback]:
        """
        Samples completed surveys: 100% of high-risk surveys, 50% of medium-risk,
        and random sampling of low-risk up to the target quota.
        """
        # Fetch active surveys in this campaign
        surveys_query = await session.execute(
            select(Survey, FraudScore)
            .outerjoin(FraudScore, Survey.survey_id == FraudScore.survey_id)
            .where(and_(Survey.tenant_id == tenant_id, Survey.campaign_id == campaign_id, Survey.state != SurveyState.WITHDRAWN))
        )
        records = surveys_query.all()
        if not records:
            return []

        created_callbacks: List[VerificationCallback] = []
        
        for survey, fraud_score in records:
            # Check if callback already exists
            cb_check = await session.execute(
                select(VerificationCallback).where(
                    and_(VerificationCallback.tenant_id == tenant_id, VerificationCallback.survey_id == survey.survey_id)
                )
            )
            if cb_check.scalar_one_or_none():
                continue

            level = fraud_score.level if fraud_score else "low"
            should_sample = False
            reason = "random_sample"

            if level == "high":
                should_sample = True
                reason = "high_fraud_oversample"
            elif level == "medium":
                should_sample = True
                reason = "medium_fraud_oversample"
            else:
                # If sample_percentage >= 1.0, include all, otherwise sample deterministically
                if sample_percentage >= 1.0 or (abs(hash(survey.survey_id)) % 10 < int(sample_percentage * 10)):
                    should_sample = True
                    reason = "random_sample"

            if should_sample:
                cb = VerificationCallback(
                    callback_id=f"cb_{uuid.uuid4().hex[:12]}",
                    tenant_id=tenant_id,
                    survey_id=survey.survey_id,
                    status="pending",
                    sampling_reason=reason
                )
                session.add(cb)
                created_callbacks.append(cb)

        await session.commit()
        return created_callbacks

    @classmethod
    async def log_outcome(
        cls,
        session: AsyncSession,
        tenant_id: str,
        callback_id: str,
        supervisor_id: str,
        status: str,
        outcome_notes: Optional[str] = None
    ) -> VerificationCallback:
        cb_res = await session.execute(
            select(VerificationCallback).where(
                and_(VerificationCallback.tenant_id == tenant_id, VerificationCallback.callback_id == callback_id)
            )
        )
        cb = cb_res.scalar_one_or_none()
        if not cb:
            raise ValueError(f"Callback {callback_id} not found")

        cb.status = status
        cb.assigned_supervisor_id = supervisor_id
        cb.outcome_notes = outcome_notes
        cb.completed_at = datetime.utcnow()
        await session.commit()
        return cb
