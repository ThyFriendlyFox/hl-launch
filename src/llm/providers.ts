import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

export type LLMProvider = 'openai' | 'anthropic' | 'google' | 'openai_compatible';

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export async function chat(messages: ChatMessage[], opts?: {
  provider?: LLMProvider;
  model?: string;
  apiKey?: string;
  baseUrl?: string; // for openai-compatible
}): Promise<string> {
  const provider = opts?.provider || (process.env.LLM_PROVIDER as LLMProvider) || 'openai';
  const model = opts?.model || process.env.LLM_MODEL || defaultModel(provider);
  if (provider === 'openai') return chatOpenAI(messages, model, opts?.apiKey || process.env.OPENAI_API_KEY);
  if (provider === 'anthropic') return chatAnthropic(messages, model, opts?.apiKey || process.env.ANTHROPIC_API_KEY);
  if (provider === 'google') return chatGoogle(messages, model, opts?.apiKey || process.env.GOOGLE_API_KEY);
  if (provider === 'openai_compatible') {
    const apiKey = opts?.apiKey || process.env.OPENAI_API_KEY || 'sk-local';
    return chatOpenAI(messages, model, apiKey, opts?.baseUrl || process.env.OPENAI_BASE_URL);
  }
  throw new Error('Unsupported provider');
}

function defaultModel(p: LLMProvider) {
  switch (p) {
    case 'openai':
      return 'gpt-4o-mini';
    case 'anthropic':
      return 'claude-3-5-sonnet-latest';
    case 'google':
      return 'gemini-1.5-flash';
    case 'openai_compatible':
      return 'gpt-4o-mini';
  }
}

async function chatOpenAI(messages: ChatMessage[], model: string, apiKey?: string, baseURL?: string) {
  if (!apiKey) throw new Error('OPENAI_API_KEY missing');
  const client = new OpenAI({ apiKey, baseURL });
  const res = await client.chat.completions.create({
    model,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: 0.2,
  });
  return res.choices?.[0]?.message?.content || '';
}

async function chatAnthropic(messages: ChatMessage[], model: string, apiKey?: string) {
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY missing');
  const client = new Anthropic({ apiKey });
  const sys = messages.find((m) => m.role === 'system')?.content || '';
  const res = await client.messages.create({
    model,
    system: sys,
    max_tokens: 1024,
    temperature: 0.2,
    messages: messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role as any, content: m.content })),
  });
  const content = res.content?.[0] as any;
  return (content?.text as string) || '';
}

async function chatGoogle(messages: ChatMessage[], model: string, apiKey?: string) {
  if (!apiKey) throw new Error('GOOGLE_API_KEY missing');
  const genAI = new GoogleGenerativeAI(apiKey);
  const modelClient = genAI.getGenerativeModel({ model });
  const sys = messages.find((m) => m.role === 'system')?.content || '';
  const prompt = [sys, ...messages.filter((m) => m.role !== 'system').map((m) => `${m.role}: ${m.content}`)].join('\n');
  const res = await modelClient.generateContent(prompt);
  return res.response.text();
}


