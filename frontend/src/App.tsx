import { lazy, Suspense, useEffect } from 'react';
import { NotificationProvider } from './components/Notifications.tsx';
import { Welcome, type Country } from './components/Welcome.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { PAGE } from './components/layout.ts';
import { ScreenLoading } from './components/ScreenLoading.tsx';
import { ScreenContent } from './app/ScreenContent.tsx';
import { navigate, parseRoute, studioPath, usePath } from './lib/router.ts';
import { SAMPLE_LESSON } from './lib/sample-lesson.ts';
import { PrintSettingsProvider } from './app/PrintSettingsProvider.tsx';

const UgandaStudio = lazy(() => import('./app/UgandaStudio.tsx').then((module) => ({ default: module.UgandaStudio })));
const ZambiaEceStudio = lazy(() => import('./features/zambia-ece/ZambiaEceStudio.tsx').then((module) => ({ default: module.ZambiaEceStudio })));
const AboutPage = lazy(() => import('./components/SitePages.tsx').then((module) => ({ default: module.AboutPage })));
const TeamPage = lazy(() => import('./components/SitePages.tsx').then((module) => ({ default: module.TeamPage })));
const PrivacyPage = lazy(() => import('./components/SitePages.tsx').then((module) => ({ default: module.PrivacyPage })));
const FeedbackPage = lazy(() => import('./features/feedback/FeedbackPage.tsx').then((module) => ({ default: module.FeedbackPage })));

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
  const sample = () => {
    try { localStorage.setItem(COUNTRY_KEY, 'UG'); } catch { /* The sample still opens without storage. */ }
    navigate(SAMPLE_LESSON.path); window.scrollTo({ top: 0 });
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
  if (!route || route.kind === 'welcome') return <PublicLayout current="home" onOpenStudio={openStudio}><Welcome onChoose={choose} onSample={sample} /></PublicLayout>;
  if (route.kind === 'site') return <PublicLayout current={route.page} onOpenStudio={openStudio}>
    <Suspense fallback={<ScreenLoading label="Opening the page…" />}>
      <ScreenContent key={route.page} focusHeading>{route.page === 'about' ? <AboutPage onOpenStudio={openStudio} /> : route.page === 'feedback' ? <FeedbackPage /> : route.page === 'privacy' ? <PrivacyPage /> : <TeamPage />}</ScreenContent>
    </Suspense>
  </PublicLayout>;
  return <Suspense fallback={<main id="main" className={PAGE}><ScreenLoading label={`Opening the ${route.country === 'UG' ? 'Uganda' : 'Zambia'} studio…`} /></main>}>
    {route.country === 'UG' ? <UgandaStudio key="UG" screen={route.screen} onChangeCountry={change} /> : <ZambiaEceStudio key="ZM" screen={route.screen} onChangeCountry={change} />}
  </Suspense>;
}

export default function App() {
  return <NotificationProvider><PrintSettingsProvider><AppContent /></PrintSettingsProvider></NotificationProvider>;
}
