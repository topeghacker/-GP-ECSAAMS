import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AIProvider,
  EmbeddingParams,
  GenerateTextParams,
  StreamTextParams,
  StructuredOutputParams,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class MistralProvider implements AIProvider {
  readonly name = 'mistral';

  constructor(private readonly configService: ConfigService) {}

  private get baseUrl() {
    return this.configService.get<string>('AI_PROVIDER_MISTRAL_BASE_URL', 'https://api.mistral.ai/v1');
  }

  private get apiKey() {
    return this.configService.get<string>('AI_PROVIDER_MISTRAL_API_KEY', '');
  }

  private get model() {
    return this.configService.get<string>('AI_PROVIDER_MISTRAL_MODEL', 'mistral-large-latest');
  }

  async generateText(params: GenerateTextParams) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: ['Bearer', this.apiKey].join(' '),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model ?? this.model,
        temperature: params.temperature ?? 0.3,
        max_tokens: params.maxTokens ?? 1024,
        messages: [
          ...(params.systemPrompt ? [{ role: 'system', content: params.systemPrompt }] : []),
          { role: 'user', content: params.prompt },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Mistral request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return payload.choices?.[0]?.message?.content ?? '';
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

  async generateEmbeddings(params: EmbeddingParams) {
    const response = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        authorization: ['Bearer', this.apiKey].join(' '),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: params.model ?? 'mistral-embed',
        input: params.texts,
      }),
    });

    if (!response.ok) {
      throw new Error(`Mistral embeddings request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as { data?: Array<{ embedding: number[] }> };
    return payload.data?.map((item) => item.embedding) ?? [];
  }
}
