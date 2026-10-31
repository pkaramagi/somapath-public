import { lazy, Suspense, useEffect, useState } from 'react';
import { IconBook, IconCalendar, IconCamera, IconClipboardList, IconFolder } from '@tabler/icons-react';
import { StepNav, type Step } from '../components/StepNav.tsx';
import { StudioShell } from '../components/StudioShell.tsx';
import { supportGroup } from '../components/support-group.tsx';
import { useConfirm } from '../components/ConfirmDialog.tsx';
import { PAGE } from '../components/layout.ts';
import { ChooseStep } from '../features/curriculum/ChooseStep.tsx';
import { useCurriculum } from '../features/curriculum/useCurriculum.ts';
import { useWorkbookStudio } from '../features/workbook/useWorkbookStudio.ts';
import { navigate, studioPath, type Screen } from '../lib/router.ts';
import { ScreenLoading } from '../components/ScreenLoading.tsx';
import { ScreenContent } from './ScreenContent.tsx';

const ReviewStep = lazy(() => import('../features/workbook/ReviewStep.tsx').then((module) => ({ default: module.ReviewStep })));
const ExportStep = lazy(() => import('../features/export/ExportStep.tsx').then((module) => ({ default: module.ExportStep })));
const TermPlanScreen = lazy(() => import('../features/term-plan/TermPlanScreen.tsx').then((module) => ({ default: module.TermPlanScreen })));
const TermTestScreen = lazy(() => import('../features/term-test/index.ts').then((module) => ({ default: module.TermTestScreen })));

export function UgandaStudio({ screen, onChangeCountry }: { screen: Screen | null; onChangeCountry: () => void }) {
  const { confirm, element: confirmDialog } = useConfirm();
  const studio = useWorkbookStudio(confirm);
  const { catalogue, retry } = useCurriculum();
  // The address is the source of truth. /uganda starts at Choose; the saved draft is under Your work and at
  // /uganda/review. Missing drafts return to Choose; a Print link with blocking issues or ongoing Muse writing
  // returns to Check, where the teacher can resolve it. The address follows the usable screen.
  const wanted: Screen = screen ?? 'choose';
  const resolved: Screen = (wanted === 'review' || wanted === 'export') && !studio.review ? 'choose'
    : wanted === 'export' && studio.printBlocked !== null ? 'review' : wanted;
  useEffect(() => { if (resolved !== screen) navigate(studioPath('UG', resolved), { replace: true }); }, [resolved, screen]);
  const planning = resolved === 'term-plan';
  const termTesting = resolved === 'term-test';
  const step: Step = planning || termTesting ? 'choose' : resolved as Step;
  const ready = catalogue.status === 'ready' ? catalogue : null;
  // The mode for new drafts; each draft keeps the label of the mode it was made in.
  const provider = studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null;
  const available = studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.available : [];
  // Each step's heading takes focus, so keyboard and screen-reader users start at the top of the new step.
  // The focus waits for the new step to render; it is not moved on the first page load.
  const [moved, setMoved] = useState(false);
  const [paperRequest, setPaperRequest] = useState(0);
  const go = (next: Screen) => { setMoved(true); navigate(studioPath('UG', next)); window.scrollTo({ top: 0 }); };
  const workbookPage = !planning && !termTesting;

  return <StudioShell country="Uganda" countryNote="Lower secondary · NCDC" mode={provider} available={available} onMode={studio.modelProvider.choose} onChangeCountry={onChangeCountry}
    groups={[
      { label: 'Make', items: [
        { id: 'workbook', label: 'New workbook', icon: <IconBook size={20} aria-hidden="true" />, current: workbookPage && step === 'choose', onSelect: () => go('choose') },
        { id: 'paper', label: 'From a past paper', icon: <IconCamera size={20} aria-hidden="true" />, current: false, onSelect: () => { if (!(workbookPage && step === 'choose')) go('choose'); setPaperRequest((value) => value + 1); } },
        { id: 'plan', label: 'Term plan', icon: <IconCalendar size={20} aria-hidden="true" />, current: planning, onSelect: () => go('term-plan') },
        { id: 'test', label: 'Term test', icon: <IconClipboardList size={20} aria-hidden="true" />, current: termTesting, onSelect: () => go('term-test') },
      ] },
      ...(studio.review ? [{ label: 'Your work', items: [
        { id: 'draft', label: 'Current workbook', icon: <IconFolder size={20} aria-hidden="true" />, current: workbookPage && step !== 'choose', onSelect: () => go('review') },
      ] }] : []),
      supportGroup(),
    ]}>
    {workbookPage && <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: studio.review ? null : 'Generate a draft first.',
      export: studio.printBlocked,
    }} />}
    <main id="main" className={PAGE}>
      {studio.modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved draft. <button className="button quiet" onClick={studio.modelProvider.retry}>Check again</button></p>}
      {!studio.storageAvailable && <p className="message message-warn">This browser is not saving drafts. Download your PDFs before closing the page.</p>}

      {(planning || termTesting) && catalogue.status === 'loading' && <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the curriculum…</p>}
      {(planning || termTesting) && catalogue.status === 'error' && <div className="message message-error" role="alert"><p>The curriculum list could not be loaded. Check the connection and try again.</p><button className="button secondary" onClick={retry}>Try again</button><button className="button quiet" onClick={() => go('choose')}>Back to workbooks</button></div>}

      <Suspense fallback={<ScreenLoading label={planning ? 'Opening the term planner…' : termTesting ? 'Opening the term test…' : step === 'export' ? 'Opening Print…' : 'Opening Check…'} />}>
        {planning && ready && <TermPlanScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} onWorkbook={(id) => { studio.chooseObjective(id); go('choose'); }} />}
        {termTesting && ready && <TermTestScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} />}
        {workbookPage && step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the curriculum…</p>
          : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>The curriculum list could not be loaded. Check the connection and try again.</p><button className="button secondary" onClick={retry}>Try again</button></div>
            : <ScreenContent key="choose" focusHeading={moved}><ChooseStep catalogue={catalogue} studio={studio} showPaper={paperRequest} onGenerated={() => go('review')} onPlanTerm={() => go('term-plan')} onTermTest={() => go('term-test')} /></ScreenContent>)}
        {workbookPage && step === 'review' && <ScreenContent key="review" focusHeading={moved}><ReviewStep studio={studio} catalogue={ready} onContinue={() => go('export')} onBack={() => go('choose')} /></ScreenContent>}
        {workbookPage && step === 'export' && <ScreenContent key="export" focusHeading={moved}><ExportStep studio={studio} onBackToReview={() => go('review')} onNewWorkbook={() => go('choose')} /></ScreenContent>}
      </Suspense>
    </main>
    {confirmDialog}
  </StudioShell>;
}
