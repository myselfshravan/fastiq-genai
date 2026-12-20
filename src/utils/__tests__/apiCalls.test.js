import { describe, it, expect, vi } from "vitest";
import {
  getEndpoint,
  fillTemplate,
  buildChatRequest,
  extractMessage,
  callChatCompletion,
} from "../apiCalls";
import { NEW_TEMPLATES } from "../templates";

describe("getEndpoint", () => {
  it("routes every provider to an OpenAI-compatible endpoint", () => {
    for (const p of ["Groq", "OpenAI", "Anyscale", "TogetherAI"]) {
      expect(getEndpoint(p)).toMatch(/^https:\/\/.+\/chat\/completions$/);
    }
    expect(getEndpoint("Nope")).toBe("");
  });
});

describe("fillTemplate", () => {
  it("fills every placeholder", () => {
    expect(fillTemplate("Q: {q}\nCtx: {c}", { q: "why?", c: "sky" })).toBe(
      "Q: why?\nCtx: sky"
    );
  });

  it("does not crash on templates without placeholders", () => {
    expect(fillTemplate("plain text", {})).toBe("plain text");
  });

  it("never injects the literal string 'undefined'", () => {
    expect(fillTemplate("A {a} B {b}", { a: "x" })).toBe("A x B ");
  });

  it("keeps $-sequences in user input verbatim", () => {
    expect(fillTemplate("{q}", { q: "costs $& and $1" })).toBe("costs $& and $1");
  });

  it("fills every built-in template's placeholders", () => {
    for (const t of NEW_TEMPLATES) {
      const joined = t.instructions.join("\n---\n");
      const keys = [...joined.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      const data = Object.fromEntries(keys.map((k) => [k, `<${k}>`]));
      const out = fillTemplate(joined, data);
      expect(out).not.toMatch(/\{\w+\}/);
      keys.forEach((k) => expect(out).toContain(`<${k}>`));
    }
  });
});

describe("buildChatRequest / extractMessage", () => {
  it("builds a system + user chat request", () => {
    expect(
      buildChatRequest({ systemPrompt: "S", userPrompt: "U", model: "m" })
    ).toEqual({
      model: "m",
      messages: [
        { role: "system", content: "S" },
        { role: "user", content: "U" },
      ],
      temperature: 0.5,
    });
  });

  it("extracts the assistant reply", () => {
    expect(extractMessage({ choices: [{ message: { content: "hi" } }] })).toBe("hi");
  });

  it("surfaces the provider's error message", () => {
    expect(() =>
      extractMessage({ error: { message: "Invalid API Key" } })
    ).toThrow("Invalid API Key");
  });
});

describe("callChatCompletion", () => {
  const ok = (body, status = 200) =>
    vi.fn().mockResolvedValue({
      ok: status < 400,
      status,
      json: () => Promise.resolve(body),
    });

  it("POSTs to the provider with a bearer token and returns the reply", async () => {
    const fetchImpl = ok({ choices: [{ message: { content: "42" } }] });
    const { message } = await callChatCompletion({
      provider: "Groq",
      apiKey: "gsk_test",
      model: "llama3-70b-8192",
      systemPrompt: "S",
      userPrompt: "U",
      fetchImpl,
    });
    expect(message).toBe("42");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer gsk_test");
    expect(JSON.parse(init.body).model).toBe("llama3-70b-8192");
  });

  it("refuses to send a request without an API key or model", async () => {
    const fetchImpl = ok({});
    await expect(
      callChatCompletion({ provider: "OpenAI", apiKey: "", model: "gpt-4-turbo", fetchImpl })
    ).rejects.toThrow(/API key/);
    await expect(
      callChatCompletion({ provider: "OpenAI", apiKey: "k", model: "", fetchImpl })
    ).rejects.toThrow(/model/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports HTTP failures that carry no error body", async () => {
    await expect(
      callChatCompletion({
        provider: "TogetherAI",
        apiKey: "k",
        model: "m",
        fetchImpl: ok(null, 502),
      })
    ).rejects.toThrow("TogetherAI returned HTTP 502");
  });
});
