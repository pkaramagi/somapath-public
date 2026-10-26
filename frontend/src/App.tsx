import { lazy, Suspense, useRef, useState } from 'react';
import { COUNTRY_NAMES, DifficultySchema, workbookOriginLabel, practiceDefinition } from '@somapath/shared';
import { Icon } from './components/Icon.tsx';
import { useCurriculum, ObjectivePicker } from './features/curriculum/index.ts';
import { ActivityEditor, LearningGuide, useWorkbookStudio, WorkbookLoadingSkeleton } from './features/workbook/index.ts';
import { copySelectedMath } from './lib/copy-maths.ts';

const PrintPreview = lazy(() => import('./features/export/PrintPreview.tsx').then((module) => ({ default: module.PrintPreview })));
type Tab = 'learn' | 'practice' | 'preview';

export default function App() {
  const studio = useWorkbookStudio();
  const { catalogue, retry } = useCurriculum();
  const [tab, setTab] = useState<Tab>('learn');
  const [showAnswers, setShowAnswers] = useState(false);
  const aboutDialog = useRef<HTMLDialogElement>(null);
  const contentTop = useRef<HTMLDivElement>(null);
  const workbook = studio.review?.workbook;
  const providerState = studio.modelProvider.state;
  const nextProvider = providerState.status === 'ready' ? providerState.provider : null;
  const originLabel = workbook ? workbookOriginLabel(workbook.provider) : nextProvider === 'meta' ? 'Live AI generation' : nextProvider === 'mock' ? 'Demo content' : 'Checking generation service';
  const questionCount = workbook?.activities.reduce((count, activity) => count + activity.questions.length, 0) ?? 0;
  const selected = catalogue.status === 'ready' ? catalogue.objectives.find((objective) => objective.id === studio.objectiveId) : undefined;
  const activeDefinition = practiceDefinition(studio.objectiveId);
  const selectedTopic = catalogue.status === 'ready' ? catalogue.topics.find((topic) => topic.id === selected?.topicId) : undefined;
  const selectedTheme = catalogue.status === 'ready' ? catalogue.themes.find((theme) => theme.id === selectedTopic?.themeId) : undefined;
  const activeTopic = selectedTopic?.title ?? selected?.topic ?? 'Mathematics';
  const activeTerm = selectedTopic?.term;
  const changeTab = (next: Tab) => { setTab(next); contentTop.current?.scrollIntoView({ behavior: 'instant', block: 'start' }); };

  return <>
    <a className="skip-link" href="#studio-main">Skip to workbook</a>
    <header className="app-header">
      <a className="brand" href="/" aria-label="SomaPath home">
        <img src="/somapath-logo-192.png" alt="SomaPath" className="brand-logo" width="36" height="36" />
        <span>Soma<span className="brand-accent">Path</span></span>
      </a>
      <div className="header-divider" />
      <span className="studio-label">Workbook studio</span>
      <div className="header-right">
        <span className="demo-pill"><span className="status-dot" />{originLabel}</span>
        <button className="button quiet about-button" onClick={() => aboutDialog.current?.showModal()}>About this studio</button>
      </div>
    </header>

    <div className="workspace">
      <aside className="setup-panel" aria-label="Workbook settings">
        <div className="curriculum-location"><span className="location-icon"><Icon name="book" /></span><div><strong>{selected ? COUNTRY_NAMES[selected.countryCode] : 'Uganda'}</strong><span>Lower secondary curriculum</span></div></div>
        <div className="class-context"><span>{selected?.gradeOrAgeBand ?? 'Senior 1'}</span><span>{selected?.subject ?? 'Mathematics'}</span>{activeTerm && <span>Term {activeTerm}</span>}</div>
        <div className="topic-section"><span className="section-label">Your starting point</span><h2>{activeTopic}</h2><p>From familiar objects to mathematical thinking.</p></div>
        {catalogue.status === 'loading' && <p role="status">Loading source-checked outcomes…</p>}
        {catalogue.status === 'error' && <div className="notice error" role="alert"><p>{catalogue.message}</p><button className="button secondary" onClick={retry}>Try again</button></div>}
        {catalogue.status === 'ready' && <ObjectivePicker objectives={catalogue.objectives} topicRecords={catalogue.topics} themes={catalogue.themes} selectedId={studio.objectiveId} onChange={(id) => { if (studio.chooseObjective(id)) setTab('learn'); }} disabled={studio.busy || studio.regeneratingId !== null} />}
        <fieldset className="draft-settings" disabled={studio.busy || studio.regeneratingId !== null}><legend>Shape the practice</legend>
          <label htmlFor="difficulty">Difficulty</label><select id="difficulty" value={studio.difficulty} onChange={(event) => studio.setDifficulty(DifficultySchema.parse(event.target.value))}><option value="easy">Gentle start</option><option value="medium">Build confidence</option><option value="challenging">A little more challenge</option></select>
          <label htmlFor="activities">Activities</label><select id="activities" value={studio.activityCount} onChange={(event) => studio.setActivityCount(Number(event.target.value))}>{[1, 2, 3, 4].map((count) => <option value={count} key={count}>{count} {count === 1 ? 'activity' : 'activities'} · {count * 2} practice questions</option>)}</select>
          <p className="field-help">Each draft includes a familiar context and a worked example. Changes apply to the next draft.</p>
        </fieldset>
        {providerState.status === 'error' && <div className="notice error" role="alert"><p>{providerState.message}</p><button className="button secondary" onClick={studio.modelProvider.retry}>Check generation service</button></div>}
        <button className="button primary generate-button" disabled={studio.busy || studio.regeneratingId !== null || catalogue.status !== 'ready' || providerState.status !== 'ready' || studio.retryInSeconds > 0} onClick={() => { setTab('learn'); void studio.generate(); }}><Icon name="grid" />{studio.retryInSeconds > 0 ? `Try again in ${studio.retryInSeconds}s` : studio.session.phase === 'generating' ? 'Generating draft…' : workbook ? 'Generate a new draft' : 'Generate draft'}</button>
        {studio.session.phase === 'generating' && <button className="button quiet" onClick={studio.cancel}>Cancel generation</button>}
        <p className="demo-explanation">{nextProvider === 'meta' ? 'Meta writes clear everyday scenarios around checked questions and uses your API credit. Learning guides are prepared.' : nextProvider === 'mock' ? 'Demo drafts use prepared examples. No live AI call or API key is needed.' : 'Checking how new practice drafts will be generated…'}</p>
        <p className="field-help">Blended question-setting pilot: choose Business arithmetic → Express profit or loss as a percentage, with two or more activities, for classroom practice followed by a linked assessment case. Other outcomes currently use classroom practice.</p>
        <div className="sidebar-foot"><span className="sidebar-foot-mark">✓</span><p>Source first. Understand it.<br />Practise, review, then print.</p></div>
      </aside>

      <main id="studio-main" className="studio-main" onCopy={copySelectedMath}>
        <section className="page-intro"><div className="breadcrumb">{selected?.subject ?? 'Mathematics'} <span>/</span> {selected?.gradeOrAgeBand ?? 'Senior 1'} <span>/</span> {selectedTheme && <>{selectedTheme.title}<span>/</span></>} {activeTopic}</div><div className="intro-row"><div><h1>Maths that makes sense.</h1><p>Start with real life. Build the idea. Then put it into practice.</p></div><span className="session-status"><Icon name="check" />{workbook ? studio.review?.reviewed ? 'Reviewed by you' : 'Ready for your review' : 'Built around the syllabus'}</span></div></section>
        <div className="demo-notice"><span className="demo-notice-icon">i</span><span><strong>{workbook?.provider === 'meta' || (!workbook && nextProvider === 'meta') ? 'AI scenarios, with checked maths and a prepared guide.' : workbook?.provider === 'mock' || nextProvider === 'mock' ? 'A working demo, with everyday examples.' : 'Everyday examples, with maths checks.'}</strong> {workbook?.provider === 'meta' ? 'Meta supplied the practice wording. Review the maths, meaning and units before sharing.' : workbook?.provider === 'mock' ? 'This saved draft uses prepared demo content.' : nextProvider === 'meta' ? 'Meta will explain each practice situation in simple English.' : nextProvider === 'mock' ? 'Drafts are prepared locally.' : 'Waiting for the generation service.'} Review the wording and answers before sharing.</span></div>
        {studio.session.phase === 'failed' && <div className="notice error" role="alert"><p>{studio.session.message}</p><button className="button secondary" disabled={studio.retryInSeconds > 0} onClick={() => void studio.generate()}>{studio.retryInSeconds > 0 ? `Try again in ${studio.retryInSeconds}s` : 'Try again'}</button></div>}
        {studio.notice && <div className="notice" role="status">{studio.notice}</div>}
        {!studio.storageAvailable && <div className="notice warning" role="status">This browser could not save your draft. Keep this tab open until you download it.</div>}
        <div className="content-start" ref={contentTop} />
        {studio.session.phase === 'generating' ? <WorkbookLoadingSkeleton activityCount={studio.activityCount} /> : workbook ? <>
          <div className="workbook-summary"><span><Icon name="book" /><strong>Your practice workbook</strong></span><span>{workbook.activities.length} activities <b>·</b> {questionCount} questions <b>·</b> A4 print</span></div>
          <div className="workbook-context"><span>Uganda · Lower secondary · Senior 1 · NCDC Mathematics · copyright 2019</span><code>{workbook.objectiveId}</code>{selectedTheme && <span>Theme: {selectedTheme.title}</span>}</div>
          <div className="editor-navigation">
            <nav aria-label="Workbook sections">
              <button className={`tab-button ${tab === 'learn' ? 'active' : ''}`} aria-current={tab === 'learn' ? 'page' : undefined} onClick={() => changeTab('learn')}>
                <span className="tab-step">1</span>
                <Icon name="book" />
                <span>Learn the idea</span>
              </button>
              <button className={`tab-button ${tab === 'practice' ? 'active' : ''}`} aria-current={tab === 'practice' ? 'page' : undefined} onClick={() => changeTab('practice')}>
                <span className="tab-step">2</span>
                <Icon name="edit" />
                <span>Practice & edit</span>
              </button>
              <button className={`tab-button ${tab === 'preview' ? 'active' : ''}`} aria-current={tab === 'preview' ? 'page' : undefined} onClick={() => changeTab('preview')} disabled={studio.errors.length > 0}>
                <span className="tab-step">3</span>
                <Icon name="printer" />
                <span>Print preview</span>
              </button>
            </nav>
            <span className={`checks-label ${studio.errors.length ? 'has-errors' : ''}`} aria-live="polite">
              {studio.errors.length ? `${studio.errors.length} checks need attention` : '✓ Maths checks passed'}
            </span>
          </div>
          {studio.errors.length > 0 && <div className="notice error" role="alert"><strong>Fix these before printing</strong><ul>{studio.errors.map((issue, index) => <li key={index}><a href={issue.activityId ? `#${issue.activityId}` : '#studio-main'} onClick={() => setTab('practice')}>{issue.message}</a></li>)}</ul></div>}
          {tab === 'learn' && <LearningGuide workbook={workbook} onPractise={() => changeTab('practice')} />}
          {tab === 'practice' && <div className="practice-section">
            <div className="practice-toolbar">
              <div>
                <h2>Try it. Explain your thinking.</h2>
                <p>Review or edit each activity before sharing it.</p>
              </div>
              <label className="toggle-label">
                <span className="toggle-switch">
                  <input type="checkbox" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} />
                  <span className="toggle-slider" />
                </span>
                <span>Show answers & working</span>
              </label>
            </div>
            {studio.review?.undo && <button className="button secondary undo-button" onClick={() => studio.dispatch({ type: 'undo' })}>Undo last regeneration</button>}
            {workbook.activities.map((activity, index) => <ActivityEditor key={activity.id} activity={activity} index={index} provider={workbook.provider} edited={studio.review?.editedIds.includes(activity.id) ?? false} showAnswers={showAnswers} issues={studio.issues.filter((issue) => issue.activityId === activity.id)} onEdit={(edited) => studio.dispatch({ type: 'edit', activity: edited })} onRegenerate={() => void studio.regenerate(activity)} regenerating={studio.regeneratingId === activity.id} busy={studio.busy || studio.regeneratingId !== null} />)}
          </div>}
          {tab === 'preview' && <Suspense fallback={<p role="status">Opening print preview…</p>}><PrintPreview workbook={workbook} /></Suspense>}
          <section className="export-panel" aria-label="Review and download">
            <div className="review-confirmation">
              <span className="review-icon"><Icon name="check" /></span>
              <div>
                <h2>Make it ready for your learners.</h2>
                <p>Maths checks help. Your review makes the difference.</p>
                <label className="review-checkbox">
                  <input type="checkbox" checked={studio.review?.reviewed ?? false} disabled={studio.errors.length > 0 || studio.busy || studio.regeneratingId !== null} onChange={(event) => studio.dispatch({ type: 'review', reviewed: event.target.checked })} />
                  <span>I have reviewed the examples, wording and answers{studio.issues.some((issue) => issue.severity === 'warning') ? ', including the warnings' : ''}.</span>
                </label>
              </div>
            </div>
            <div className="download-actions">
              <button className="button primary" disabled={!studio.review?.reviewed || studio.errors.length > 0 || studio.busy || studio.regeneratingId !== null} onClick={() => void studio.download('student')}>
                <Icon name="download" />
                {studio.exportingKind === 'student' ? 'Preparing workbook…' : 'Download student workbook'}
              </button>
              <button className="button secondary" disabled={!studio.review?.reviewed || studio.errors.length > 0 || studio.busy || studio.regeneratingId !== null} onClick={() => void studio.download('answer-key')}>
                <Icon name="download" />
                {studio.exportingKind === 'answer-key' ? 'Preparing answer key…' : 'Download answer key'}
              </button>
              <span>Two separate A4 PDFs. Practice answers stay out of the student copy.</span>
            </div>
          </section>
        </> : <div className="empty-sheet"><div className="empty-base">{activeDefinition?.topicId === 'number-bases' ? <><span>23<sub>5</sub></span><span>=</span><span>13<sub>10</sub></span></> : activeDefinition?.topicId === 'integers' ? <><span>−2</span><span>0</span><span>+2</span></> : <span className="empty-skill">{activeDefinition?.label ?? 'Maths in everyday life'}</span>}</div><h2>A familiar story. A skill to practise.</h2><p>Choose a learning outcome, then generate a draft with clear quantities and units. You will get an everyday explanation, a worked example and practice you can edit.</p><div className="empty-steps"><span>Understand</span><span>Practise</span><span>Review &amp; print</span></div></div>}
        <footer className="app-footer"><span>Generated draft. Not an official curriculum resource.</span><span>{selected ? 'Syllabus wording checked · edition status unconfirmed' : 'Your work stays in this browser session'}</span></footer>
      </main>
    </div>
    <dialog ref={aboutDialog} className="about-dialog"><button className="button quiet dialog-close" aria-label="Close studio information" onClick={() => aboutDialog.current?.close()}><Icon name="close" /></button><h2>A small, working beginning.</h2><p>This studio has representative practice for 31 verified outcomes across all 14 Uganda Senior 1 topics. Other outcomes and deeper activities remain to be added. The source wording was checked against the supplied NCDC syllabus. Its copyright year is 2019; we have not confirmed whether it is the latest version.</p><p>In demo mode, all content uses prepared examples. In live mode, Meta AI writes the scenario wording around prepared, checked mathematics. The learning guide stays prepared. Mama Mary, Mr Kato and Auntie Amina are fictional characters in everyday learning stories. The syllabus wording is kept separate. Maths is checked in code, but an adult still reviews before export.</p><p>The app collects no learner names or personal details. The current draft is kept in this browser session.</p><button className="button primary" onClick={() => aboutDialog.current?.close()}>Back to the studio</button></dialog>
  </>;
}
