const ApiError = require('../../utils/ApiError');

// Calls an AI provider's HTTP API and converts network/provider failures into safe, user-facing errors.
async function postJSON(url, { headers, body, timeoutMs, providerName }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError(504, 'The AI assistant took too long to respond. Please try again.', { code: 'AI_TIMEOUT' });
    }
    throw new ApiError(502, `Could not reach the ${providerName} service. Check the server's internet connection.`, {
      code: 'AI_UNREACHABLE',
    });
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const providerMessage = data?.error?.message || response.statusText;
    console.error(`[ai] ${providerName} error ${response.status}: ${providerMessage}`);

    if (response.status === 429) {
      throw new ApiError(429, 'The AI usage limit has been reached. Please wait a little and try again.', {
        code: 'AI_RATE_LIMITED',
      });
    }
    if ([400, 401, 403, 404].includes(response.status)) {
      throw new ApiError(
        502,
        `The ${providerName} service rejected the request. The administrator should check the API key and model name in backend/.env.`,
        { code: 'AI_PROVIDER_REJECTED' }
      );
    }
    throw new ApiError(502, `The ${providerName} service is temporarily unavailable. Please try again later.`, {
      code: 'AI_PROVIDER_ERROR',
    });
  }

  return data;
}

module.exports = { postJSON };
