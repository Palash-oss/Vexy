import httpx
import logging
from typing import Optional, List
from loguru import logger

class ModelEngine:
    """
    The "Relay Race" Hot-Swapping Engine.
    Manages VRAM on the RTX 4060 by unloading models before loading new ones.
    """
    def __init__(self, ollama_url: str = "http://localhost:11434"):
        self.url = f"{ollama_url}/api"
        self.current_model: Optional[str] = None
        self.model_map = {
            "chat": "llama3.1",
            "coding": "deepseek-coder:6.7b",
            "vision": "llava:v1.6"
        }

    async def _unload_model(self, model: str):
        logger.info(f"Unloading model: {model} to free VRAM")
        try:
            async with httpx.AsyncClient() as client:
                await client.post(f"{self.url}/generate", json={
                    "model": model,
                    "keep_alive": 0
                })
        except Exception as e:
            logger.error(f"Failed to unload {model}: {e}")

    async def switch_to(self, target_type: str) -> str:
        target_model = self.model_map.get(target_type, "llama3.1")
        
        if self.current_model == target_model:
            return target_model

        # Relay Race: Kill current before starting next
        if self.current_model:
            await self._unload_model(self.current_model)

        logger.info(f"Loading target model: {target_model}")
        try:
            async with httpx.AsyncClient() as client:
                # Trigger a load by sending an empty request or just wait for generation
                await client.post(f"{self.url}/generate", json={
                    "model": target_model
                })
            self.current_model = target_model
            return target_model
        except Exception as e:
            logger.error(f"Failed to load {target_model}: {e}")
            raise e

    async def generate(self, intention: str, prompt: str, images: Optional[List[str]] = None, system: Optional[str] = None):
        model = await self.switch_to(intention)
        
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {"num_gpu": 1}
        }
        
        if images:
            payload["images"] = images
        if system:
            payload["system"] = system

        async with httpx.AsyncClient() as client:
            response = await client.post(f"{self.url}/generate", json=payload, timeout=120.0)
            data = response.json()
            return data.get("response", "Error: No response from Ollama")
