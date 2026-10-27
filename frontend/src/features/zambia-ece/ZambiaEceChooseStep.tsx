import { useState } from 'react';
import { ZAMBIA_ECE_STARTER_COMPETENCE_ID, type ModelProvider, type ZambiaEceCatalogueRecord, type ZambiaEcePack } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { generateZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

export function ZambiaEceChooseStep({ records, provider, onCreated }: { records: ZambiaEceCatalogueRecord[]; provider: ModelProvider | null; onCreated: (pack: ZambiaEcePack) => void }) {
  const [section, setSection] = useState<'A' | 'B'>('A');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const available = records.filter((record) => record.section === section);
  const selected = available[0];
  const create = async () => {
    if (!selected || selected.id !== ZAMBIA_ECE_STARTER_COMPETENCE_ID || !provider || busy) return;
    const controller = new AbortController();
    setBusy(true); setError(null);
    try { onCreated((await generateZambiaEcePack({ competenceId: selected.id, provider }, controller.signal)).pack); }
    catch (cause) { const friendly = describeError(cause); setError(`${friendly.title}. ${friendly.detail}`); }
    finally { setBusy(false); }
  };
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Choose an activity pack</h1><p>Choose the age group, then review the exact syllabus competence before creating the four-part pack.</p></div>
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading">1. Section and age</h2>
      <div className="class-picker" role="group" aria-label="Section and age">
        <button className={`class-option${section === 'A' ? ' selected' : ''}`} aria-pressed={section === 'A'} onClick={() => setSection('A')}><strong>Nursery</strong><small>Section A · 3–4 years</small></button>
        <button className={`class-option${section === 'B' ? ' selected' : ''}`} aria-pressed={section === 'B'} onClick={() => setSection('B')}><strong>Reception</strong><small>Section B · 4–5 years</small></button>
      </div>
    </section>
    {!selected ? <section className="panel"><h2>2. Available packs</h2><p className="message message-info">No packs yet for Reception. Choose Nursery to use the checked starter pack.</p></section> : <>
      <section className="panel zambia-choice-details" aria-labelledby="competence-heading">
        <h2 id="competence-heading">2. Learning area, topic and competence</h2>
        <dl className="detail-list"><div><dt>Learning area</dt><dd>{selected.learningArea}</dd></div><div><dt>Topic</dt><dd>{selected.topic.code} {selected.topic.exactName}</dd></div><div><dt>Sub-topic</dt><dd>{selected.subTopic.code} {selected.subTopic.exactName}</dd></div></dl>
        <ProvenanceBlock kind="official" label="Specific competence — exact syllabus wording" source={<span>{selected.source.title} ({selected.source.year}), printed pages {selected.source.printedPages.join('–')}</span>}><p>{selected.canonicalCode} {selected.exactCompetence}</p></ProvenanceBlock>
        <ProvenanceBlock kind="official" label="Expected standard — exact syllabus wording"><p>{selected.exactExpectedStandard}</p></ProvenanceBlock>
        <p className="field-help">Only competences with an implemented, checked pack are shown.</p>
      </section>
      <section className="panel generate-panel" aria-live="polite">
        <button className="button primary" disabled={busy || !provider} aria-busy={busy} onClick={() => void create()}>{busy ? 'Creating activity pack…' : 'Create activity pack'}</button>
        {!provider && <p className="field-help">Choose a drafting mode when the service is available.</p>}
        {error && <p className="message message-error" role="alert">{error}</p>}
      </section>
    </>}
  </div>;
}
