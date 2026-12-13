import { BedrockRuntimeClient, ConverseCommand, type ContentBlock, type Tool } from '@aws-sdk/client-bedrock-runtime';
import type { Schema } from '../../data/resource';

type Draft = NonNullable<Schema['draftErrand']['returnType']>;

const MODEL_ID = process.env.BEDROCK_MODEL_ID ?? 'us.amazon.nova-lite-v1:0';
const MAX_INPUT_CHARS = 2000;

// BEDROCK_REGION may point the call at another region; unset means the function's own region.
const bedrock = new BedrockRuntimeClient({
  region: process.env.BEDROCK_REGION || undefined,
  maxAttempts: 3,
  retryMode: 'adaptive',
});

const SYSTEM_PROMPT = [
  'You turn a short errand request from someone sending help to family or friends in Nigeria into a structured errand.',
  'Always answer by calling the draft_errand tool.',
  'Give a concise title (max 60 characters), the Nigerian city, the market or area if mentioned,',
  'whether delivery is inside a university campus, a shopping list where each item is one plain string such as 2 x Garri (big bag),',
  'and a rough item budget in whole naira if you can estimate one from current Nigerian prices (otherwise 0).',
  'Never invent a city: if none is given, use an empty string.',
].join(' ');

/** Tool schema: the model fills this in instead of writing prose, so the output is structured. */
const draftTool: Tool = {
  toolSpec: {
    name: 'draft_errand',
    description: 'Record the structured errand drafted from the request.',
    inputSchema: {
      json: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short title, max 60 characters' },
          city: { type: 'string', description: 'Nigerian city, or empty string if not given' },
          area: { type: 'string', description: 'Market, neighbourhood or campus name if mentioned, else empty string' },
          isCampus: { type: 'boolean', description: 'True if delivery is inside a university campus' },
          items: { type: 'array', items: { type: 'string' }, description: 'Shopping list, one plain string per item' },
          estimatedBudgetNgn: { type: 'integer', description: 'Rough item budget in whole naira, 0 if unknown' },
        },
        required: ['title', 'city', 'area', 'isCampus', 'items', 'estimatedBudgetNgn'],
      },
    },
  },
};

/**
 * AppSync invokes this Lambda for the `draftErrand` query.
 * Failures come back as data ({ error }) so the client can show a plain message
 * instead of a bare GraphQL error.
 */
export const handler: Schema['draftErrand']['functionHandler'] = async (event) => {
  const text = (event.arguments.text ?? '').trim().slice(0, MAX_INPUT_CHARS);
  if (!text) return { error: 'Write a sentence or two first.' };

  try {
    const response = await bedrock.send(
      new ConverseCommand({
        modelId: MODEL_ID,
        system: [{ text: SYSTEM_PROMPT }],
        messages: [{ role: 'user', content: [{ text }] }],
        inferenceConfig: { maxTokens: 600, temperature: 0.2 },
        toolConfig: { tools: [draftTool], toolChoice: { tool: { name: 'draft_errand' } } },
      }),
    );
    const content = response.output?.message?.content ?? [];
    const raw = content.find((b) => b.toolUse)?.toolUse?.input ?? jsonFromText(content);
    if (!raw || typeof raw !== 'object') return { error: 'The model returned no draft.' };
    return clean(raw as Record<string, unknown>);
  } catch (e) {
    // Name, message and HTTP status only: never the request text.
    const meta = e instanceof Error ? { name: e.name, message: e.message, status: (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode } : { message: String(e) };
    console.error('bedrock_call_failed', JSON.stringify({ modelId: MODEL_ID, ...meta }));
    return { error: reason(e) };
  }
};

/** Fallback for models that answer in prose with a JSON object inside. */
function jsonFromText(content: ContentBlock[]): unknown {
  const text = content.map((b) => b.text ?? '').join('\n');
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

/** Model output is untrusted: coerce every field to the shape the form expects. */
function clean(raw: Record<string, unknown>): Draft {
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const items = Array.isArray(raw.items)
    ? raw.items.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim().slice(0, 80)).slice(0, 20)
    : [];
  const budget = typeof raw.estimatedBudgetNgn === 'number' && Number.isFinite(raw.estimatedBudgetNgn) ? Math.max(0, Math.round(raw.estimatedBudgetNgn)) : 0;
  return {
    title: str(raw.title, 60),
    city: str(raw.city, 40),
    area: str(raw.area, 60),
    isCampus: raw.isCampus === true,
    items,
    estimatedBudgetNgn: budget,
  };
}

/** Short, user-safe reason. Never echoes the request text. */
function reason(e: unknown): string {
  const name = e instanceof Error ? e.name : '';
  const message = e instanceof Error ? e.message : String(e);
  if (name === 'AccessDeniedException') return `Amazon Bedrock access to ${MODEL_ID} is not enabled for this account.`;
  if (name === 'ThrottlingException') return `Amazon Bedrock is busy (${message}). Try again in a few seconds.`;
  if (name === 'ValidationException') return `Amazon Bedrock rejected the request: ${message}`;
  if (name === 'ResourceNotFoundException') return `Model ${MODEL_ID} is not available in this region.`;
  return message || 'Unknown error from Amazon Bedrock.';
}
