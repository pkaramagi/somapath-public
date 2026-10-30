import { useEffect, useRef } from 'react';
import { NotificationProvider } from './components/Notifications.tsx';
import { IconBook, IconCalendar, IconClipboardList, IconFolder } from '@tabler/icons-react';
import { StepNav, type Step } from './components/StepNav.tsx';
import { Welcome, type Country } from './components/Welcome.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { AboutPage, TeamPage } from './components/SitePages.tsx';
import { StudioShell } from './components/StudioShell.tsx';
import { supportGroup } from './components/support-group.tsx';
import { useConfirm } from './components/ConfirmDialog.tsx';
import { PAGE } from './components/layout.ts';
import { ChooseStep } from './features/curriculum/ChooseStep.tsx';
import { useCurriculum } from './features/curriculum/useCurriculum.ts';
import { ReviewStep } from './features/workbook/ReviewStep.tsx';
import { useWorkbookStudio } from './features/workbook/useWorkbookStudio.ts';
import { ExportStep } from './features/export/ExportStep.tsx';
import { ZambiaEceStudio } from './features/zambia-ece/ZambiaEceStudio.tsx';
import { TermPlanScreen } from './features/term-plan/TermPlanScreen.tsx';
import { navigate, parseRoute, studioPath, usePath, type Screen } from './lib/router.ts';
import { TermTestScreen } from './features/term-test/index.ts';

function UgandaStudio({ screen, onChangeCountry }: { screen: Screen | null; onChangeCountry: () => void }) {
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
  const moved = useRef(false);
  const go = (next: Screen) => { moved.current = true; navigate(studioPath('UG', next)); window.scrollTo({ top: 0 }); };
  useEffect(() => { if (moved.current) document.getElementById(planning ? 'term-plan-title' : termTesting ? 'term-test-title' : 'step-title')?.focus(); }, [resolved, planning, termTesting]);
  const workbookPage = !planning && !termTesting;

  return <StudioShell country="Uganda" countryNote="Lower secondary · NCDC" mode={provider} available={available} onMode={studio.modelProvider.choose} onChangeCountry={onChangeCountry}
    groups={[
      { label: 'Make', items: [
        { id: 'workbook', label: 'New workbook', icon: <IconBook size={20} aria-hidden="true" />, current: workbookPage && step === 'choose', onSelect: () => go('choose') },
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

      {planning && ready && <TermPlanScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} onWorkbook={(id) => { studio.chooseObjective(id); go('choose'); }} />}
      {termTesting && ready && <TermTestScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} />}
      {workbookPage && step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the curriculum…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>The curriculum list could not be loaded. Check the connection and try again.</p><button className="button secondary" onClick={retry}>Try again</button></div>
          : <ChooseStep catalogue={catalogue} studio={studio} onGenerated={() => go('review')} onPlanTerm={() => go('term-plan')} onTermTest={() => go('term-test')} />)}
      {workbookPage && step === 'review' && <ReviewStep studio={studio} catalogue={ready} onContinue={() => go('export')} onBack={() => go('choose')} />}
      {workbookPage && step === 'export' && <ExportStep studio={studio} onBackToReview={() => go('review')} onNewWorkbook={() => go('choose')} />}
    </main>
    {confirmDialog}
  </StudioShell>;
}

const COUNTRY_KEY = 'somapath.country';
function savedCountry(): Country | null {
  try { const value = localStorage.getItem(COUNTRY_KEY); return value === 'UG' || value === 'ZM' ? value : null; } catch { return null; }
}

/** Home remains Home on every visit; the studio button resumes the remembered country. */
function startPath(path: string): string {
  return parseRoute(path) ? path : '/';
}

/** The website (Home, About, Team) has a top header; the studios have the sidebar. */
function AppContent() {
  const path = usePath(startPath);
  const route = parseRoute(path);
  useEffect(() => { if (!route) navigate('/', { replace: true }); }, [route]);
  const choose = (next: Country) => {
    try { localStorage.setItem(COUNTRY_KEY, next); } catch { /* The choice still applies for this visit. */ }
    navigate(studioPath(next)); window.scrollTo({ top: 0 });
  };
  // There are two studios, so switching goes straight to the other one; each keeps its own saved work.
  const change = () => { if (route?.kind === 'studio') choose(route.country === 'UG' ? 'ZM' : 'UG'); };
  // "Open the studio": the remembered country, or the country choice on Home.
  const openStudio = () => {
    const saved = savedCountry();
    if (saved) { navigate(studioPath(saved)); window.scrollTo({ top: 0 }); return; }
    navigate('/#countries');
    requestAnimationFrame(() => { const target = document.getElementById('countries'); target?.scrollIntoView(); target?.focus(); });
  };
  if (!route || route.kind === 'welcome') return <PublicLayout current="home" onOpenStudio={openStudio}><Welcome onChoose={choose} /></PublicLayout>;
  if (route.kind === 'site') return <PublicLayout current={route.page} onOpenStudio={openStudio}>{route.page === 'about' ? <AboutPage onOpenStudio={openStudio} /> : <TeamPage />}</PublicLayout>;
  return route.country === 'UG' ? <UgandaStudio key="UG" screen={route.screen} onChangeCountry={change} /> : <ZambiaEceStudio key="ZM" screen={route.screen} onChangeCountry={change} />;
}

export default function App() {
  return <NotificationProvider><AppContent /></NotificationProvider>;
}
