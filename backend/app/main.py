from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base
from app.api import auth, campaigns, surveys, pipeline_routes, oversight_routes, integrity_routes, methodology_routes

logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
logger = logging.getLogger("field_survey_backend")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize DB tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database schema verified & initialized successfully.")
    yield
    # Shutdown
    await engine.dispose()
    logger.info("Database connection closed.")

app = FastAPI(
    title="AI Political Field Survey Engine - Backend API",
    description="Multi-tenant, evidence-backed API for field survey capture, DPDP consent, and tamper-evident audio processing.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(campaigns.router, prefix="/api/v1")
app.include_router(surveys.router, prefix="/api/v1")
app.include_router(pipeline_routes.router, prefix="/api/v1")
app.include_router(oversight_routes.router, prefix="/api/v1")
app.include_router(integrity_routes.router, prefix="/api/v1")
app.include_router(methodology_routes.router, prefix="/api/v1")

@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "environment": settings.ENVIRONMENT,
        "database": "connected",
        "storage_backend": settings.STORAGE_BACKEND
    }

