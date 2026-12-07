# Chapterdesk Studio

A hosted instructor workspace and mobile student reader for CFA and FRM preparation. Visitors can open the sample lessons and take a quiz without installing software. Sign in with ChatGPT to create a private library. The original desktop edition uses a separate SQLite database. To import an old reading or guide, paste its extracted text or upload its Markdown export as source.

## Pilot workflow

1. Choose **Create chapter** and an exam level. Upload a text-based PDF, DOCX, TXT or Markdown file, or paste notes. Check the extracted text, especially mathematical notation and tables. OCR and image-only equations require transcription.
2. Use **Build quick study guide** for immediate extractive practice. For a generated lesson, copy the supplied prompt to your AI chat and import the JSON reply. Copying a prompt to an external service shares the source with that service.
3. If the operator configures a server-side OpenAI API key, **Generate with AI** sends the chapter directly to the provider. The default model is gpt-4.1-mini. Configure OPENAI_MODEL to override it. Never commit credentials. Provider billing is separate. The pilot limits calls to three per user per UTC day and twelve across the site per UTC day. Failed provider attempts consume budget.
4. Edit the guide and check the calculations, citations and answer key. Save edits, then publish. Publishing creates a read-only student link and a snapshot. Draft changes take effect for students when republished. Revocation disables the link. Readers can export a copy. Raw uploads stay in the browser; extracted text is saved in D1.
5. Students can switch between Lesson, Practice and Recall. Quiz answers are saved in that browser for that lesson. Sample lessons are original illustrations. The authoring library is limited to 100 chapters per account and individual readings to 160,000 characters and 12 MB.

## Development

Use Node.js 24 and npm. The hosted runtime uses Cloudflare Workers and D1 behind Sites authentication. Trust the identity headers only behind the Sites gateway. Keep local development on loopback.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_amusing_outlaw_kid.sql
npm run dev
```

Run the SQL once for a fresh local database. Local development supports the starter's local sign-in. Sites applies the committed SQL migrations to its hosted database during publication. Never point preview credentials at client data.

## Verification

```sh
npx tsc --noEmit
node --test tests/studio.test.mjs
npm run build
```

The integration suite runs the actual API handlers against SQLite using a D1 adapter, including ownership, optimistic concurrency, snapshot publication, revocation, generation limits and provider-response validation. The provider is mocked in automated tests. Recheck latency, provider spend, access controls and expected cohort size before committing to a client's service levels.
