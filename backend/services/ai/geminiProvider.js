const ApiError = require('../../utils/ApiError');
const { postJSON } = require('./httpClient');

async function generate({ apiKey, model, timeoutMs, systemPrompt, history, message }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const contents = [
    ...history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const data = await postJSON(url, {
    providerName: 'Gemini',
    timeoutMs,
    headers: { 'x-goog-api-key': apiKey },
    body: {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
    },
  });

  const candidate = data?.candidates?.[0];
  const text = (candidate?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();

  if (!text) {
    if (data?.promptFeedback?.blockReason || candidate?.finishReason === 'SAFETY') {
      throw new ApiError(422, 'The AI provider declined to answer this question. Please rephrase it.', {
        code: 'AI_BLOCKED',
      });
    }
    throw new ApiError(502, 'The AI assistant returned an empty response. Please try again.', { code: 'AI_EMPTY' });
  }
  return text;
}

module.exports = { name: 'gemini', label: 'Google Gemini', generate };
