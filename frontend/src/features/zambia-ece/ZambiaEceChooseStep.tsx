import { useState } from 'react';
import type { ModelProvider, ZambiaEceActivityPreview, ZambiaEceCatalogueRecord, ZambiaEcePack } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { generateZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { ObjectPicture } from './ObjectPicture.tsx';
import { packPages } from './pack-pages.ts';

export function ZambiaEceChooseStep({ records, previews, provider, onCreated }: {
  records: ZambiaEceCatalogueRecord[]; previews: ZambiaEceActivityPreview[]; provider: ModelProvider | null; onCreated: (pack: ZambiaEcePack) => void;
}) {
  const [section, setSection] = useState<'A' | 'B'>('A');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const available = records.filter((record) => record.section === section);
  const selected = available.find((record) => record.id === chosenId) ?? available[0];
  const previewFor = (id: string) => previews.find((item) => item.competenceId === id);
  const chosen = selected ? previewFor(selected.id) : undefined;
  const pages = packPages(chosen?.pictureSheet ?? true);
  const create = async () => {
    if (!selected || !provider || busy) return;
    const controller = new AbortController();
    setBusy(true); setError(null);
    try { onCreated((await generateZambiaEcePack({ competenceId: selected.id, provider }, controller.signal)).pack); }
    catch (cause) { const friendly = describeError(cause); setError(`${friendly.title}. ${friendly.detail}`); }
    finally { setBusy(false); }
  };
  return <div className="zambia-choose-step">
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Choose an activity pack</h1><p>Pick the class, then an activity. Each pack gives you pages to print for the lesson, the checklist and home.</p></div>
    <section className="panel" aria-labelledby="section-heading">
      <div className="panel-step-head">
        <span className="step-badge" aria-hidden="true">Step 1</span>
        <h2 id="section-heading">1. Class</h2>
      </div>
      <div className="class-picker" role="group" aria-label="Class">
        <button className={`class-option${section === 'A' ? ' selected' : ''}`} aria-pressed={section === 'A'} onClick={() => { setSection('A'); setChosenId(null); }}><strong>Nursery</strong><small>3–4 years</small></button>
        <button className={`class-option${section === 'B' ? ' selected' : ''}`} aria-pressed={section === 'B'} onClick={() => { setSection('B'); setChosenId(null); }}><strong>Reception</strong><small>4–5 years</small></button>
      </div>
    </section>
    {!selected ? <section className="panel"><h2>2. Activity</h2><p className="message message-info">No activities yet for this class.</p></section> : <>
      <section className="panel" aria-labelledby="pack-choice-heading">
        <div className="panel-step-head">
          <span className="step-badge" aria-hidden="true">Step 2</span>
          <h2 id="pack-choice-heading">2. Activity</h2>
        </div>
        <div className="ece-activity-cards" role="radiogroup" aria-labelledby="pack-choice-heading">{available.map((record) => {
          const preview = previewFor(record.id);
          const isSelected = record.id === selected.id;
          return <label key={record.id} className={`ece-activity-card${isSelected ? ' selected' : ''}`}>
            <input type="radio" className="visually-hidden" name="zambia-competence" checked={isSelected} onChange={() => setChosenId(record.id)} />
            <span className="activity-pictures">{(preview?.iconKeys ?? []).map((key) => <ObjectPicture key={key} iconKey={key} size={42} />)}</span>
            <span className="activity-text"><strong>{preview?.title ?? record.exactCompetence}</strong><small>{preview?.purpose ?? record.learningArea}</small><small className="activity-area">{record.learningArea}</small></span>
          </label>;
        })}</div>
      </section>
      <section className="panel zambia-choice-details" aria-labelledby="pack-contents-heading">
        <div className="panel-step-head">
          <span className="step-badge" aria-hidden="true">Step 3</span>
          <h2 id="pack-contents-heading">3. What you get and what you need</h2>
        </div>
        <div className="pack-summary">
          <div className="pack-summary-box">
            <h3>You will get {pages.length} pages to print</h3>
            {chosen && !chosen.pictureSheet && <p className="field-help">This activity is done by speaking and doing, so there is no picture sheet.</p>}
            <ol className="pack-pages">{pages.map((page, index) => <li key={page.part}><span className="pack-page-num" aria-hidden="true">{index + 1}</span><div><strong>{page.name}</strong> <span>{page.help}</span></div></li>)}</ol>
          </div>
          {chosen && <div className="pack-summary-box">
            <h3>Collect before the lesson</h3>
            <ul className="materials-list">{chosen.materials.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>}
        </div>
        <details className="syllabus-details">
          <summary>Syllabus details</summary>
          <dl className="detail-list"><div><dt>Learning area</dt><dd>{selected.learningArea}</dd></div><div><dt>Topic</dt><dd>{selected.topic.code} {selected.topic.exactName}</dd></div><div><dt>Sub-topic</dt><dd>{selected.subTopic.code} {selected.subTopic.exactName}</dd></div></dl>
          <ProvenanceBlock kind="official" label="Specific competence — exact syllabus wording" source={<span>{selected.source.title} ({selected.source.year}), printed pages {selected.source.printedPages.join('–')}</span>}><p>{selected.canonicalCode} {selected.exactCompetence}</p></ProvenanceBlock>
          <ProvenanceBlock kind="official" label="Expected standard — exact syllabus wording"><p>{selected.exactExpectedStandard}</p></ProvenanceBlock>
        </details>
      </section>
      <section className="panel generate-panel" aria-live="polite">
        <div className="generate-summary-card">
          <div>
            <strong>Ready to build: {chosen?.title ?? selected.exactCompetence}</strong>
            <small>{selected.level} ({selected.ageBand}) · {pages.length} printable A4 pages including parent take-home</small>
          </div>
          <button className="button primary button-lg" disabled={busy || !provider} aria-busy={busy} onClick={() => void create()}>{busy ? 'Creating activity pack…' : 'Create activity pack'}</button>
        </div>
        {!provider && <p className="field-help">Choose a drafting mode when the service is available.</p>}
        {error && <p className="message message-error" role="alert">{error}</p>}
      </section>
    </>}
  </div>;
}
