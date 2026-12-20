// Provider-agnostic helpers for calling OpenAI-compatible chat completion APIs.
// Every provider FastIQ supports speaks the same /v1/chat/completions protocol,
// so switching provider is just a different base URL and API key.

export const PROVIDER_ENDPOINTS = {
  Groq: "https://api.groq.com/openai/v1/chat/completions",
  OpenAI: "https://api.openai.com/v1/chat/completions",
  Anyscale: "https://api.endpoints.anyscale.com/v1/chat/completions",
  TogetherAI: "https://api.together.xyz/v1/chat/completions",
};

export const getEndpoint = (provider) => PROVIDER_ENDPOINTS[provider] || "";

const PLACEHOLDER = /\{(\w+)\}/g;

// Replace every {placeholder} in a template with the matching form value.
// Missing values become empty strings, never the literal text "undefined".
export const fillTemplate = (template, data = {}) =>
  template.replace(PLACEHOLDER, (_, key) => data[key] ?? "");

export const buildChatRequest = ({
  systemPrompt,
  userPrompt,
  model,
  temperature = 0.5,
}) => ({
  model,
  messages: [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ],
  temperature,
});

// Pull the assistant message out of a chat completion response, or throw an
// Error carrying the provider's own error message (bad key, unknown model...).
export const extractMessage = (data) => {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  const reason =
    data?.error?.message ||
    (typeof data?.error === "string" ? data.error : null) ||
    "Unexpected response from provider";
  throw new Error(reason);
};

export const callChatCompletion = async ({
  provider,
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  fetchImpl = fetch,
}) => {
  const endpoint = getEndpoint(provider);
  if (!endpoint) throw new Error(`Unknown provider: ${provider}`);
  if (!apiKey) throw new Error(`Add your ${provider} API key in Profile first`);
  if (!model) throw new Error("Pick a model first");

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(buildChatRequest({ systemPrompt, userPrompt, model })),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok && !data?.error) {
    throw new Error(`${provider} returned HTTP ${response.status}`);
  }
  return { data, message: extractMessage(data) };
};
