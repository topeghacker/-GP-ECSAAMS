import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AIProvider,
  GenerateTextParams,
  StreamTextParams,
  StructuredOutputParams,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class AnthropicProvider implements AIProvider {
  readonly name = 'anthropic';

  constructor(private readonly configService: ConfigService) {}

  private get baseUrl() {
    return this.configService.get<string>('AI_PROVIDER_ANTHROPIC_BASE_URL', 'https://api.anthropic.com/v1');
  }

  private get apiKey() {
    return this.configService.get<string>('AI_PROVIDER_ANTHROPIC_API_KEY', '');
  }

  private get model() {
    return this.configService.get<string>('AI_PROVIDER_ANTHROPIC_MODEL', 'claude-3-5-sonnet-latest');
  }

  async generateText(params: GenerateTextParams) {
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: params.model ?? this.model,
        system: params.systemPrompt,
        max_tokens: params.maxTokens ?? 1024,
        temperature: params.temperature ?? 0.3,
        messages: [{ role: 'user', content: params.prompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as { content?: Array<{ text?: string }> };
    return payload.content?.map((item) => item.text ?? '').join('') ?? '';
  }

  async *streamText(params: StreamTextParams) {
    yield await this.generateText(params);
  }

  async generateStructuredOutput<T>(params: StructuredOutputParams<T>) {
    const response = await this.generateText({
      prompt: `${params.prompt}\nReturn strict JSON only.`,
      model: params.model,
      temperature: 0,
    });
    return params.schema.parse(JSON.parse(response));
  }

  generateEmbeddings(): Promise<number[][]> {
    return Promise.reject(new Error('Anthropic embeddings are not exposed by this gateway.'));
  }
}
