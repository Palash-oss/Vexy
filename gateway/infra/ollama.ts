import axios from 'axios';

export class OllamaClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
  }

  /**
   * Generates a response from the model.
   * Uses "Relay Race" optimization by being explicit about gpu usage and keep_alive.
   */
  async generate(model: string, prompt: string, system?: string) {
    try {
      const response = await axios.post(`${this.baseUrl}/api/generate`, {
        model,
        prompt,
        system,
        stream: false,
        options: {
          num_gpu: 1,
          main_gpu: 0,
        },
        keep_alive: "5m" // Reasonable timeout before auto-unloading
      }, { timeout: 60000 });
      return response.data.response;
    } catch (error) {
      console.error(`[Ollama] Error generating with ${model}:`, error);
      throw new Error(`Ollama generation failed: ${error}`);
    }
  }

  /**
   * Forces the unload of all models to completely clear VRAM.
   * Useful when switching to a massive model like Codestral or DeepSeek-V2.
   */
  async clearAllVRAM() {
    try {
      // Fetch currently loaded models
      const loaded = await axios.get(`${this.baseUrl}/api/tags`);
      const models = loaded.data.models || [];
      
      for (const m of models) {
        await axios.post(`${this.baseUrl}/api/generate`, {
            model: m.name,
            keep_alive: 0
        });
      }
      console.log('[Ollama] VRAM fully cleared.');
    } catch (error) {
      console.warn('[Ollama] Could not clear VRAM:', error);
    }
  }

  /**
   * Specifically unloads a model.
   */
  async unloadModel(model: string) {
    try {
      await axios.post(`${this.baseUrl}/api/generate`, {
        model,
        keep_alive: 0
      });
      console.log(`[Ollama] Unloaded ${model}`);
    } catch (error) {
      console.error(`[Ollama] Failed to unload ${model}:`, error);
    }
  }
}
