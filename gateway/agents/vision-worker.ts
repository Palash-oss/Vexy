import { OllamaClient } from '../infra/ollama';
import { PERSONAS } from '../config/personas';
import { ModelRouter } from './model-router';

/**
 * VisionAgent: Handles screen analysis requests.
 * Uses LLaVA via Ollama.
 */
export class VisionAgent {
  private router: ModelRouter;

  constructor(router: ModelRouter) {
    this.router = router;
  }

  /**
   * Processes an image with a prompt.
   * Logic: Ensure LLaVA is loaded, then analyze.
   */
  async analyzeImage(base64Image: string, prompt: string): Promise<string> {
    console.log('[VisionAgent] Analyzing image...');
    
    // The ModelRouter already handles the "Relay Race" logic via its process/switchModel calls.
    // However, vision requests usually include a base64 image in the Ollama request.
    
    // This is a direct implementation for vision specifically
    const response = await this.router.process('vision', prompt);
    
    // Note: The generic router process would need image buffer support.
    // Let's refine the router to handle images.
    return response;
  }
}
