from __future__ import annotations

import uuid
import json
import logging
from typing import Optional

import numpy as np
from sqlalchemy import select, delete, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.employee import Employee
from app.models.face_embedding import FaceEmbedding
from app.schemas.employee import EmployeeCreate, EmployeeUpdate
from app.core.security import hash_password, verify_password
from app.core.config import settings
from app.services.face_service import (
    get_embeddings_from_images_b64,
    get_embedding_from_numpy,
    average_embedding,
    FaceServiceError,
)
from app.utils.image import b64_to_numpy

logger = logging.getLogger(__name__)


class EmployeeNotFoundError(Exception):
    pass


class DuplicateEmailError(Exception):
    pass


class AuthenticationError(Exception):
    pass


class FaceRegistrationError(Exception):
    pass


async def create_employee(db: AsyncSession, data: EmployeeCreate) -> Employee:
    existing = await db.scalar(select(Employee).where(Employee.email == data.email))
    if existing:
        raise DuplicateEmailError(f"Email {data.email!r} already registered")

    employee = Employee(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(employee)
    await db.flush()
    await db.refresh(employee)
    return employee


async def get_employee_by_id(db: AsyncSession, employee_id: str | uuid.UUID) -> Employee:
    emp = await db.scalar(
        select(Employee)
        .where(Employee.id == employee_id)
        .options(selectinload(Employee.embeddings))
    )
    if not emp:
        raise EmployeeNotFoundError(f"Employee {employee_id} not found")
    return emp


async def get_employee_by_email(db: AsyncSession, email: str) -> Employee:
    emp = await db.scalar(
        select(Employee).where(Employee.email == email).options(selectinload(Employee.embeddings))
    )
    if not emp:
        raise EmployeeNotFoundError(f"No employee with email {email!r}")
    return emp


async def list_employees(db: AsyncSession) -> list[Employee]:
    result = await db.execute(select(Employee).order_by(Employee.created_at.desc()))
    return list(result.scalars().all())


async def delete_employee(db: AsyncSession, employee_id: str | uuid.UUID) -> None:
    emp = await db.scalar(select(Employee).where(Employee.id == employee_id))
    if not emp:
        raise EmployeeNotFoundError(f"Employee {employee_id} not found")
    await db.delete(emp)


async def update_employee(
    db: AsyncSession, employee_id: str | uuid.UUID, data: EmployeeUpdate
) -> Employee:
    emp = await db.scalar(select(Employee).where(Employee.id == employee_id))
    if not emp:
        raise EmployeeNotFoundError(f"Employee {employee_id} not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(emp, field, value)
    await db.flush()
    await db.refresh(emp)
    return emp


async def register_face(db: AsyncSession, employee_id: str, images_b64: list[str]) -> Employee:
    """Extract embeddings from images and store the averaged embedding."""
    emp = await db.scalar(select(Employee).where(Employee.id == employee_id))
    if not emp:
        raise EmployeeNotFoundError(f"Employee {employee_id} not found")

    try:
        embeddings = get_embeddings_from_images_b64(images_b64)
    except FaceServiceError as e:
        raise FaceRegistrationError(str(e)) from e

    if len(embeddings) < settings.MIN_FACE_IMAGES_FOR_REGISTRATION:
        raise FaceRegistrationError(
            f"Need at least {settings.MIN_FACE_IMAGES_FOR_REGISTRATION} valid face images, got {len(embeddings)}"
        )

    # Delete existing embeddings for this employee
    await db.execute(delete(FaceEmbedding).where(FaceEmbedding.employee_id == emp.id))

    # Store averaged embedding as JSON
    avg_emb = average_embedding(embeddings)
    fe = FaceEmbedding(employee_id=emp.id)
    fe.embedding = avg_emb.tolist()
    db.add(fe)

    emp.face_registered = True
    await db.flush()
    await db.refresh(emp)
    logger.info("Face registered for employee %s (%d images, averaged)", emp.email, len(embeddings))
    return emp


async def authenticate_password(db: AsyncSession, email: str, password: str) -> Employee:
    emp = await get_employee_by_email(db, email)
    if not verify_password(password, emp.password_hash):
        raise AuthenticationError("Invalid credentials")
    return emp


async def authenticate_face(
    db: AsyncSession, image_b64: str, liveness_passed: bool
) -> tuple[Employee, float]:
    """
    Authenticate via face: extract ArcFace embedding, then find nearest
    neighbour by cosine distance across all stored embeddings (Python/numpy).
    Returns (employee, cosine_distance).
    """
    if not liveness_passed:
        raise AuthenticationError("Liveness check not passed")

    img = b64_to_numpy(image_b64)
    try:
        query_emb = get_embedding_from_numpy(img, check_liveness=True)
    except FaceServiceError as e:
        raise AuthenticationError(str(e)) from e

    # Fetch all stored embeddings (one row per registered employee)
    rows = await db.execute(
        select(FaceEmbedding.employee_id, FaceEmbedding.embedding_json)
    )
    all_rows = rows.all()
    if not all_rows:
        raise AuthenticationError("No registered faces in the system")

    best_dist = float("inf")
    best_employee_id = None
    for row in all_rows:
        stored = np.array(json.loads(row.embedding_json), dtype=np.float32)
        dist = float(1.0 - np.dot(query_emb, stored))
        if dist < best_dist:
            best_dist = dist
            best_employee_id = row.employee_id

    if best_dist > settings.FACE_SIMILARITY_THRESHOLD:
        raise AuthenticationError(f"Face not recognised (distance={best_dist:.3f})")

    emp = await db.scalar(select(Employee).where(Employee.id == best_employee_id))
    if not emp or not emp.face_registered:
        raise AuthenticationError("Employee has no registered face")

    logger.info("Face auth OK: %s (dist=%.3f)", emp.email, best_dist)
    return emp, best_dist
