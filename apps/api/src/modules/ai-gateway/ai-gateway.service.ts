import { Injectable } from '@nestjs/common';
import type {
  EmbeddingParams,
  GenerateTextParams,
  StreamTextParams,
  StructuredOutputParams,
} from './interfaces/ai-provider.interface';
import { AiGatewayFactory } from './ai-gateway.factory';

@Injectable()
export class AiGatewayService {
  constructor(private readonly gatewayFactory: AiGatewayFactory) {}

  generateText(params: GenerateTextParams, providerName?: string) {
    return this.resolveProvider(providerName).generateText(params);
  }

  streamText(params: StreamTextParams, providerName?: string) {
    return this.resolveProvider(providerName).streamText(params);
  }

  generateStructuredOutput<T>(params: StructuredOutputParams<T>, providerName?: string) {
    return this.resolveProvider(providerName).generateStructuredOutput(params);
  }

  generateEmbeddings(params: EmbeddingParams, providerName?: string) {
    return this.resolveProvider(providerName).generateEmbeddings(params);
  }

  private resolveProvider(providerName?: string) {
    return providerName
      ? this.gatewayFactory.getProvider(providerName)
      : this.gatewayFactory.getDefaultProvider();
  }
}
