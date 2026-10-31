import { FeedbackSubmissionSchema, PrintBrandingSchema } from '@somapath/shared';
import { randomUUID } from 'node:crypto';
import type { FeedbackStore } from './adapters/feedback/feedback-store.ts';
import { DrawSheetPicturesRequestSchema, DrawWorkbookPictureRequestSchema, DrawZambiaSceneRequestSchema } from '@somapath/shared';
import { drawZambiaSheetPictures } from './services/draw-zambia-sheet-pictures.ts';
import type { SceneImageClient } from './adapters/image-client/image-client.ts';
import { createMockSceneImageClient } from './adapters/image-client/mock-image-client.ts';
import { drawWorkbookScene } from './services/draw-workbook-scene.ts';
import { drawZambiaEceScene } from './services/draw-zambia-ece-scene.ts';
import { scenePictureIssue, workbookPictureIssue } from './services/scene-signature.ts';
import { withRequestDeadline } from './adapters/model-client/request-deadline.ts';
import { LessonRequestSchema, LessonPdfRequestSchema } from '@somapath/shared';
import { draftLessonPlan, exportLessonPlan } from './services/lesson-plan.ts';
import { gzipSync } from 'node:zlib';
import { sep } from 'node:path';
import Fastify, { type FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyStatic from '@fastify/static';
import rateLimit from '@fastify/rate-limit';
import { z } from 'zod';
import {
  ExportKindSchema, ExportWorkbookRequestSchema, GenerateWorkbookRequestSchema, ListObjectivesQuerySchema,
  ListCurriculaQuerySchema, WorkbookSchema, workbookFilename, AnalysePaperRequestSchema, ReviewWordingRequestSchema,
  ExportZambiaEcePackRequestSchema, GenerateZambiaEcePackRequestSchema, PreviewZambiaEcePackRequestSchema,
  CheckZambiaEcePackRequestSchema, zambiaEcePackFilename, type ModelProvider,
} from '@somapath/shared';
import type { Config } from './config.ts';
import type { CurriculumRepository } from './adapters/curriculum/curriculum-repository.ts';
import type { ModelClient } from './adapters/model-client/model-client.ts';
import type { PdfRenderer } from './adapters/pdf/pdf-renderer.ts';
import type { ZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { AppError, HTTP_STATUS_BY_CODE } from './errors.ts';
import { generateWorkbook } from './services/generate-workbook.ts';
import { renderWorkbook } from './services/render-workbook.ts';
import { analysePaper, reviewWording } from './services/muse-features.ts';
import { checkZambiaEcePackForUi, renderZambiaEcePack } from './services/render-zambia-ece-pack.ts';
import { generateZambiaEcePack } from './services/generate-zambia-ece-pack.ts';
import { ZAMBIA_ECE_CATALOGUE } from './content/zambia-ece/bank.ts';
import { ZAMBIA_ECE_IMPLEMENTED_IDS, ZAMBIA_ECE_PREVIEWS } from './content/zambia-ece/builder.ts';
import { PlanTermRequestSchema } from '@somapath/shared';
import { planTerm } from './services/plan-term.ts';
import { TermTestRequestSchema, ExportTermTestRequestSchema } from '@somapath/shared';
import { buildTermTest, exportTermTest } from './services/term-test.ts';

/** `modelClient` is the default mode; `otherModelClient`, when set, is the other mode the teacher may choose. */
interface Dependencies {
  config: Config;
  curriculum: CurriculumRepository;
  modelClient: ModelClient;
  otherModelClient?: ModelClient;
  pdf: PdfRenderer;
  zambiaEcePdf: ZambiaEcePdfRenderer;
  sceneImageClient?: SceneImageClient;
  /** Absolute path of the built frontend. When set, the API also serves the app, so one origin covers both. */
  staticRoot?: string;
  /** Where feedback responses are saved. Without it there is no feedback route, and the form offers copy and download. */
  feedbackStore?: FeedbackStore;
}
/**
 * Aborts when the teacher goes away before the reply is sent. Fastify's request.signal follows the request
 * stream, which closes as soon as the body has been read, so it aborted every picture request within
 * milliseconds; the reply stream closes early only when the connection is really gone.
 */
function clientGone(reply: FastifyReply): AbortSignal {
  const controller = new AbortController();
  reply.raw.once('close', () => { if (!reply.raw.writableFinished) controller.abort(); });
  return controller.signal;
}

function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  // The log names the failing fields and rules (paths and codes only, never values), so a rejected request can be traced.
  if (!parsed.success) throw new AppError('INVALID_INPUT', 'Check the form and try again.', undefined,
    parsed.error.issues.slice(0, 5).map((issue) => `${issue.path.join('.') || '(body)'}:${issue.code}`).join(', '));
  return parsed.data;
}

export function buildApp(deps: Dependencies) {
  const app = Fastify({ logger: deps.config.env === 'test' ? false : { level: deps.config.server.logLevel },
    bodyLimit: deps.config.limits.bodyLimitBytes, requestTimeout: deps.config.limits.requestTimeoutMs,
    trustProxy: deps.config.trustProxy });
  app.register(cors, { origin: deps.config.frontendOrigin });
  // The PDF preview is a blob: URL in an iframe and pdf.js runs in a worker, so both are allowed next to 'self'.
  // Upgrading insecure requests only makes sense once the app is served over HTTPS.
  // Helmet keeps its other default directives (default-src 'self', script-src 'self', ...) next to these.
  app.register(helmet, { contentSecurityPolicy: { directives: {
    'frame-src': ["'self'", 'blob:'], 'child-src': ["'self'", 'blob:'], 'worker-src': ["'self'", 'blob:'],
    ...(deps.config.frontendOrigin.startsWith('https:') ? {} : { 'upgrade-insecure-requests': null }),
  } } });
  const staticRoot = deps.staticRoot;
  if (staticRoot) {
    // Vite names assets by content hash, so they are cached for a year; index.html is revalidated on every load.
    app.register(fastifyStatic, { root: staticRoot, wildcard: false, setHeaders: (reply, path) => {
      reply.header('cache-control', path.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
    } });
  }
  app.setNotFoundHandler((request, reply) => {
    // Any page address (for example /review after a refresh) loads the app; API addresses stay JSON.
    const wantsPage = staticRoot && request.method === 'GET' && !request.url.startsWith('/api/') && String(request.headers.accept ?? '').includes('text/html');
    if (wantsPage) return reply.header('cache-control', 'no-cache').sendFile('index.html');
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });
  app.register(rateLimit, { global: false });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      if (error.reason) request.log.warn({ code: error.code, reason: error.reason, requestId: request.id }, 'Request rejected');
      if (error.retryAfterSeconds !== undefined) reply.header('retry-after', error.retryAfterSeconds);
      return reply.code(HTTP_STATUS_BY_CODE[error.code]).send({ error: { code: error.code, message: error.message } });
    }
    const statusCode = error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number' ? error.statusCode : 500;
    if (statusCode === 429) return reply.code(429).send({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Wait a minute and try again.' } });
    if (statusCode === 400 || statusCode === 413) return reply.code(statusCode).send({ error: { code: 'INVALID_INPUT', message: 'The request could not be read. Check the content and try again.' } });
    request.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError', requestId: request.id }, 'Request failed');
    return reply.code(500).send({ error: { code: 'INTERNAL', message: 'Something went wrong. Your edits are safe; try again.' } });
  });
  app.addHook('onSend', async (request, reply) => { reply.header('x-request-id', request.id); });
  // Large JSON (the curriculum list is about 540 KB) is gzipped when the browser accepts it: faster on slow
  // school connections, and the Vite dev and preview proxy was seen to stall on responses above about 512 KiB.
  // PDFs are already compressed and are sent unchanged.
  app.addHook('onSend', async (request, reply, payload) => {
    if (typeof payload !== 'string' || payload.length < 32_768) return payload;
    if (!String(reply.getHeader('content-type') ?? '').startsWith('application/json')) return payload;
    if (!/\bgzip\b/.test(String(request.headers['accept-encoding'] ?? ''))) return payload;
    reply.header('content-encoding', 'gzip').header('vary', 'accept-encoding').removeHeader('content-length');
    return gzipSync(payload);
  });
  // A pack can carry a take-home picture (up to 250 KB) and drawn counting rows (up to 120 KB each), as base64.
  const sceneBodyLimit = 2 * 1024 * 1024;
  // Both row styles plus at most 64 individual 40 KB PNGs, base64-encoded; schemas bound each asset.
  const zambiaPackBodyLimit = 8 * 1024 * 1024;
  const sceneClient = deps.sceneImageClient ?? createMockSceneImageClient();
  const clients = [deps.modelClient, ...(deps.otherModelClient ? [deps.otherModelClient] : [])];
  /** The client for the mode the teacher chose; the default when none is named. Never a silent substitute. */
  const clientFor = (provider: ModelProvider | undefined): ModelClient => {
    if (!provider) return withRequestDeadline(deps.modelClient);
    const client = clients.find((candidate) => candidate.provider === provider);
    if (!client) throw new AppError('MODEL_UNAVAILABLE', provider === 'meta' ? 'AI mode is not available on this server: no Meta API key is set. Use demo mode, or add the key and restart the server.' : 'That mode is not available on this server.');
    return withRequestDeadline(client);
  };
  app.register(async function studioRoutes(routes) {
    if (deps.feedbackStore) {
      const store = deps.feedbackStore;
      // Small, rate-limited and never logged: the answers are saved as given, with only the ID in the log.
      routes.post('/api/feedback', { bodyLimit: 8 * 1024, config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (request) => {
        const entry = { ...parseInput(FeedbackSubmissionSchema, request.body), id: randomUUID(), receivedAt: new Date().toISOString() };
        await store.save(entry);
        request.log.info({ feedbackId: entry.id }, 'Feedback saved');
        return { id: entry.id };
      });
    }
    routes.get('/api/health', async () => ({ status: 'ok', modelProvider: deps.modelClient.provider, availableProviders: clients.map((client) => client.provider), promptVersion: deps.config.model.promptVersion }));
    routes.post('/api/term-tests', { config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) => {
      const body = parseInput(TermTestRequestSchema, request.body);
      return buildTermTest(body, { curriculum: deps.curriculum, modelClient: clientFor(body.blueprint ? undefined : body.provider) });
    });
    routes.post('/api/term-tests/export', async (request, reply) => {
      const body = parseInput(ExportTermTestRequestSchema, request.body);
      const buffer = await exportTermTest(body, deps.curriculum);
      return reply.type('application/pdf').header('cache-control', 'no-store')
        .header('content-disposition', `attachment; filename="term-test-${body.settings.gradeOrAgeBand.toLowerCase().replaceAll(' ', '-')}-term-${body.settings.term}-${body.kind}.pdf"`).send(buffer);
    });
    routes.post('/api/plans/term', { config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) => {
      const body = parseInput(PlanTermRequestSchema, request.body);
      return planTerm(body, { curriculum: deps.curriculum, modelClient: clientFor(body.provider) });
    });
    routes.get('/api/curricula', async (request) => {
      const query = parseInput(ListCurriculaQuerySchema, request.query);
      return { curricula: await deps.curriculum.listCurricula(query.country) };
    });
    routes.get('/api/objectives', async (request) => {
      const query = parseInput(ListObjectivesQuerySchema, request.query);
      const filter = {
        countryCode: query.country, curriculumId: query.curriculumId, stage: query.stage, includeUnverified: false,
      };
      const [objectives, topics, themes] = await Promise.all([
        deps.curriculum.listObjectives(filter), deps.curriculum.listTopics(filter), deps.curriculum.listThemes(query.country, query.curriculumId),
      ]);
      const themeIds = new Set(topics.map((topic) => topic.themeId));
      return { objectives, topics, themes: themes.filter((theme) => themeIds.has(theme.id)), includesUnverified: false };
    });
    routes.post('/api/workbooks/generate', { config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) =>
      { const body = parseInput(GenerateWorkbookRequestSchema, request.body);
        return generateWorkbook(body, {
        curriculum: deps.curriculum, modelClient: clientFor(body.provider), promptVersion: deps.config.model.promptVersion, logger: request.log,
      }); });
    // Muse reads a teacher's exam page and maps it to verified outcomes. The file is not stored or logged.
    routes.post('/api/papers/analyse', { bodyLimit: 9_000_000, config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) =>
      { const body = parseInput(AnalysePaperRequestSchema, request.body);
        return analysePaper(body, { curriculum: deps.curriculum, modelClient: clientFor(body.provider), logger: request.log }); });
    routes.post('/api/workbooks/review', { bodyLimit: sceneBodyLimit, config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) =>
      { const body = parseInput(ReviewWordingRequestSchema, request.body);
        return reviewWording(body, { curriculum: deps.curriculum, modelClient: clientFor(body.provider), logger: request.log }); });
    routes.post('/api/lesson-plans', { bodyLimit: sceneBodyLimit, config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) => {
      const { workbook } = parseInput(LessonRequestSchema, request.body);
      return draftLessonPlan(workbook, { curriculum: deps.curriculum, modelClient: clientFor(workbook.provider) });
    });
    for (const action of ['preview', 'export'] as const) routes.post(`/api/lesson-plans/${action}`, { bodyLimit: sceneBodyLimit }, async (request, reply) => {
      const { workbook, plan, reviewed, branding } = parseInput(LessonPdfRequestSchema, request.body);
      if (action === 'export' && !reviewed) throw new AppError('INVALID_INPUT', 'Review the lesson plan before downloading.');
      const pdf = await exportLessonPlan(workbook, plan, reviewed, deps.curriculum, branding);
      return reply.type('application/pdf').header('cache-control', 'no-store').header('content-disposition', 'attachment; filename="lesson-plan.pdf"').send(pdf);
    });
    routes.post('/api/workbooks/picture', { bodyLimit: sceneBodyLimit,
      config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request, reply) => {
      const { workbook, activityId } = parseInput(DrawWorkbookPictureRequestSchema, request.body);
      return drawWorkbookScene(workbook, activityId, {
        modelClient: clientFor(workbook.provider === 'meta' ? 'meta' : undefined),
        client: sceneClient,
        signingSecret: deps.config.scene.signingSecret,
        timeoutMs: deps.config.model.timeoutMs,
        logger: request.log,
      }, clientGone(reply));
    });
    routes.post('/api/workbooks/preview', { bodyLimit: sceneBodyLimit }, async (request, reply) => {
      const { workbook, kind, branding } = parseInput(z.strictObject({ workbook: WorkbookSchema, kind: ExportKindSchema.default('student'), branding: PrintBrandingSchema.optional() }), request.body);
      if (workbookPictureIssue(workbook, deps.config.scene.signingSecret)) reply.header('x-scene-warning', 'picture-unverified');
      const pdf = await renderWorkbook(workbook, { kind, reviewed: false, ...(branding ? { branding } : {}) }, { ...deps, signingSecret: deps.config.scene.signingSecret });
      return reply.type('application/pdf').header('cache-control', 'no-store').send(pdf);
    });
    routes.post('/api/workbooks/export', { bodyLimit: sceneBodyLimit }, async (request, reply) => {
      const { workbook, kind, branding } = parseInput(ExportWorkbookRequestSchema, request.body);
      if (workbookPictureIssue(workbook, deps.config.scene.signingSecret)) reply.header('x-scene-warning', 'picture-unverified');
      const pdf = await renderWorkbook(workbook, { kind, reviewed: true, ...(branding ? { branding } : {}) }, { ...deps, signingSecret: deps.config.scene.signingSecret });
      return reply.type('application/pdf').header('cache-control', 'no-store')
        .header('content-disposition', `attachment; filename="${workbookFilename(workbook.title, kind, workbook.objectiveId)}"`).send(pdf);
    });
    routes.get('/api/zambia-ece/catalogue', async () => ({
      competences: ZAMBIA_ECE_CATALOGUE.filter((record) => ZAMBIA_ECE_IMPLEMENTED_IDS.includes(record.id)),
      previews: ZAMBIA_ECE_PREVIEWS,
    }));
    routes.post('/api/zambia-ece/packs/check', { bodyLimit: zambiaPackBodyLimit }, async (request) => {
      const { pack } = parseInput(CheckZambiaEcePackRequestSchema, request.body);
      const pictureIssue = scenePictureIssue(pack, deps.config.scene.signingSecret);
      const issues = [...checkZambiaEcePackForUi(pack), ...(pictureIssue ? [pictureIssue] : [])];
      return { valid: issues.length === 0, issues };
    });
    routes.post('/api/zambia-ece/packs/generate', { config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request) => {
      const input = parseInput(GenerateZambiaEcePackRequestSchema, request.body);
      return generateZambiaEcePack(input.competenceId, { modelClient: clientFor(input.provider), logger: request.log });
    });
    routes.post('/api/zambia-ece/packs/scene', { bodyLimit: zambiaPackBodyLimit,
      config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request, reply) => {
      const { pack } = parseInput(DrawZambiaSceneRequestSchema, request.body);
      return drawZambiaEceScene(pack, { client: sceneClient, signingSecret: deps.config.scene.signingSecret,
        timeoutMs: deps.config.model.timeoutMs }, clientGone(reply));
    });
    routes.post('/api/zambia-ece/packs/sheet-pictures', { bodyLimit: zambiaPackBodyLimit,
      config: { rateLimit: { max: deps.config.limits.generatePerMinute, timeWindow: '1 minute' } } }, async (request, reply) => {
      const { pack, colour = false, redraw = false } = parseInput(DrawSheetPicturesRequestSchema, request.body);
      return drawZambiaSheetPictures(pack, { client: sceneClient, signingSecret: deps.config.scene.signingSecret,
        timeoutMs: deps.config.model.timeoutMs, logger: request.log, colour, redraw }, clientGone(reply));
    });
    routes.post('/api/zambia-ece/packs/preview', { bodyLimit: zambiaPackBodyLimit }, async (request, reply) => {
      const { pack, part, colour = false, branding } = parseInput(PreviewZambiaEcePackRequestSchema, request.body);
      if (scenePictureIssue(pack, deps.config.scene.signingSecret)) reply.header('x-scene-warning', 'picture-unverified');
      const pdf = await renderZambiaEcePack(pack, { part, reviewed: false, colour, ...(branding ? { branding } : {}) }, deps.zambiaEcePdf, deps.config.scene.signingSecret);
      return reply.type('application/pdf').header('cache-control', 'no-store').send(pdf);
    });
    routes.post('/api/zambia-ece/packs/export', { bodyLimit: zambiaPackBodyLimit }, async (request, reply) => {
      const { pack, part, colour = false, branding } = parseInput(ExportZambiaEcePackRequestSchema, request.body);
      if (scenePictureIssue(pack, deps.config.scene.signingSecret)) reply.header('x-scene-warning', 'picture-unverified');
      const pdf = await renderZambiaEcePack(pack, { part, reviewed: true, colour, ...(branding ? { branding } : {}) }, deps.zambiaEcePdf, deps.config.scene.signingSecret);
      return reply.type('application/pdf').header('cache-control', 'no-store')
        .header('content-disposition', `attachment; filename="${zambiaEcePackFilename(pack, part)}"`).send(pdf);
    });
  });
  return app;
}
