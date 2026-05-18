from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user
from app.schemas.auth import LoginPasswordRequest, LoginFaceRequest, RegisterFaceRequest, TokenResponse
from app.services.employee_service import (
    authenticate_password,
    authenticate_face,
    register_face,
    AuthenticationError,
    EmployeeNotFoundError,
    FaceRegistrationError,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login-password", response_model=TokenResponse)
async def login_with_password(
    body: LoginPasswordRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    try:
        emp = await authenticate_password(db, body.email, body.password)
    except (AuthenticationError, EmployeeNotFoundError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    token = create_access_token(str(emp.id), emp.role, {"email": emp.email, "name": emp.name})
    return TokenResponse(
        access_token=token,
        role=emp.role,
        employee_id=str(emp.id),
        name=emp.name,
        email=emp.email,
    )


@router.post("/login-face", response_model=TokenResponse)
async def login_with_face(
    body: LoginFaceRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    try:
        emp, dist = await authenticate_face(db, body.image_base64, body.liveness_passed)
    except AuthenticationError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))

    token = create_access_token(str(emp.id), emp.role, {"email": emp.email, "name": emp.name})
    return TokenResponse(
        access_token=token,
        role=emp.role,
        employee_id=str(emp.id),
        name=emp.name,
        email=emp.email,
    )


@router.post("/register-face", status_code=status.HTTP_200_OK)
async def register_employee_face(
    body: RegisterFaceRequest,
    current: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    # Admin can register any employee; employee can only register themselves
    if current["role"] != "admin" and current["sub"] != body.employee_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot register another employee's face")

    try:
        emp = await register_face(db, body.employee_id, body.images_base64)
    except EmployeeNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except FaceRegistrationError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))

    return {"message": "Face registered successfully", "employee_id": str(emp.id)}


@router.get("/me")
async def get_me(current: dict = Depends(get_current_user)) -> dict:
    return current
