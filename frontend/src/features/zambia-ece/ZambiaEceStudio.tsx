import { useEffect, useMemo, useRef, useState } from 'react';
import { OPENMOJI_CREDIT, type ZambiaEceActivityPreview, type ZambiaEceCatalogueRecord, type ZambiaEcePack } from '@somapath/shared';
import { ContextBar } from '../../components/ContextBar.tsx';
import { DemoBanner } from '../../components/DemoBanner.tsx';
import { PAGE } from '../../components/layout.ts';
import { StepNav, type Step } from '../../components/StepNav.tsx';
import { listZambiaEceCatalogue } from '../../lib/api/index.ts';
import { useModelProvider } from '../workbook/useModelProvider.ts';
import { ZambiaEceChooseStep } from './ZambiaEceChooseStep.tsx';
import { ZambiaEceReviewStep } from './ZambiaEceReviewStep.tsx';
import { ZambiaEceExportStep } from './ZambiaEceExportStep.tsx';
import { loadZambiaEceDraft, saveZambiaEceDraft, type ZambiaEceDraft } from './zambia-ece-session.ts';
import { navigate, studioPath, type Screen } from '../../lib/router.ts';

export function ZambiaEceStudio({ screen, onChangeCountry }: { screen: Screen | null; onChangeCountry: () => void }) {
  const savedDraft = useMemo(() => loadZambiaEceDraft(), []);
  const modelProvider = useModelProvider();
  const [catalogue, setCatalogue] = useState<{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; records: ZambiaEceCatalogueRecord[]; previews: ZambiaEceActivityPreview[] }>({ status: 'loading' });
  const [draft, setDraft] = useState<ZambiaEceDraft | null>(savedDraft);
  const [attempt, setAttempt] = useState(0);
  const moved = useRef(false);
  // The address is the source of truth; /zambia opens the saved pack, and Review or Export without one shows Choose.
  const wanted = screen ?? (draft ? 'review' : 'choose');
  const step: Step = (wanted === 'review' || wanted === 'export') && !draft ? 'choose' : wanted === 'term-plan' || wanted === 'term-test' ? 'choose' : wanted;
  useEffect(() => { if (step !== screen) navigate(studioPath('ZM', step), { replace: true }); }, [step, screen]);
  useEffect(() => {
    const controller = new AbortController();
    void listZambiaEceCatalogue(controller.signal).then((result) => {
      if (!controller.signal.aborted) setCatalogue({ status: 'ready', records: result.competences, previews: result.previews });
    }).catch(() => { if (!controller.signal.aborted) setCatalogue({ status: 'error', message: 'The Zambia ECE catalogue could not be loaded. Check the connection and try again.' }); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => { saveZambiaEceDraft(draft); }, [draft]);
  useEffect(() => { if (moved.current) document.getElementById('step-title')?.focus(); }, [step]);
  const go = (next: Step) => { moved.current = true; navigate(studioPath('ZM', next)); window.scrollTo({ top: 0 }); };
  const setGenerated = (pack: ZambiaEcePack) => {
    setDraft({ pack, original: structuredClone(pack), editedKeys: [], reviewSigned: false });
    go('review');
  };
  const updateDraft = (pack: ZambiaEcePack, editedKeys: string[]) => setDraft((current) => current ? { ...current, pack, editedKeys, reviewSigned: false } : current);
  const provider = modelProvider.state.status === 'ready' ? modelProvider.state.provider : null;
  const available = modelProvider.state.status === 'ready' ? modelProvider.state.available : [];
  const contentProvider = step === 'choose' ? provider : draft?.pack.provider ?? provider;

  return <>
    <ContextBar country="Zambia" grade="Early childhood" subject={null} topic={draft?.pack.context.level ?? 'Choose a class'} periods={null}
      outcome={draft?.pack.context.exactCompetence ?? null} mode={provider} available={available} onMode={modelProvider.choose} onChangeCountry={onChangeCountry} />
    <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: draft ? null : 'Create an activity pack first.',
      export: draft ? null : 'Create an activity pack first.',
    }} />
    <main id="main" className={PAGE}>
      {contentProvider === 'mock' && <DemoBanner />}
      {modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved pack. <button className="button quiet" onClick={modelProvider.retry}>Check again</button></p>}
      {step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the activities…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>{catalogue.message}</p><button className="button secondary" onClick={() => { setCatalogue({ status: 'loading' }); setAttempt((value) => value + 1); }}>Try again</button></div>
          : <ZambiaEceChooseStep records={catalogue.records} previews={catalogue.previews} provider={provider} onCreated={setGenerated} />)}
      {step === 'review' && draft && <ZambiaEceReviewStep draft={draft} onUpdate={updateDraft} onSign={(reviewSigned) => setDraft({ ...draft, reviewSigned })} onContinue={() => go('export')} />}
      {step === 'export' && draft && <ZambiaEceExportStep draft={draft} onBackToReview={() => go('review')} />}
      {/* CC BY-SA 4.0 credit for the OpenMoji pictures shown on these screens. */}
      <p className="mt-8 text-sm text-ink-muted">{OPENMOJI_CREDIT}.</p>
    </main>
  </>;
}
