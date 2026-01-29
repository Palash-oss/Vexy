import mss
import base64
from io import BytesIO
from PIL import Image
from loguru import logger
import pyautogui

class VisionAgent:
    """
    Handles screen capture and visual context ingestion.
    """
    def __init__(self):
        self.sct = mss.mss()

    def capture_screen(self) -> str:
        """Takes a screenshot and returns a base64 encoded string."""
        logger.info("Capturing primary monitor...")
        # Get monitor 1
        monitor = self.sct.monitors[1]
        screenshot = self.sct.grab(monitor)
        
        # Convert to PIL Image
        img = Image.frombytes("RGB", screenshot.size, screenshot.bgra, "raw", "BGRX")
        
        # Resize for faster processing if needed (LLaVA prefers reasonable sizes)
        img.thumbnail((1280, 720))
        
        buffered = BytesIO()
        img.save(buffered, format="JPEG")
        return base64.b64encode(buffered.getvalue()).decode('utf-8')

    def capture_active_window(self) -> str:
        """Captures only the currently focused window."""
        # Note: Implementing window-specific capture on Windows
        # For simplicity, we fallback to full screen or center area
        return self.capture_screen()

    def get_mouse_position(self):
        return pyautogui.position()
