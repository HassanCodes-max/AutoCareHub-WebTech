const { env } = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const gemini = require('./geminiProvider');
const openai = require('./openaiProvider');

const PROVIDERS = { gemini, openai };

// Adding another provider only requires a module with a `generate()` function and an entry here.
function getProviderConfig() {
  const name = PROVIDERS[env.ai.provider] ? env.ai.provider : 'gemini';
  const apiKey = name === 'openai' ? env.ai.openaiApiKey : env.ai.geminiApiKey;
  const model = name === 'openai' ? env.ai.openaiModel : env.ai.geminiModel;
  return { name, label: PROVIDERS[name].label, apiKey, model };
}

function getStatus() {
  const { name, label, apiKey, model } = getProviderConfig();
  return {
    configured: Boolean(apiKey),
    provider: name,
    providerLabel: label,
    model: apiKey ? model : null,
  };
}

async function generateReply({ systemPrompt, history, message }) {
  const config = getProviderConfig();
  if (!config.apiKey) {
    const keyName = config.name === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
    throw new ApiError(503, `The AI assistant is not configured yet. Set ${keyName} in backend/.env and restart the server.`, {
      code: 'AI_NOT_CONFIGURED',
    });
  }
  return PROVIDERS[config.name].generate({
    apiKey: config.apiKey,
    model: config.model,
    timeoutMs: env.ai.timeoutMs,
    systemPrompt,
    history,
    message,
  });
}

module.exports = { getStatus, generateReply };
