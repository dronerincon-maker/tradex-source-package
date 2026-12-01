# Voice application and Prop Oracle

The shared voice console adapts the supplied `/Users/chase/Downloads/voice-agent/` interaction: a central voice presence, status feedback, spoken prompts, transcript, and a text alternative. Current Founder Pro instructions take precedence over the asset's older pricing, firm eligibility, qualification, or booking examples.

## Current behavior

The application asks about workflow, firm/platform, account count, bottleneck, timing, and the annual commitment. The user can answer by voice, text, or suggested answer. Contact details are optional and collected after the workflow questions. The review is editable. “Open application email” prepares a draft addressed to ai@tradexlabs.io; the visitor sends it from their email app. There is no automatic lead submission, seat reservation, payment, or booking.

Both experiences are labelled **GUIDED VOICE** until an AI endpoint is configured. Spoken output uses browser speech synthesis. Transcription uses the browser's SpeechRecognition implementation where available. Browser support varies, and some implementations send speech to their provider. No audio is recorded or stored by this application. The microphone only starts after an explicit voice action. Recognition stops when the console leaves view, the page is hidden, the session ends, or the component unmounts. Starting another console releases the previous one.

The application owns its question order, optional contact step, review and draft creation. A model can acknowledge workflow answers but cannot control this flow. Contact fields are never sent to the model. Prop Oracle can use the configured model for product-context questions. Neither interface has an order path or live firm-policy retrieval.

## Requested model

Requested artifact: [Huihui DeepSeek V4 Flash Q2 0731 GGUF](https://huggingface.co/huihui-ai/Huihui-DeepSeek-V4-Flash-0731-abliterated-GGUF/blob/main/DeepSeek-V4-Flash-Q2-0731.gguf). The listed file is 86.7 GB, before runtime and context memory. The exact artifact was not installed or launched on the user's Mac. No other model was substituted.

`llama-cli` is an interactive CLI, not an HTTP endpoint for a Vercel web application. Run a compatible current `llama-server` on a separately provisioned host with sufficient memory. After obtaining the actual file, an example server command is:

```sh
llama-server \
  -m /absolute/path/DeepSeek-V4-Flash-Q2-0731.gguf \
  --alias tradex-concierge \
  --host 127.0.0.1 \
  --port 8080 \
  -c 262144
```

The requested context size is preserved in this example. Actual hardware capacity and model support must be verified on that host. The funnel only sends short bounded conversations. Put the server behind an authenticated HTTPS gateway before connecting the public site. Do not expose a raw unauthenticated model server. See [llama.cpp server documentation](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md).

## Server-only configuration

Copy `.env.example` to a local environment file for development, or configure these variables on the Vercel project:

```dotenv
VOICE_MODEL_BASE_URL=https://your-model-gateway.example/v1
VOICE_MODEL_API_KEY=your-server-side-gateway-key
VOICE_MODEL_ID=tradex-concierge
```

The base URL includes `/v1`. The adapter calls `/chat/completions`. Production requires HTTPS. HTTP is accepted only for loopback during development. No variables use `NEXT_PUBLIC_`. Redeploy after configuring production variables.

`GET /api/voice/respond` exposes only whether configuration exists. It does not expose the URL, key, or prove provider health. Successful conversations show **AI ENABLED**. Provider failures return the prepared response and show **GUIDED FALLBACK**. The live GGUF service remains pending until a hosted endpoint is supplied and verified.

## Validation and operational limits

`node scripts/validate-voice.cjs` tests contact normalization, draft encoding, body limits, same-origin validation, rejection of contact fields in intake model requests, server-owned roles, provider errors, empty responses, and throttling without network requests.

Requests are bounded to 12 KB; conversation history is limited to six messages, and provider calls time out after 18 seconds. The route has a small in-memory per-IP throttle. Vercel instances do not share that state, so enforce durable rate limits and spend limits at the model gateway when enabling live inference. The app does not write transcripts to storage. Any model gateway may have its own retention settings; review those before enabling it.

Browser UI checks cover typed intake, consent and decline paths, editing and copying, simulated speech turn-taking, and failure handling. Simulated browser speech tests do not establish microphone accuracy on every device. See [SpeechRecognition compatibility](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

## ElevenLabs fit assessment update

The new Founder Pro entry point is the ElevenLabs fit-specialist UI with the supplied OGL orb. The integration is implemented but **not activated**, pending ElevenLabs agent/key configuration. The guided browser voice/text flow remains the explicit fallback and Prop Oracle still uses its existing guided/model adapter. Its questions now include operating discipline and risk responsibility, for eight total topics. See [ElevenLabs activation handoff](elevenlabs/README.md) for the completed prompt, tool schema, provisioning script and exact remaining steps. Do not describe the fit specialist as a human or a connected service until provider testing passes.
