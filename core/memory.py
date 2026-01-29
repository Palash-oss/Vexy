import redis
import json
from datetime import datetime
from loguru import logger
import os

class MemoryManager:
    """
    Manages conversation history and user context using Redis.
    """
    def __init__(self, host='localhost', port=6379):
        self.r = redis.Redis(host=host, port=port, decode_responses=True)
        logger.info(f"Connected to Redis at {host}:{port}")

    def save_message(self, user_id: str, role: str, content: str):
        key = f"chat_history:{user_id}"
        message = {
            "role": role,
            "content": content,
            "timestamp": datetime.now().isoformat()
        }
        self.r.rpush(key, json.dumps(message))
        # Keep only last 50 messages to save memory
        self.r.ltrim(key, -50, -1)

    def get_history(self, user_id: str, limit: int = 10):
        key = f"chat_history:{user_id}"
        messages = self.r.lrange(key, -limit, -1)
        return [json.loads(m) for m in messages]

    def clear_history(self, user_id: str):
        self.r.delete(f"chat_history:{user_id}")

    def set_user_context(self, user_id: str, context: dict):
        self.r.set(f"user_context:{user_id}", json.dumps(context))

    def get_user_context(self, user_id: str):
        data = self.r.get(f"user_context:{user_id}")
        return json.loads(data) if data else {}
