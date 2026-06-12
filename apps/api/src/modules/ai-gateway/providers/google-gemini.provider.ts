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
export class GoogleGeminiProvider implements AIProvider {
  readonly name = 'google-gemini';

  constructor(private readonly configService: ConfigService) {}

  private get baseUrl() {
    return this.configService.get<string>(
      'AI_PROVIDER_GOOGLE_GEMINI_BASE_URL',
      'https://generativelanguage.googleapis.com/v1beta',
    );
  }

  private get apiKey() {
    return this.configService.get<string>('AI_PROVIDER_GOOGLE_GEMINI_API_KEY', '');
  }

  private get model() {
    return this.configService.get<string>('AI_PROVIDER_GOOGLE_GEMINI_MODEL', 'gemini-1.5-pro');
  }

  async generateText(params: GenerateTextParams) {
    const response = await fetch(
      `${this.baseUrl}/models/${params.model ?? this.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: params.systemPrompt
            ? { parts: [{ text: params.systemPrompt }] }
            : undefined,
          contents: [{ role: 'user', parts: [{ text: params.prompt }] }],
          generationConfig: {
            temperature: params.temperature ?? 0.3,
            maxOutputTokens: params.maxTokens ?? 1024,
          },
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Gemini request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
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
    const model = params.model ?? 'text-embedding-004';
    const embeddings: number[][] = [];

    for (const text of params.texts) {
      const response = await fetch(`${this.baseUrl}/models/${model}:embedContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text }] },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini embedding request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as { embedding?: { values?: number[] } };
      embeddings.push(payload.embedding?.values ?? []);
    }

    return embeddings;
  }
}
