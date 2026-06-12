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
export class OllamaProvider implements AIProvider {
  readonly name = 'ollama';

  constructor(private readonly configService: ConfigService) {}

  private get baseUrl() {
    return this.configService.get<string>('AI_PROVIDER_OLLAMA_BASE_URL', 'http://localhost:11434');
  }

  private get model() {
    return this.configService.get<string>('AI_PROVIDER_OLLAMA_MODEL', 'llama3.1');
  }

  async generateText(params: GenerateTextParams) {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: params.model ?? this.model,
        prompt: [params.systemPrompt, params.prompt].filter(Boolean).join('\n\n'),
        stream: false,
        options: {
          temperature: params.temperature ?? 0.3,
          num_predict: params.maxTokens ?? 1024,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as { response?: string };
    return payload.response ?? '';
  }

  async *streamText(params: StreamTextParams) {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: params.model ?? this.model,
        prompt: [params.systemPrompt, params.prompt].filter(Boolean).join('\n\n'),
        stream: true,
        options: {
          temperature: params.temperature ?? 0.3,
          num_predict: params.maxTokens ?? 1024,
        },
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Ollama stream failed with status ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.trim()) {
          continue;
        }

        const payload = JSON.parse(line) as { response?: string };
        if (payload.response) {
          yield payload.response;
        }
      }
    }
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
    const embeddings: number[][] = [];

    for (const text of params.texts) {
      const response = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: params.model ?? this.model,
          prompt: text,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama embeddings request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as { embedding?: number[] };
      embeddings.push(payload.embedding ?? []);
    }

    return embeddings;
  }
}
