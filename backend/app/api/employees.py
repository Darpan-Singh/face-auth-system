import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_admin, require_any, get_current_user
from app.schemas.employee import EmployeeCreate, EmployeeOut, EmployeeUpdate
from app.services.employee_service import (
    create_employee,
    list_employees,
    get_employee_by_id,
    delete_employee,
    update_employee,
    EmployeeNotFoundError,
    DuplicateEmailError,
)

router = APIRouter(prefix="/employees", tags=["employees"])


@router.get("", response_model=list[EmployeeOut], dependencies=[Depends(require_admin)])
async def get_all_employees(db: AsyncSession = Depends(get_db)) -> list[EmployeeOut]:
    return await list_employees(db)  # type: ignore[return-value]


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
async def create_new_employee(
    body: EmployeeCreate,
    db: AsyncSession = Depends(get_db),
) -> EmployeeOut:
    try:
        emp = await create_employee(db, body)
    except DuplicateEmailError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))
    return emp  # type: ignore[return-value]


@router.get("/{employee_id}", response_model=EmployeeOut)
async def get_employee(
    employee_id: uuid.UUID,
    current: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EmployeeOut:
    if current["role"] != "admin" and current["sub"] != str(employee_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
    try:
        emp = await get_employee_by_id(db, employee_id)
    except EmployeeNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    return emp  # type: ignore[return-value]


@router.patch("/{employee_id}", response_model=EmployeeOut, dependencies=[Depends(require_admin)])
async def update_existing_employee(
    employee_id: uuid.UUID,
    body: EmployeeUpdate,
    db: AsyncSession = Depends(get_db),
) -> EmployeeOut:
    try:
        emp = await update_employee(db, employee_id, body)
    except EmployeeNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    return emp  # type: ignore[return-value]


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_admin)])
async def remove_employee(
    employee_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    try:
        await delete_employee(db, employee_id)
    except EmployeeNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
