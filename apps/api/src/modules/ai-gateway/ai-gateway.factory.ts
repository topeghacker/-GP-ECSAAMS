import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AIProvider } from './interfaces/ai-provider.interface';
import { AnthropicProvider } from './providers/anthropic.provider';
import { DeepSeekProvider } from './providers/deepseek.provider';
import { GoogleGeminiProvider } from './providers/google-gemini.provider';
import { MistralProvider } from './providers/mistral.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { OpenAiProvider } from './providers/openai.provider';

@Injectable()
export class AiGatewayFactory {
  private readonly providers: Map<string, AIProvider>;

  constructor(
    private readonly configService: ConfigService,
    anthropicProvider: AnthropicProvider,
    openAiProvider: OpenAiProvider,
    googleGeminiProvider: GoogleGeminiProvider,
    deepSeekProvider: DeepSeekProvider,
    mistralProvider: MistralProvider,
    ollamaProvider: OllamaProvider,
  ) {
    this.providers = new Map<string, AIProvider>([
      [anthropicProvider.name, anthropicProvider],
      [openAiProvider.name, openAiProvider],
      [googleGeminiProvider.name, googleGeminiProvider],
      [deepSeekProvider.name, deepSeekProvider],
      [mistralProvider.name, mistralProvider],
      [ollamaProvider.name, ollamaProvider],
    ]);
  }

  getDefaultProvider() {
    return this.getProvider(this.configService.get<string>('AI_DEFAULT_PROVIDER', 'ollama'));
  }

  getProvider(name: string) {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`AI provider ${name} is not registered.`);
    }

    return provider;
  }

  getProviderNames() {
    return [...this.providers.keys()];
  }
}
