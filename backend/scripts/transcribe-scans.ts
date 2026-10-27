/**
 * Transcribes scanned reference PDFs (no text layer) to Markdown with Muse vision, one paid call per
 * file. For reference material the teacher supplied; never run in a loop or in tests.
 * Usage: node --use-system-ca --import tsx scripts/transcribe-scans.ts <pdf> [<pdf> …]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { z } from 'zod';
import { loadServerConfig } from '../src/config.ts';

const PageSchema = z.strictObject({ pages: z.array(z.strictObject({ page: z.int().min(1), markdown: z.string().min(1) })).min(1).max(60) });
const RULES = [
  'Transcribe this scanned school mathematics document into Markdown, page by page, as faithfully as you can.',
  'Keep question numbers, sub-parts, marks, instructions and tables. Write maths in plain text with ^ for powers, / for fractions and √ for roots (for example x^2 + 3x = 10, 3/4, √12).',
  'Describe each diagram briefly in square brackets, for example [Diagram: triangle ABC with AB = 5 cm]. Write [illegible] for anything you cannot read. Do not solve anything and do not add content.',
  'Leave out any person\'s handwriting answers, names of learners and contact numbers.',
];

const config = loadServerConfig().model;
if (config.provider !== 'meta' || !config.apiKey) throw new Error('Set MODEL_PROVIDER=meta and the API key in backend/.env.');
for (const file of process.argv.slice(2)) {
  const started = Date.now();
  const response = await fetch(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180_000),
    headers: { authorization: `Bearer ${config.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: config.modelId, stream: false, reasoning_effort: 'low', max_completion_tokens: 16_000,
      messages: [{ role: 'system', content: RULES.join('\n') }, { role: 'user', content: [
        { type: 'text', text: 'Transcribe every page of the attached PDF.' },
        { type: 'file', file: { filename: basename(file), file_data: `data:application/pdf;base64,${readFileSync(file).toString('base64')}` } },
      ] }],
      response_format: { type: 'json_schema', json_schema: { name: 'transcription', schema: z.toJSONSchema(PageSchema, { target: 'draft-7' }) } },
    }),
  });
  if (!response.ok) { console.log(`${basename(file)}: HTTP ${response.status}`); continue; }
  const body = await response.json() as { choices?: { finish_reason: string; message: { content: string | null } }[] };
  const choice = body.choices?.[0];
  if (!choice?.message.content || choice.finish_reason !== 'stop') { console.log(`${basename(file)}: incomplete (${choice?.finish_reason ?? 'none'})`); continue; }
  const parsed = PageSchema.safeParse(JSON.parse(choice.message.content));
  if (!parsed.success) { console.log(`${basename(file)}: unexpected shape`); continue; }
  const title = basename(file, '.pdf').replace(/_/g, ' ');
  const markdown = [`# ${title}`, '', `Source PDF: [${basename(file)}](${basename(file)}). The PDF is a scan with no text layer; this Markdown was transcribed by Muse (${config.modelId}) on ${new Date().toISOString().slice(0, 10)} and may contain reading errors — the PDF is the authority. Third-party school material from Sharebility Uganda (see ../../download_manifest.csv): use for question style only, do not copy items into the app.`, '',
    ...parsed.data.pages.flatMap((page) => [`## Page ${page.page}`, '', page.markdown.trim(), ''])].join('\n');
  writeFileSync(file.replace(/\.pdf$/i, '.md'), markdown);
  console.log(`${basename(file)}: ${parsed.data.pages.length} pages in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
