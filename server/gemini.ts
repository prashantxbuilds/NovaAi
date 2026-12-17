import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI responses.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface HistoryTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamGeminiChatOptions {
  history: HistoryTurnInput[];
  systemInstruction?: string;
  onDelta: (chunk: string) => void;
}

export async function streamGeminiChat({
  history,
  systemInstruction,
  onDelta,
}: StreamGeminiChatOptions): Promise<string> {
  const ai = getGeminiClient();

  const turns = history.map((msg) => ({
    type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: msg.content }],
  }));

  const instruction = [
    'You are Nova, a calm, helpful, concise AI assistant.',
    systemInstruction?.trim() ? `Project context: ${systemInstruction.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const stream = await ai.interactions.create({
    model: DEFAULT_MODEL,
    input: turns,
    system_instruction: instruction,
    generation_config: { thinking_level: 'low' },
    stream: true,
    store: false,
  });

  let fullText = '';
  for await (const event of stream) {
    if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
      fullText += event.delta.text;
      onDelta(event.delta.text);
    }
  }

  return fullText;
}

export async function generateGeminiTitle(prompt: string): Promise<string> {
  const ai = getGeminiClient();
  const cleanPrompt = prompt.trim().slice(0, 400);

  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    input: cleanPrompt,
    system_instruction:
      'Generate a crisp 3 to 6 word title summarizing the user message. Return only the plain title text without quotes or trailing punctuation.',
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const rawTitle = (interaction.output_text ?? '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return rawTitle.slice(0, 64) || 'New conversation';
}
