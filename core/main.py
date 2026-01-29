from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import uvicorn
from loguru import logger
import os
from .engine import ModelEngine
from .vision import VisionAgent
from .memory import MemoryManager

# Config & Setup
app = FastAPI(title="Vexy Monolith: Python Core")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = ModelEngine()
vision = VisionAgent()
memory = MemoryManager()

class ChatRequest(BaseModel):
    user_id: str
    prompt: str
    intention: Optional[str] = "chat"
    use_vision: bool = False

class ChatResponse(BaseModel):
    response: str
    intention: str
    model: str

@app.get("/health")
async def health():
    return {"status": "online", "gpu": "RTX 4060", "engine": "ready"}

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    logger.info(f"Incoming request from {req.user_id}: {req.prompt[:50]}")
    
    # 1. Determine Intention (if not provided)
    intention = req.intention
    if not intention or intention == "chat":
        if any(word in req.prompt.lower() for word in ["code", "function", "script", "rust", "python"]):
            intention = "coding"
        elif any(word in req.prompt.lower() for word in ["screen", "see", "look", "image"]):
            intention = "vision"

    # 2. Ingest Context (Relay Race logic handled inside engine)
    images = []
    if req.use_vision or intention == "vision":
        # System captures screen automatically if vision is requested
        images.append(vision.capture_screen())

    # 3. Retrieve Memory
    history = memory.get_history(req.user_id)
    # Format history for LLM context
    context_prompt = "\n".join([f"{m['role']}: {m['content']}" for m in history])
    full_prompt = f"{context_prompt}\nuser: {req.prompt}"

    # 4. Generate with "Relay Race"
    try:
        response_text = await engine.generate(
            intention=intention,
            prompt=full_prompt,
            images=images if images else None
        )
        
        # 5. Persistent Memory
        memory.save_message(req.user_id, "user", req.prompt)
        memory.save_message(req.user_id, "assistant", response_text)

        return ChatResponse(
            response=response_text,
            intention=intention,
            model=engine.current_model or "unknown"
        )
    except Exception as e:
        logger.error(f"Chat Error: {e}")
        raise HTTPException(status_code=500, detail="The brain has a neural malfunction.")

@app.post("/vision/capture")
async def capture_manual():
    """Manual screen capture trigger."""
    return {"image": vision.capture_screen()}

if __name__ == "__main__":
    # Ensure logs folder exists
    os.makedirs("logs", exist_ok=True)
    logger.add("logs/vexy_python.log", rotation="500 MB")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
