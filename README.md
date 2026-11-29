# Gaon ki Awaaz

A voice-first field notebook for village reporters. Start with a spoken eyewitness account, answer one question at a time, hear the resulting news brief, and approve or correct it before sharing.

## Start the prototype

Run from the repository root with Docker Compose v2.24 or later.

    docker compose up --build

Open http://localhost:3000 and allow microphone access. For a Docker-free start with Node.js 22 or later, run npm start. No package install, account, .env file, or secret is required to open the app.

## Try the voice workflow

1. Open the app in a current desktop Chrome browser. Hindi & Hinglish is the default. You can select another spoken language or choose Auto-detect.
2. Tap the large microphone, wait for the greeting to finish, and tell the story. Pause for about five seconds to finish the initial account, or tap the microphone again.
3. Answer each follow-up. Say “skip” or use the answer buttons if you cannot confirm a detail. After two unclear replies the interview moves on and leaves that detail unconfirmed. You can also import a short recording for each turn.
4. Listen to the brief. Say a correction such as “Not two, three children were injured.” Listen again and say “correct.”
5. Say “save” to keep the draft, “send by email,” or “send on WhatsApp.” Confirm before the report is handed off.

An example account is “A bridge collapsed in Rampur this morning. Two children were injured. The village head told me they had asked for repairs.” Replies can include “Yes,” “Around 8 a.m.,” and “We asked for repairs three years ago,” when asked for the source's exact words.

## Prototype behavior

- Hindi and Hinglish use [Oriserve Swift](https://huggingface.co/Hirecentive-D3l/Whisper-Hindi2Hinglish-Swift-ONNX), an Apache-2.0 model tuned for noisy Indian speech and code switching. It writes Hindi in Latin script. English and Marathi can use Whisper Base. The recognition runtime and weights download on first use and are cached when browser storage allows. Start online for the first report. A supported browser supplies optional streaming speech recognition. Use that service for live Odia recognition. Browser speech recognition requires connectivity and may send audio to the browser vendor.
- The notebook stores drafts and pending audio in this browser. If processing stops before a turn can be transcribed, reopen the draft and choose Retry saved audio. Local data belongs to the browser profile and can be cleared with site data.
- The interview asks about the incident, place, time, consequences, and sources. It requests confirmation of place and impact when present and quotes only an attributed source that spoke directly to the reporter. Report labels follow the configured publication language. Evidence and quotations retain their original wording in mixed-language reports.
- Read-back uses [Ninada](https://huggingface.co/gnumanth/ninada) voices, by Hemanth H M, with weights licensed CC BY 4.0. The browser voice can speak while the local pack is loading or if synthesis fails. Recognition accuracy varies by device, accent, and noise.
- The no-key sharing path opens an email or WhatsApp draft. The reporter checks the recipient and sends from that app. A browser may require a tap to open the WhatsApp draft. The notebook never displays those handoffs as delivered.
- Optional newsroom email sends directly to a single configured editor after approval and confirmation. A provider receipt means the service accepted the email. It does not establish inbox delivery.

## Optional newsroom setup

Copy .env.example to .env for local development or set the same variables in Vercel. Store secret values only on the server. Leave every value unset to use the keyless mode.

| Variable | Purpose |
| --- | --- |
| RESEND_KEY | A sending key from Resend |
| EDITOR_FROM | A verified sender address |
| EDITOR_TO | The newsroom recipient |
| DESK_CODE | A long random access code shared only with authorized reporters |
| MODEL_KEY | Optional token for a hosted open-weight extraction model |
| MODEL_ENDPOINT | Its chat completion endpoint |
| MODEL_NAME | The model identifier, for example a supported Qwen Instruct model |

Enter the desk code under Settings for the current session. When hosted extraction is configured and a desk code is entered, the text of the initial account is sent to that selected service. The server accepts only bounded spans already present in the account. Audio stays in the browser on the default recognition path.

For Vercel, deploy this repository at its root with the included configuration. The main screen is served from public and the optional newsroom integration is served at /api/desk.
