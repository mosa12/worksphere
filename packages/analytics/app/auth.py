from fastapi import Header, HTTPException
from .config import ANALYTICS_TOKEN

async def require_token(authorization: str = Header(default="")):
    expected = f"Bearer {ANALYTICS_TOKEN}"
    if authorization != expected:
        raise HTTPException(status_code=401, detail="unauthorized")