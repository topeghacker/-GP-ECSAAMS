import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AIProvider,
  GenerateTextParams,
  StreamTextParams,
  StructuredOutputParams,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class DeepSeekProvider implements AIProvider {
  readonly name = 'deepseek';

  constructor(private readonly configService: ConfigService) {}

  private get baseUrl() {
    return this.configService.get<string>('AI_PROVIDER_DEEPSEEK_BASE_URL', 'https://api.deepseek.com');
  }

  private get apiKey() {
    return this.configService.get<string>('AI_PROVIDER_DEEPSEEK_API_KEY', '');
  }

  private get model() {
    return this.configService.get<string>('AI_PROVIDER_DEEPSEEK_MODEL', 'deepseek-chat');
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
        temperature: params.temperature ?? 0.2,
        max_tokens: params.maxTokens ?? 1024,
        messages: [
          ...(params.systemPrompt ? [{ role: 'system', content: params.systemPrompt }] : []),
          { role: 'user', content: params.prompt },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`DeepSeek request failed with status ${response.status}`);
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

  generateEmbeddings(): Promise<number[][]> {
    return Promise.reject(new Error('DeepSeek embeddings are not configured in this gateway.'));
  }
}
