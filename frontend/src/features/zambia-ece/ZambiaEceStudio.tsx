import { useEffect, useMemo, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { OPENMOJI_CREDIT, type ZambiaEceActivityPreview, type ZambiaEceCatalogueRecord, type ZambiaEcePack } from '@somapath/shared';
import { PAGE } from '../../components/layout.ts';
import { IconBook, IconFolder } from '@tabler/icons-react';
import { StepNav, type Step } from '../../components/StepNav.tsx';
import { StudioShell } from '../../components/StudioShell.tsx';
import { supportGroup } from '../../components/support-group.tsx';
import { listZambiaEceCatalogue } from '../../lib/api/index.ts';
import { useModelProvider } from '../workbook/useModelProvider.ts';
import { ZambiaEceChooseStep } from './ZambiaEceChooseStep.tsx';
import { ZambiaEceReviewStep } from './ZambiaEceReviewStep.tsx';
import { ZambiaEceExportStep } from './ZambiaEceExportStep.tsx';
import { loadZambiaEceDraft, saveZambiaEceDraft, type ZambiaEceDraft } from './zambia-ece-session.ts';
import { navigate, studioPath, type Screen } from '../../lib/router.ts';

export function ZambiaEceStudio({ screen, onChangeCountry }: { screen: Screen | null; onChangeCountry: () => void }) {
  const notify = useNotify();
  const savedDraft = useMemo(() => loadZambiaEceDraft(), []);
  const modelProvider = useModelProvider();
  const [catalogue, setCatalogue] = useState<{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; records: ZambiaEceCatalogueRecord[]; previews: ZambiaEceActivityPreview[] }>({ status: 'loading' });
  const [draft, setDraft] = useState<ZambiaEceDraft | null>(savedDraft);
  const [pictureNotice, setPictureNotice] = useState<string | undefined>();
  const savedOriginal = useRef(savedDraft?.original);
  const [attempt, setAttempt] = useState(0);
  const moved = useRef(false);
  // The address is the source of truth; /zambia starts at Choose (the saved pack is under Your work), and Review or Export without one shows Choose.
  const wanted = screen ?? 'choose';
  const step: Step = (wanted === 'review' || wanted === 'export') && !draft ? 'choose' : wanted === 'term-plan' || wanted === 'term-test' ? 'choose' : wanted;
  useEffect(() => { if (step !== screen) navigate(studioPath('ZM', step), { replace: true }); }, [step, screen]);
  useEffect(() => {
    const controller = new AbortController();
    void listZambiaEceCatalogue(controller.signal).then((result) => {
      if (!controller.signal.aborted) setCatalogue({ status: 'ready', records: result.competences, previews: result.previews });
    }).catch(() => { if (!controller.signal.aborted) setCatalogue({ status: 'error', message: 'The Zambia ECE catalogue could not be loaded. Check the connection and try again.' }); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (saveZambiaEceDraft(draft) && draft && savedOriginal.current !== draft.original) {
      savedOriginal.current = draft.original; notify('Activity pack saved on this device.');
    }
  }, [draft, notify]);
  useEffect(() => { if (moved.current) document.getElementById('step-title')?.focus(); }, [step]);
  const go = (next: Step) => { moved.current = true; navigate(studioPath('ZM', next)); window.scrollTo({ top: 0 }); };
  const setGenerated = (pack: ZambiaEcePack, notice?: string) => {
    setPictureNotice(notice);
    setDraft({ pack, original: structuredClone(pack), editedKeys: [], reviewSigned: false, colour: draft?.colour ?? false });
    go('review');
  };
  const updateDraft = (pack: ZambiaEcePack, editedKeys: string[]) => {
    if (pack.learnerSheet.rowPictures !== draft?.pack.learnerSheet.rowPictures) setPictureNotice(undefined);
    setDraft((current) => current ? { ...current, pack, editedKeys, reviewSigned: false } : current);
  };
  const provider = modelProvider.state.status === 'ready' ? modelProvider.state.provider : null;
  const available = modelProvider.state.status === 'ready' ? modelProvider.state.available : [];

  return <StudioShell country="Zambia" countryNote="Early childhood · 2024 syllabi" mode={provider} available={available} onMode={modelProvider.choose} onChangeCountry={onChangeCountry}
    groups={[
      { label: 'Make', items: [{ id: 'pack', label: 'New activity pack', icon: <IconBook size={20} aria-hidden="true" />, current: step === 'choose', onSelect: () => go('choose') }] },
      ...(draft ? [{ label: 'Your work', items: [{ id: 'current', label: 'Current pack', icon: <IconFolder size={20} aria-hidden="true" />, current: step !== 'choose', onSelect: () => go('review') }] }] : []),
      supportGroup(),
    ]}>
    <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: draft ? null : 'Create an activity pack first.',
      export: draft ? null : 'Create an activity pack first.',
    }} />
    <main id="main" className={PAGE}>
      {/* A pack keeps the label of the mode it was made in, even after the mode for new packs changes. */}
      {step !== 'choose' && draft?.pack.provider === 'mock' && <p className="badge badge-demo mb-4" role="status">Demo pack: prepared content, checked by the studio.</p>}
      {modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved pack. <button className="button quiet" onClick={modelProvider.retry}>Check again</button></p>}
      {step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the activities…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>{catalogue.message}</p><button className="button secondary" onClick={() => { setCatalogue({ status: 'loading' }); setAttempt((value) => value + 1); }}>Try again</button></div>
          : <ZambiaEceChooseStep records={catalogue.records} previews={catalogue.previews} provider={provider} onCreated={setGenerated} {...(draft ? { initialCompetenceId: draft.pack.competenceId } : {})} />)}
      {step === 'review' && draft && <ZambiaEceReviewStep draft={draft} pictureNotice={pictureNotice} record={catalogue.status === 'ready' ? catalogue.records.find((item) => item.id === draft.pack.competenceId) : undefined} onUpdate={updateDraft} onSign={(reviewSigned) => setDraft({ ...draft, reviewSigned })} onColour={(colour) => setDraft({ ...draft, colour })} onContinue={() => go('export')} onBack={() => go('choose')} />}
      {step === 'export' && draft && <ZambiaEceExportStep draft={draft} onColour={(colour) => setDraft({ ...draft, colour })} onBackToReview={() => go('review')} />}
      {/* CC BY-SA 4.0 credit for the OpenMoji pictures shown on these screens. */}
      <p className="mt-8 text-sm text-ink-muted">{OPENMOJI_CREDIT}.</p>
    </main>
  </StudioShell>;
}
