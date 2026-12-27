import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

export function getCandidateGeminiModels() {
  return Array.from(
    new Set(
      [
        env.geminiModel,
        'gemini-3.8-flash',
        'gemini-3.5-flash-lite',
        'gemini-flash-lite-latest',
        'gemini-flash-latest',
      ].filter(Boolean)
    )
  );
}

/**
 * Calls Google Gemini with a strict per-model AbortController timeout
 * and clean failover across supported models so transient 503/high-demand
 * spikes never hang the request indefinitely.
 */
export async function generateGeminiJson(prompt, { timeoutMs = 15000, temperature = 0.1 } = {}) {
  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const candidates = getCandidateGeminiModels();
  let lastError = null;

  for (const modelName of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          temperature,
          responseMimeType: 'application/json',
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timer);

      const text = response?.text || '';
      if (!text.trim()) {
        throw new Error(`Gemini model "${modelName}" returned an empty response.`);
      }
      return { text, modelName };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const msg = String(err?.message || '').replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]');

      // Do not retry other models on invalid/unauthorized API key
      if (
        err?.status === 401 ||
        err?.status === 403 ||
        /API_KEY_INVALID|invalid api key|permission denied/i.test(msg)
      ) {
        break;
      }
      console.warn(`[AI SERVICE] Gemini model "${modelName}" failed (${err?.status || 'timeout/err'}): ${msg.slice(0, 140)}`);
    }
  }

  throw lastError || new Error('All configured Gemini models failed.');
}
