from pydantic import BaseModel, EmailStr, field_validator
import re


class LoginPasswordRequest(BaseModel):
    email: EmailStr
    password: str


class LoginFaceRequest(BaseModel):
    image_base64: str            # base64-encoded JPEG frame from webcam
    liveness_passed: bool = False
    challenge_token: str | None = None  # signed token from frontend liveness flow


class RegisterFaceRequest(BaseModel):
    employee_id: str
    images_base64: list[str]     # 5–10 base64 JPEG frames

    @field_validator("images_base64")
    @classmethod
    def check_image_count(cls, v: list[str]) -> list[str]:
        if len(v) < 5 or len(v) > 10:
            raise ValueError("Provide between 5 and 10 face images")
        return v


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    employee_id: str
    name: str
    email: str


class LivenessChallengeToken(BaseModel):
    token: str   # short-lived signed string from frontend after liveness passed
