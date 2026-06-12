import type { ZodSchema } from 'zod';

export interface GenerateTextParams {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  model?: string;
}

export type StreamTextParams = GenerateTextParams;

export interface StructuredOutputParams<T> {
  prompt: string;
  schema: ZodSchema<T>;
  model?: string;
}

export interface EmbeddingParams {
  texts: string[];
  model?: string;
}

export interface AIProvider {
  name: string;
  generateText(params: GenerateTextParams): Promise<string>;
  streamText(params: StreamTextParams): AsyncIterable<string>;
  generateStructuredOutput<T>(params: StructuredOutputParams<T>): Promise<T>;
  generateEmbeddings(params: EmbeddingParams): Promise<number[][]>;
}
