import 'server-only';

/**
 * Capa de IA multi-proveedor con respaldo automático.
 *
 * Soporta proveedores compatibles con la API de OpenAI (Gemini, Groq, OpenRouter) y Claude (Anthropic).
 * Se usan los que tengan API key configurada, en el orden de LLM_PROVIDERS
 * (por defecto: groq, gemini, openrouter, anthropic). Si uno falla o se queda sin cuota (429),
 * se intenta con el siguiente.
 */

export type ToolDef = {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema
};

// extra: datos propios del proveedor que hay que devolver tal cual (p. ej. thought_signature de Gemini)
export type ToolCall = { id: string; name: string; arguments: Record<string, unknown>; extra?: unknown };

// Formato interno de mensajes (estilo OpenAI)
export type LlmMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

export type ChatOptions = {
  system: string;
  messages: LlmMessage[];
  tools?: ToolDef[];
  forceTool?: string; // obliga a usar esta herramienta (para salidas estructuradas)
  maxTokens?: number;
  purpose?: 'chat' | 'generator';
};

export type ChatResult = { text: string; toolCalls: ToolCall[]; provider: string; model: string };

type Provider = {
  id: string;
  key: string; // id + modelo, para la pausa por cuota
  kind: 'openai' | 'anthropic';
  baseUrl: string;
  apiKey: string | undefined;
  chatModel: string;
  generatorModel: string;
};

function providers(): Provider[] {
  const env = process.env;
  const all: Record<string, Provider> = {
    gemini: {
      id: 'gemini',
      key: 'gemini',
      kind: 'openai',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKey: env.GEMINI_API_KEY,
      chatModel: env.GEMINI_MODEL || 'gemini-flash-latest',
      generatorModel: env.GEMINI_MODEL_GENERATOR || env.GEMINI_MODEL || 'gemini-flash-latest',
    },
    openrouter: {
      id: 'openrouter',
      key: 'openrouter',
      kind: 'openai',
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: env.OPENROUTER_API_KEY,
      chatModel: env.OPENROUTER_MODEL || 'openrouter/free',
      generatorModel: env.OPENROUTER_MODEL_GENERATOR || env.OPENROUTER_MODEL || 'openrouter/free',
    },
    anthropic: {
      id: 'anthropic',
      key: 'anthropic',
      kind: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      apiKey: env.ANTHROPIC_API_KEY,
      chatModel: env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      generatorModel: env.ANTHROPIC_MODEL_GENERATOR || 'claude-sonnet-5-5',
    },
  };
  // Groq limita por modelo: usamos varios modelos como respaldo entre sí
  const groqModels = (env.GROQ_MODELS || env.GROQ_MODEL || 'openai/gpt-oss-120b,llama-3.3-70b-versatile,openai/gpt-oss-20b')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const groq: Provider[] = groqModels.map((m) => ({
    id: 'groq',
    key: `groq:${m}`,
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    apiKey: env.GROQ_API_KEY,
    chatModel: m,
    generatorModel: m,
  }));

  const order = (env.LLM_PROVIDERS || 'groq,gemini,openrouter,anthropic')
    .split(',')
    .map((s) => s.trim().toLowerCase());
  const list: Provider[] = [];
  for (const id of order) {
    if (id === 'groq') list.push(...groq);
    else if (all[id]) list.push(all[id]);
  }
  return list.filter((p) => p.apiKey);
}

// Proveedores sin cuota se saltan un rato (memoria por instancia del servidor)
const cooldownUntil = new Map<string, number>();
const LONG_COOLDOWN_MS = 5 * 60 * 1000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Si el proveedor dice "try again in 1.2s", devuelve esos milisegundos. */
function retryAfterMs(msg: string): number | null {
  const m = msg.match(/try again in ([\d.]+)\s*(ms|s|m)/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === 'ms' ? n : m[2] === 'm' ? n * 60000 : n * 1000;
}

export async function chat(opts: ChatOptions): Promise<ChatResult> {
  const configured = providers();
  if (!configured.length) {
    throw new Error(
      'No hay proveedor de IA configurado. Agrega GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY o ANTHROPIC_API_KEY.'
    );
  }
  const now = Date.now();
  const available = configured.filter((p) => (cooldownUntil.get(p.key) ?? 0) < now);
  const list = available.length ? available : configured; // si todos están en pausa, intentamos igual

  const errors: string[] = [];
  for (const p of list) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const t0 = Date.now();
      try {
        const r = p.kind === 'anthropic' ? await callAnthropic(p, opts) : await callOpenAI(p, opts);
        console.info(`[llm] ${p.key} ${Date.now() - t0}ms${r.toolCalls.length ? ' (herramienta)' : ''}`);
        return r;
      } catch (e) {
        const msg = `${p.key} (${Date.now() - t0}ms): ${(e as Error).message}`;
        console.warn('[llm] falló →', msg.slice(0, 400));
        const wait = retryAfterMs(msg);
        // Límite por minuto con espera corta: esperamos y reintentamos el mismo modelo una vez
        if (/HTTP 429/.test(msg) && wait !== null && wait <= 6000 && attempt === 0) {
          await sleep(wait + 250);
          continue;
        }
        if (/HTTP 429/.test(msg)) {
          cooldownUntil.set(p.key, Date.now() + (wait !== null ? Math.min(wait + 1000, LONG_COOLDOWN_MS) : 60000));
        } else if (/HTTP 503|timeout/i.test(msg)) {
          cooldownUntil.set(p.key, Date.now() + 60000);
        }
        errors.push(msg.slice(0, 200));
        break;
      }
    }
  }
  throw new Error(`Todos los proveedores fallaron. ${errors.join(' | ')}`);
}

// ---------- Proveedores compatibles con OpenAI (Gemini, Groq, OpenRouter) ----------

async function callOpenAI(p: Provider, o: ChatOptions): Promise<ChatResult> {
  const model = o.purpose === 'generator' ? p.generatorModel : p.chatModel;
  const messages = [
    { role: 'system', content: o.system },
    ...o.messages.map((m) => {
      if (m.role === 'assistant' && m.tool_calls?.length) {
        return {
          role: 'assistant',
          content: m.content || null,
          tool_calls: m.tool_calls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
            ...(tc.extra ? { extra_content: tc.extra } : {}),
          })),
        };
      }
      return m;
    }),
  ];

  const body: Record<string, unknown> = { model, messages, max_tokens: o.maxTokens ?? 800 };
  // Razonamiento al mínimo: en atención a clientes importa más la rapidez. Configurable con LLM_REASONING_EFFORT.
  if (p.id === 'gemini' || (p.id === 'groq' && /gpt-oss/.test(model)))
    body.reasoning_effort = process.env.LLM_REASONING_EFFORT || 'low';
  if (o.tools?.length) {
    body.tools = o.tools.map((t) => ({
      type: 'function',
      function: { name: t.name, description: t.description, parameters: t.parameters },
    }));
    if (o.forceTool) body.tool_choice = { type: 'function', function: { name: o.forceTool } };
  }

  const res = await fetch(`${p.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${p.apiKey}`,
      ...(p.id === 'openrouter' ? { 'X-Title': 'Agentes IA' } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(o.purpose === 'generator' ? 60000 : 20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const msg = data.choices?.[0]?.message;
  if (!msg) throw new Error('Respuesta vacía');

  const toolCalls: ToolCall[] = (msg.tool_calls ?? []).map(
    (tc: { id?: string; function: { name: string; arguments: string | object }; extra_content?: unknown }, i: number) => ({
      id: tc.id || `call_${i}_${Date.now()}`,
      name: tc.function.name,
      arguments: parseArgs(tc.function.arguments),
      ...(tc.extra_content ? { extra: tc.extra_content } : {}),
    })
  );
  const text = typeof msg.content === 'string' ? stripThinking(msg.content) : '';
  return { text, toolCalls, provider: p.id, model };
}

function parseArgs(a: string | object): Record<string, unknown> {
  if (typeof a === 'object' && a) return a as Record<string, unknown>;
  try {
    return JSON.parse(a as string);
  } catch {
    return {};
  }
}

/** Algunos modelos abiertos devuelven su razonamiento entre <think>…</think>; lo quitamos. */
function stripThinking(s: string): string {
  return s.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

// ---------- Claude (Anthropic) ----------

async function callAnthropic(p: Provider, o: ChatOptions): Promise<ChatResult> {
  const model = o.purpose === 'generator' ? p.generatorModel : p.chatModel;

  // Convertimos el formato interno al de Anthropic (los resultados de herramientas van en un mensaje "user")
  const messages: { role: 'user' | 'assistant'; content: unknown }[] = [];
  for (const m of o.messages) {
    if (m.role === 'tool') {
      const block = { type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content };
      const last = messages[messages.length - 1];
      if (last?.role === 'user' && Array.isArray(last.content)) (last.content as unknown[]).push(block);
      else messages.push({ role: 'user', content: [block] });
    } else if (m.role === 'assistant' && m.tool_calls?.length) {
      messages.push({
        role: 'assistant',
        content: [
          ...(m.content ? [{ type: 'text', text: m.content }] : []),
          ...m.tool_calls.map((tc) => ({ type: 'tool_use', id: tc.id, name: tc.name, input: tc.arguments })),
        ],
      });
    } else {
      messages.push({ role: m.role as 'user' | 'assistant', content: m.content });
    }
  }

  const body: Record<string, unknown> = {
    model,
    max_tokens: o.maxTokens ?? 800,
    system: o.system,
    messages,
  };
  if (o.tools?.length) {
    body.tools = o.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }));
    if (o.forceTool) body.tool_choice = { type: 'tool', name: o.forceTool };
  }

  const res = await fetch(`${p.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': p.apiKey!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(o.purpose === 'generator' ? 90000 : 45000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as {
    content: ({ type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> })[];
  };

  const text = data.content
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  const toolCalls = data.content
    .filter((b): b is { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> } => b.type === 'tool_use')
    .map((b) => ({ id: b.id, name: b.name, arguments: b.input }));
  return { text, toolCalls, provider: p.id, model };
}
