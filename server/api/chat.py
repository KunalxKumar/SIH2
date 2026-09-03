"""
Chat API — Streaming conversational AI with tool calling.
"""

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from server.models.schemas import ChatRequest
from server.services.agent_service import agent_service

router = APIRouter()


@router.post("/stream")
async def chat_stream(request: ChatRequest):
    """Stream chat response with tool calling via SSE."""
    return StreamingResponse(
        agent_service.stream_chat(request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )


@router.post("/message")
async def chat_message(request: ChatRequest):
    """Non-streaming chat response (fallback)."""
    result = await agent_service.chat(request)
    return result
