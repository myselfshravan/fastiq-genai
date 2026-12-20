# FastIQ GenAI: one playground for 70+ LLMs from four providers

> **Bring your own keys and run any prompt on Groq, OpenAI, TogetherAI or Anyscale from one UI. Swap the model with one dropdown and save every answer to your own history.**

[![CI](https://github.com/myselfshravan/fastiq-genai/actions/workflows/ci.yml/badge.svg)](https://github.com/myselfshravan/fastiq-genai/actions/workflows/ci.yml)
![React 18](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore-ffca28?logo=firebase&logoColor=black)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live playground: [fastiq.vercel.app](https://fastiq.vercel.app)**

---

## What it does

FastIQ is a multi-provider LLM workbench that runs in your browser. Sign in, paste your provider API keys once, and you get:

- **70+ models from four providers in one dropdown.** Llama 3 8B/70B, Mixtral 8x7B/8x22B, Gemma, GPT-4 Turbo, DBRX, DeepSeek Coder, Qwen 1.5, Yi-34B, WizardLM-2 and more, on Groq, OpenAI, TogetherAI and Anyscale.
- **Nine prompt templates for common jobs.** Expert Q&A, grammar rewrite, a "three experts" tree-of-thought prompt, YouTube transcript summaries, candidate-vs-JD assessment, JD generator, a jokes generator and more. Each template has its own system prompt and form fields.
- **Instant model A/B.** Run the same template with the same input on Llama-3-70B on Groq, then on GPT-4 Turbo, and compare the answer, tokens and latency.
- **Usage at a glance.** Every response shows the model, prompt and completion tokens, and wall-clock time when the provider reports it. Groq does.
- **A saved history.** Give a response a title and it's stored in Firestore under your account. Browse it later by date.

## Why it's cool

- **One adapter covers every provider.** Each provider speaks the OpenAI `/v1/chat/completions` protocol, so FastIQ keeps one code path (`src/utils/apiCalls.js`). Adding a provider means adding one URL.
- **No backend.** Requests go straight from your browser to the provider with your key. FastIQ never proxies or logs your prompts.
- **Fast on Groq.** Llama-3-70B on Groq returns in well under a second, and FastIQ shows the timing for every response.
- **Small, tested core.** Template filling, request building and provider error handling are pure functions with unit tests. CI runs lint, tests and a production build on every push.

## How it works

```mermaid
flowchart LR
    U[You] -->|Google or email sign-in| A[Firebase Auth]
    U --> P[Playground<br/>template + provider + model]
    A --> F[(Firestore<br/>users/uid: API keys, saved responses)]
    F -->|your keys| P
    P -->|fillTemplate + buildChatRequest| C[callChatCompletion]
    C -->|Bearer key| G[Groq]
    C --> O[OpenAI]
    C --> T[TogetherAI]
    C --> Y[Anyscale]
    G & O & T & Y -->|choices + usage| R[Rendered Markdown<br/>+ usage panel]
    R -->|Save response| F
    F --> H[History page]
```

| Path | Role |
| --- | --- |
| `src/pages/playground.jsx` | Template, provider and model picker, the form, the response and the usage panel |
| `src/utils/apiCalls.js` | Endpoint map, template filling, request building, error surfacing |
| `src/utils/templates.js` | The nine prompt templates: system prompt plus form fields |
| `src/pages/profile.jsx` | Where you save your per-provider API keys (stored in Firestore) |
| `src/pages/history.jsx` | Saved responses grouped by date, with Markdown rendering |
| `src/firebaseconfig.js` | Firebase app, Auth and Firestore setup, read from `VITE_*` env vars |

## Quickstart

You need Node 18+ and a Firebase project with **Authentication** (Google and Email/Password) and **Cloud Firestore** enabled.

```bash
git clone https://github.com/myselfshravan/fastiq-genai.git
cd fastiq-genai
npm install
cp .env.example .env      # then fill in your Firebase web-app config
npm run dev               # http://localhost:5173
```

Then sign in, open **Profile**, paste the API key for at least one provider, open **Playground** and press Submit.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Production build into `dist/` (deployed on Vercel, SPA rewrite in `vercel.json`) |
| `npm run lint` | ESLint with zero warnings allowed |
| `npm test` | Vitest unit tests for the LLM call layer |

## Tech stack

React 18, Vite 5, Tailwind CSS, Headless UI and Heroicons, Framer Motion, React Router 6, Firebase Auth and Firestore Lite, Showdown for Markdown, Vitest, ESLint, GitHub Actions, Vercel.

## Roadmap

- Streaming responses (SSE) for typing-speed output
- Side-by-side compare: one prompt, N models, run in parallel
- Refresh the model catalogue (Groq's newer Llama 3.x, GPT-4o family) and swap Anyscale for a live provider
- Store API keys only on the device (option to skip Firestore)

## License

[MIT](LICENSE) © 2024 Shravan Revanna
