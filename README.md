# Gaon ki Awaaz

Gaon ki Awaaz is a voice-first reporting tool for rural journalists. Record an eyewitness account in Hindi or Hinglish, verify the details through spoken follow-ups, and listen to the news brief before approving it.

[Open Gaon ki Awaaz](https://gaon-ki-awaaz.vercel.app/)

## Start the prototype

Run from the repository root with Docker Compose v2.24 or later.

    docker compose up --build

Open http://localhost:3000 and allow microphone access. Browser microphone permission is separate for localhost and the live address. Use HTTPS if serving the Docker app to another device. Desktop Chrome is the reference browser for microphone testing. To test without granting microphone access, select “Try a practice recording” and answer with audio files. For a Docker-free start with Node.js 22 or later, run npm start. No package install, account, .env file, or secret is required to open the app.

## Try the voice workflow

1. Open the app in a current desktop Chrome browser. Hindi accuracy is the default. Select Hindi & Hinglish for code-switched speech or choose another language.
2. Tap the large microphone, wait for the greeting to finish, and tell the story. Pause for about five seconds to finish the initial account, or tap the microphone again.
3. Answer each follow-up. Say “skip” or use the answer buttons if you cannot confirm a detail. After two unclear replies the interview moves on and leaves that detail unconfirmed. You can also import a short recording for each turn.
4. Listen to the brief. Say a correction such as “Not two, three children were injured.” Listen again and say “correct.”
5. Say “save” to keep the draft, “send by email,” or “send on WhatsApp.” Confirm before the report is handed off.

An example account is “A bridge collapsed in Rampur this morning. Two children were injured. The village head told me they had asked for repairs.” Replies can include “Yes,” “Around 8 a.m.,” and “We asked for repairs three years ago,” when asked for the source's exact words.

## Prototype behavior

- The Hindi accuracy option runs [Indic Lekhan](https://huggingface.co/Henil1/indic-lekhan), a CC BY 4.0 Hindi Zipformer with approximately 28.5 MB of weights and a 13.8 MB browser runtime. Model and data attribution are listed in its model card. If the precision pack cannot load, the app uses the local Akshar model.
- [AksharSTT v4](https://huggingface.co/byteknotlabs/AksharSTT-V4) handles Hindi, Hinglish, and English in one 29.5 MB Apache-2.0 pack. Marathi and Odia use separate [Shruti](https://huggingface.co/udgamlabs/Shruti) packs. Each runs in the Cactus browser runtime. The browser downloads and verifies the selected pack on first use.
- The notebook stores drafts and pending audio in this browser. If processing stops before a turn can be transcribed, reopen the draft and choose Retry saved audio. Local data belongs to the browser profile and can be cleared with site data.
- The interview asks about the incident, place, time, consequences, and sources. It requests confirmation of place and impact when present and quotes only an attributed source that spoke directly to the reporter. Report labels follow the configured publication language. Evidence and quotations retain their original wording in mixed-language reports.
- Read-back uses [Ninada](https://huggingface.co/gnumanth/ninada) neural voices by Hemanth H M (CC BY 4.0 weights). Hindi and Hinglish interviews use bundled Hindi question recordings in both voice settings. The notebook shows the specific details that each question refers to. Full Hindi reports always use the natural voice, which can download a separate pack of approximately 22 MB on first use. If the browser blocks autoplay, tap Play to hear the report before the approval prompt.
- The Fact check tab shows the recorded wording and verification status. In review, select Correct on a field and speak its replacement. The revised brief goes back to review.
- The labeled practice recording is fictional and goes through the same local transcription and interview as an imported file. Practice briefs can be downloaded.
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

## Check the interview

Run npm test for the fact extraction, follow-up, verification, and correction checks.
