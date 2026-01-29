import asyncio
import logging
from livekit.agents import JobContext, WorkerOptions, cli, llm
from livekit.agents.voice_assistant import VoiceAssistant
from livekit.plugins import openai, silero, deepgram
import os
from dotenv import load_dotenv

load_dotenv()

# We use Deepgram for STT, OpenAI for LLM (can be pointed to Ollama), and ElevenLabs or Cartesia for TTS.
# For a full local setup on RTX 4060, we point the LLM to our local Ollama instance.

async def entrypoint(ctx: JobContext):
    # Connect to the room
    await ctx.connect()

    # Define the assistant logic
    assistant = VoiceAssistant(
        vad=silero.VAD.load(),
        stt=deepgram.STT(),
        llm=openai.LLM(
            model="llama3.1",
            base_url="http://localhost:11434/v1", # Point to Ollama
            api_key="ollama"
        ),
        tts=openai.TTS(), # Use Deepgram or ElevenLabs for better quality if needed
        chat_ctx=llm.ChatContext().append(
            role="system",
            text="You are Vexy, a helpful and witty voice assistant. Keep answers concise."
        )
    )

    # Start the assistant in the room
    assistant.start(ctx.room)
    
    # Wait for the user to speak
    await assistant.say("Hi, I'm Vexy. How can I help you today?", allow_interruptions=True)

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
