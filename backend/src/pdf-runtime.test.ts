import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('Container PDF runtime', () => {
  it('previews and exports both files when Node starts at the repository root with tsx', () => {
    // Vitest transforms JSX itself, so its normal PDF tests cannot detect a missing tsx configuration.
    // Use the container entry point's working directory and explicit backend JSX configuration.
    const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
    const script = `
      import assert from 'node:assert/strict';
      import { buildApp } from './backend/src/app.ts';
      import { loadConfig } from './backend/src/config.ts';
      import { loadJsonCurriculumRepository } from './backend/src/adapters/curriculum/json-curriculum-repository.ts';
      import { createMockModelClient } from './backend/src/adapters/model-client/mock-model-client.ts';
      import { createPdfRenderer } from './backend/src/adapters/pdf/react-pdf-renderer.tsx';
      import { createZambiaEcePdfRenderer } from './backend/src/adapters/pdf/zambia-ece-document.tsx';
      const app = buildApp({
        config: loadConfig({ NODE_ENV: 'production', MODEL_PROVIDER: 'mock' }),
        curriculum: await loadJsonCurriculumRepository('backend/data/curriculum'),
        modelClient: createMockModelClient(),
        pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer(),
      });
      try {
        const draft = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: {
          objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002', audience: 'teacher', language: 'en',
          difficulty: 'medium', sections: { guided: 2, short: 4, extended: 1, integration: false },
        } });
        assert.equal(draft.statusCode, 200);
        const { workbook } = draft.json();
        for (const kind of ['student', 'answer-key']) {
          for (const action of ['preview', 'export']) {
            const response = await app.inject({ method: 'POST', url: '/api/workbooks/' + action,
              payload: { workbook, kind, ...(action === 'export' ? { reviewed: true } : {}) } });
            assert.equal(response.statusCode, 200, kind + ' ' + action + ': ' + response.statusCode);
            assert.match(response.headers['content-type'], /application\\/pdf/);
            assert.equal(response.rawPayload.subarray(0, 4).toString(), '%PDF');
          }
        }
        console.log('Both previews and both downloads are valid PDFs.');
      } finally { await app.close(); }
    `;
    const output = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '--eval', script], {
      cwd: repositoryRoot,
      env: { ...process.env, TSX_TSCONFIG_PATH: fileURLToPath(new URL('../tsconfig.json', import.meta.url)) },
      encoding: 'utf8', timeout: 25_000,
    });
    expect(output).toContain('Both previews and both downloads are valid PDFs.');
  });
});
