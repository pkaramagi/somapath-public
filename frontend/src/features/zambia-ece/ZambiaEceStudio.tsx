import { useEffect, useMemo, useRef, useState } from 'react';
import type { ZambiaEceCatalogueRecord, ZambiaEcePack } from '@somapath/shared';
import { ContextBar } from '../../components/ContextBar.tsx';
import { StepNav, type Step } from '../../components/StepNav.tsx';
import { listZambiaEceCatalogue } from '../../lib/api/index.ts';
import { useModelProvider } from '../workbook/useModelProvider.ts';
import { ZambiaEceChooseStep } from './ZambiaEceChooseStep.tsx';
import { ZambiaEceReviewStep } from './ZambiaEceReviewStep.tsx';
import { ZambiaEceExportStep } from './ZambiaEceExportStep.tsx';
import { loadZambiaEceDraft, saveZambiaEceDraft, type ZambiaEceDraft } from './zambia-ece-session.ts';

export function ZambiaEceStudio() {
  const savedDraft = useMemo(() => loadZambiaEceDraft(), []);
  const modelProvider = useModelProvider();
  const [step, setStep] = useState<Step>(() => savedDraft ? 'review' : 'choose');
  const [catalogue, setCatalogue] = useState<{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; records: ZambiaEceCatalogueRecord[] }>({ status: 'loading' });
  const [draft, setDraft] = useState<ZambiaEceDraft | null>(savedDraft);
  const [attempt, setAttempt] = useState(0);
  const moved = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void listZambiaEceCatalogue(controller.signal).then((result) => {
      if (!controller.signal.aborted) setCatalogue({ status: 'ready', records: result.competences });
    }).catch(() => { if (!controller.signal.aborted) setCatalogue({ status: 'error', message: 'The Zambia ECE catalogue could not be loaded. Check the connection and try again.' }); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => { saveZambiaEceDraft(draft); }, [draft]);
  useEffect(() => { if (moved.current) document.getElementById('step-title')?.focus(); }, [step]);
  const go = (next: Step) => { moved.current = true; setStep(next); window.scrollTo({ top: 0 }); };
  const setGenerated = (pack: ZambiaEcePack) => {
    setDraft({ pack, original: structuredClone(pack), editedKeys: [], reviewSigned: false });
    go('review');
  };
  const updateDraft = (pack: ZambiaEcePack, editedKey: string, edited: boolean) => setDraft((current) => current ? {
    ...current,
    pack,
    editedKeys: edited ? [...new Set([...current.editedKeys, editedKey])] : current.editedKeys.filter((key) => key !== editedKey),
    reviewSigned: false,
  } : current);
  const provider = modelProvider.state.status === 'ready' ? modelProvider.state.provider : null;
  const available = modelProvider.state.status === 'ready' ? modelProvider.state.available : [];
  const contentProvider = step === 'choose' ? provider : draft?.pack.provider ?? provider;

  return <>
    <ContextBar country="Zambia" grade="Early childhood" subject={null} topic={draft?.pack.context.level ?? 'Choose a section'} periods={null}
      outcome={draft?.pack.context.exactCompetence ?? null} mode={provider} available={available} onMode={modelProvider.choose} />
    <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: draft ? null : 'Create an activity pack first.',
      export: draft ? null : 'Create an activity pack first.',
    }} />
    <main id="main" className="page zambia-ece">
      {contentProvider === 'mock' && <p className="message message-demo" role="status">Demo content — not from live Muse</p>}
      {modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved pack. <button className="button quiet" onClick={modelProvider.retry}>Check again</button></p>}
      {step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the Zambia ECE catalogue…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>{catalogue.message}</p><button className="button secondary" onClick={() => { setCatalogue({ status: 'loading' }); setAttempt((value) => value + 1); }}>Try again</button></div>
          : <ZambiaEceChooseStep records={catalogue.records} provider={provider} onCreated={setGenerated} />)}
      {step === 'review' && draft && <ZambiaEceReviewStep draft={draft} onUpdate={updateDraft} onSign={(reviewSigned) => setDraft({ ...draft, reviewSigned })} onContinue={() => go('export')} />}
      {step === 'export' && draft && <ZambiaEceExportStep draft={draft} onBackToReview={() => go('review')} />}
    </main>
  </>;
}
