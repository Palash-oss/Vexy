import axios from 'axios';

export type Intention = 'coding' | 'chat' | 'vision';

export class ModelRouter {
  private currentModel: string | null = null;
  private readonly OLLAMA_URL = 'http://localhost:11434/api';

  private readonly modelMap: Record<Intention, string> = {
    coding: 'deepseek-coder:6.7b',
    vision: 'llava:v1.6',
    chat: 'llama3.1',
  };

  /**
   * Switches the model in VRAM using "Relay Race" logic.
   * Unloads the current model by setting keep_alive to 0.
   */
  async switchModel(target: Intention): Promise<string> {
    const targetModel = this.modelMap[target];

    if (this.currentModel === targetModel) {
      return targetModel;
    }

    console.log(`[ModelRouter] Switching from ${this.currentModel} to ${targetModel}`);

    // If there is a current model, unload it first to free VRAM
    if (this.currentModel) {
      try {
        // Sending keep_alive: 0 in a request to unload the model
        await axios.post(`${this.OLLAMA_URL}/generate`, {
          model: this.currentModel,
          keep_alive: 0,
        });
        console.log(`[ModelRouter] Unloaded ${this.currentModel}`);
      } catch (err) {
        console.error(`[ModelRouter] Failed to unload ${this.currentModel}:`, err);
      }
    }

    // Load the new model (calling /api/generate with the model name triggers a load)
    try {
      await axios.post(`${this.OLLAMA_URL}/generate`, {
        model: targetModel,
      });
      this.currentModel = targetModel;
      console.log(`[ModelRouter] Loaded ${targetModel}`);
      return targetModel;
    } catch (err) {
      console.error(`[ModelRouter] Failed to load ${targetModel}:`, err);
      throw new Error(`Failed to switch to model: ${targetModel}`);
    }
  }

  async process(intention: Intention, prompt: string, images?: string[]): Promise<string> {
    const model = await this.switchModel(intention);
    
    try {
      const response = await axios.post(`${this.OLLAMA_URL}/generate`, {
        model: model,
        prompt: prompt,
        images: images, // Support for LLaVA
        stream: false,
      });
      return response.data.response;
    } catch (err) {
      console.error(`[ModelRouter] Query failed:`, err);
      return "I'm sorry, I encountered an error while processing your request.";
    }
  }
}
