import { Module } from '@nestjs/common';
import { AiGatewayFactory } from './ai-gateway.factory';
import { AiGatewayService } from './ai-gateway.service';
import { AnthropicProvider } from './providers/anthropic.provider';
import { DeepSeekProvider } from './providers/deepseek.provider';
import { GoogleGeminiProvider } from './providers/google-gemini.provider';
import { MistralProvider } from './providers/mistral.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { OpenAiProvider } from './providers/openai.provider';

@Module({
  providers: [
    AnthropicProvider,
    OpenAiProvider,
    GoogleGeminiProvider,
    DeepSeekProvider,
    MistralProvider,
    OllamaProvider,
    AiGatewayFactory,
    AiGatewayService,
  ],
  exports: [AiGatewayFactory, AiGatewayService],
})
export class AiGatewayModule {}
