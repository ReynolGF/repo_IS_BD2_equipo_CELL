"""Punto de entrada de la aplicación FastAPI."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    auth,
    authorizations,
    equipment,
    execution,
    health,
    lines,
    plans,
    reinspections,
    reports,
    sensors,
    tasks,
    users,
)
from app.core.config import get_settings
from app.core.events import log_plan_status_change, plan_status_events
from app.core.exceptions import register_exception_handlers

settings = get_settings()

app = FastAPI(title=settings.app_name, version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)
plan_status_events.subscribe(log_plan_status_change)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(authorizations.router)
app.include_router(lines.router)
app.include_router(equipment.router)
app.include_router(tasks.router)
app.include_router(plans.router)
app.include_router(execution.router)
app.include_router(reinspections.router)
app.include_router(reports.router)
app.include_router(sensors.router)
