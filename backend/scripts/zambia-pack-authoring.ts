/**
 * Asks Muse (live, paid, one call per pack) to write the teaching wording for the Reception English plans in
 * src/content/zambia-ece/reception-english.ts. Each raw reply is saved; accepted wording is built into a full
 * pack, run through every pack check, rendered, and saved as <id>.text.json for the lead to review. Nothing
 * reaches the app until --save writes the reviewed files into reception-english-muse.ts. Never prints the key.
 *   Dry run (offline, placeholder wording): node --import tsx scripts/zambia-pack-authoring.ts --dry
 *   Live:    node --use-system-ca --import tsx scripts/zambia-pack-authoring.ts <out-dir> <competence-id>...
 *   Recheck: node --import tsx scripts/zambia-pack-authoring.ts --recheck <out-dir>   (saved replies, no call)
 *   Save:    node --import tsx scripts/zambia-pack-authoring.ts --save <out-dir> <competence-id>...
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEcePart } from '@somapath/shared';
import { loadServerConfig } from '../src/config.ts';
import { findZambiaEceRecord } from '../src/content/zambia-ece/bank.ts';
import { buildPack } from '../src/content/zambia-ece/builder.ts';
import { checkZambiaEceTeacherText } from '../src/content/zambia-ece/teacher-text-checks.ts';
import { RECEPTION_ENGLISH_PLANS, receptionEnglishContent, type MuseTeachingText, type ReceptionEnglishPlan } from '../src/content/zambia-ece/reception-english.ts';
import { ZAMBIA_ECE_APPROVED_PLACES, ZAMBIA_ECE_FICTIONAL_NAMES } from '../src/adapters/model-client/zambia-ece-authoring.ts';
import { createZambiaEcePdfRenderer } from '../src/adapters/pdf/zambia-ece-document.tsx';

const line = (max: number) => z.string().min(3).max(max);
function textSchema(plan: ReceptionEnglishPlan) {
  return z.strictObject({
    title: line(60), purpose: line(160),
    place: z.enum(ZAMBIA_ECE_APPROVED_PLACES), settingDescription: line(200),
    characters: z.tuple([z.enum(ZAMBIA_ECE_FICTIONAL_NAMES), z.enum(ZAMBIA_ECE_FICTIONAL_NAMES)]),
    materials: z.array(line(120)).min(2).max(3),
    preparation: z.array(line(150)).min(2).max(3),
    steps: z.array(line(200)).length(3),
    prompts: z.tuple([line(120), line(120), line(120)]),
    story: line(360),
    safetyNotes: z.array(line(140)).min(1).max(2),
    indicators: z.strictObject(Object.fromEntries(plan.indicators.map((indicator) => [indicator.key, line(90)]))),
    parent: z.strictObject({ title: line(60), purpose: line(150), materials: z.array(line(100)).min(1).max(2), steps: z.array(line(170)).min(2).max(3) }),
  });
}

const SYSTEM = [
  'You write the teaching wording for one Zambia early-childhood (Reception, 4–5 years) English activity pack.',
  'Write in British English for teachers who read it aloud to young children. Use short sentences, familiar words and one idea at a time.',
  'Use only the approved place and fictional names. Set the story in the chosen place; name both characters in the story.',
  'The steps are exactly three: "I do: …", "We do: …" and "You do with objects: …". Do not write a step for the picture sheet; the studio adds it.',
  'The story is 3 to 5 short sentences that show the characters doing the skill. It must not tell learners which picture to circle or give any answer from the sheet.',
  'Prompts are three short things the teacher says aloud. Do not name the correct picture for any row of the sheet.',
  'Write one short observation line for each indicator key, describing what the teacher sees the learner do.',
  'The take-home part is for a parent or carer at home: everyday household things only, no shopping, no screens, no small objects a child could swallow.',
  'Never ask for a child\'s or family\'s name, address, phone number or any personal details. No web links. Return only the requested JSON.',
].join('\n');

function messages(plan: ReceptionEnglishPlan) {
  const record = findZambiaEceRecord(plan.competenceId)!;
  return [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: JSON.stringify({
      competence: record.exactCompetence, learningActivities: record.exactLearningActivities, expectedStandard: record.exactExpectedStandard,
      focusOfThisPack: plan.facet, pictureSheetStep: plan.sheetStep,
      sheetPictures: [...new Set(plan.tasks.flatMap((task) => JSON.stringify(task).match(/[a-z]+-outline/g) ?? []))].map((key) => ZAMBIA_ECE_OBJECT_ICONS[key as keyof typeof ZAMBIA_ECE_OBJECT_ICONS].label),
      indicators: Object.fromEntries(plan.indicators.map((indicator) => [indicator.key, indicator.observes])),
      allowed: { places: ZAMBIA_ECE_APPROVED_PLACES, fictionalNames: ZAMBIA_ECE_FICTIONAL_NAMES },
    }) },
  ];
}

/** Checks the schema cannot express. Returns the first problem, or undefined. */
function wordingProblem(text: MuseTeachingText): string | undefined {
  if (text.characters[0] === text.characters[1]) return 'the two characters must be different';
  for (const name of text.characters) if (!text.story.includes(name)) return `the story does not name ${name}`;
  if (!text.story.includes(text.place)) return `the story is not set in ${text.place}`;
  const starts = ['I do:', 'We do:', 'You do with objects:'];
  if (text.steps.some((step, index) => !step.startsWith(starts[index]!))) return 'the steps must start "I do:", "We do:" and "You do with objects:"';
  return undefined;
}

const renderer = createZambiaEcePdfRenderer();
const pageCount = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
const PARTS: ZambiaEcePart[] = ['teacher-card', 'learner-sheet', 'observation-checklist', 'parent-take-home'];

/** Builds and checks the full pack, then confirms every part prints on one A4 page. */
async function verify(plan: ReceptionEnglishPlan, text: MuseTeachingText): Promise<string | undefined> {
  const problem = wordingProblem(text);
  if (problem) return problem;
  try {
    const pack = buildPack(findZambiaEceRecord(plan.competenceId)!, receptionEnglishContent(plan, text));
    const teacherText = checkZambiaEceTeacherText(pack)[0];
    if (teacherText) return `${teacherText.path}: ${teacherText.message}`;
    for (const part of PARTS) {
      const pages = pageCount(await renderer.render({ pack, part, reviewed: true }));
      if (pages !== 1) return `${part} prints on ${pages} pages`;
    }
  } catch (error) { return error instanceof Error ? error.message.slice(0, 400) : 'the pack could not be built'; }
  return undefined;
}

const PLACEHOLDER: MuseTeachingText = {
  title: 'Placeholder title', purpose: 'Placeholder purpose for a dry run.', place: 'Kasama', settingDescription: 'A placeholder setting.',
  characters: ['Musonda', 'Mapalo'], materials: ['Placeholder material one', 'Placeholder material two'], preparation: ['Prepare one.', 'Prepare two.'],
  steps: ['I do: show it.', 'We do: do it together.', 'You do with objects: try it.'], prompts: ['Prompt one.', 'Prompt two.', 'Prompt three.'],
  story: 'Musonda and Mapalo play in Kasama. They practise together.', safetyNotes: ['Use objects too large to swallow.'], indicators: {},
  parent: { title: 'At home', purpose: 'Practise at home.', materials: ['Things at home'], steps: ['Do one thing.', 'Do another thing.'] },
};

const args = process.argv.slice(2);
const plansFor = (ids: string[]) => ids.map((id) => { const plan = RECEPTION_ENGLISH_PLANS.find((item) => item.competenceId === id); if (!plan) throw new Error(`No plan for ${id}`); return plan; });
const contentOf = (file: string) => JSON.parse(readFileSync(file, 'utf8')).choices?.[0]?.message?.content as string | undefined;

if (args[0] === '--dry') {
  for (const plan of RECEPTION_ENGLISH_PLANS) console.log(`${plan.competenceId}: ${await verify(plan, PLACEHOLDER) ?? 'passes'}`);
} else if (args[0] === '--recheck') {
  const dir = args[1]!;
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.raw.json'))) {
    const plan = plansFor([file.replace('.raw.json', '')])[0]!;
    const parsed = textSchema(plan).safeParse(JSON.parse(contentOf(join(dir, file)) ?? 'null'));
    const problem = parsed.success ? await verify(plan, parsed.data as MuseTeachingText) : `schema: ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`;
    console.log(`${plan.competenceId}: ${problem ?? 'passes'}`);
    if (!problem && parsed.success) writeFileSync(join(dir, `${plan.competenceId}.text.json`), JSON.stringify(parsed.data, null, 2));
  }
} else if (args[0] === '--save') {
  const [dir, ...ids] = args.slice(1);
  const target = fileURLToPath(new URL('../src/content/zambia-ece/reception-english-muse.ts', import.meta.url));
  const current = readFileSync(target, 'utf8');
  const existing = JSON.parse(current.match(/= (\{[\s\S]*\});\s*$/)?.[1] ?? '{}') as Record<string, unknown>;
  for (const id of ids) existing[id] = JSON.parse(readFileSync(join(dir!, `${id}.text.json`), 'utf8'));
  writeFileSync(target, current.replace(/= \{[\s\S]*\};\s*$/, `= ${JSON.stringify(existing, null, 2)};\n`));
  console.log(`Saved ${ids.length} reviewed packs to ${target}`);
} else {
  const [dir, ...ids] = args;
  if (!dir || !ids.length) throw new Error('Usage: zambia-pack-authoring.ts <out-dir> <competence-id>... | --dry | --recheck <out-dir> | --save <out-dir> <id>...');
  mkdirSync(dir, { recursive: true });
  const config = loadServerConfig();
  if (config.model.provider !== 'meta' || !config.model.apiKey) throw new Error('Set MODEL_PROVIDER=meta and the server key for a live run.');
  for (const plan of plansFor(ids)) {
    const raw = join(dir, `${plan.competenceId}.raw.json`);
    if (existsSync(raw)) { console.log(`${plan.competenceId}: already has a saved reply; use --recheck`); continue; }
    const started = Date.now();
    const response = await fetch(`${config.model.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(config.model.timeoutMs),
      headers: { authorization: `Bearer ${config.model.apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: config.model.modelId, messages: messages(plan), stream: false, reasoning_effort: 'low', max_completion_tokens: Math.min(config.model.maxOutputTokens, 3000 + config.model.reasoningHeadroom),
        response_format: { type: 'json_schema', json_schema: { name: 'zambia_pack_wording', schema: z.toJSONSchema(textSchema(plan), { target: 'draft-7' }) } } }),
    });
    const body = await response.text();
    writeFileSync(raw, body);
    if (!response.ok) { console.log(`${plan.competenceId}: HTTP ${response.status} in ${Date.now() - started} ms`); continue; }
    const parsed = textSchema(plan).safeParse(JSON.parse(contentOf(raw) ?? 'null'));
    const problem = parsed.success ? await verify(plan, parsed.data as MuseTeachingText) : `schema: ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`;
    console.log(`${plan.competenceId}: HTTP 200 in ${Date.now() - started} ms; ${problem ?? 'accepted for review'}`);
    if (!problem && parsed.success) writeFileSync(join(dir, `${plan.competenceId}.text.json`), JSON.stringify(parsed.data, null, 2));
  }
}
