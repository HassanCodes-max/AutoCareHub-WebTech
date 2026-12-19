const ApiError = require('../../utils/ApiError');
const { postJSON } = require('./httpClient');

async function generate({ apiKey, model, timeoutMs, systemPrompt, history, message }) {
  const data = await postJSON('https://api.openai.com/v1/chat/completions', {
    providerName: 'OpenAI',
    timeoutMs,
    headers: { Authorization: `Bearer ${apiKey}` },
    body: {
      model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: message },
      ],
    },
  });

  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new ApiError(502, 'The AI assistant returned an empty response. Please try again.', { code: 'AI_EMPTY' });
  }
  return text;
}

module.exports = { name: 'openai', label: 'OpenAI', generate };
