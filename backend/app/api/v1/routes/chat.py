from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config.settings import settings

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])

AVAILABLE_MODELS = {
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-pro-preview",
}


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=40)
    model: str = Field(default="gemini-3.8-flash", max_length=80)


@router.get("/models")
async def list_models():
    return {
        "provider": "gemini",
        "configured": bool(settings.GEMINI_API_KEY),
        "default_model": settings.GEMINI_MODEL,
        "models": sorted(AVAILABLE_MODELS),
    }


@router.post("")
async def chat(request: ChatRequest):
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Gemini is not configured. Add GEMINI_API_KEY to the backend environment.",
        )
    if request.model not in AVAILABLE_MODELS:
        raise HTTPException(status_code=400, detail="Choose a supported Gemini model.")

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=request.model,
            contents=[
                types.Content(
                    role="model" if message.role == "assistant" else "user",
                    parts=[types.Part(text=message.content)],
                )
                for message in request.messages
            ],
            config=types.GenerateContentConfig(
                system_instruction="You are NexusNotify's helpful assistant. Give clear, concise answers. When discussing notification decisions, explain uncertainty and do not claim access to dashboard data unless it is included in the conversation.",
                temperature=0.4,
            ),
        )
        if not response.text:
            raise HTTPException(status_code=502, detail="Gemini returned an empty response.")
        return {"reply": response.text, "model": request.model}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini request failed: {exc}") from exc
