import 'server-only';
import Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

export function anthropic(): Anthropic {
  if (client) return client;
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('Falta ANTHROPIC_API_KEY');
  client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

export const CHAT_MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
export const GENERATOR_MODEL = process.env.ANTHROPIC_MODEL_GENERATOR || 'claude-sonnet-5-5';
