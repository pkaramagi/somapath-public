import { useEffect, useState, type ReactNode } from 'react';
import { IconArrowsExchange, IconMenu2, IconSparkles, IconX } from '@tabler/icons-react';
import type { ModelProvider } from '@somapath/shared';
import { Logo } from './Logo.tsx';

export interface ShellItem { id: string; label: string; icon: ReactNode; current: boolean; onSelect: () => void; badge?: string }
export interface ShellGroup { label: string; items: ShellItem[] }

const MODE = 'flex-1 inline-flex min-h-10 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-pill border-0 px-2 font-display text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
/** Selected and unselected looks are separate class sets, so no two background colours compete. */
const OFF = 'bg-transparent text-ink-muted hover:text-ink';

/** The drafting mode, at the foot of the sidebar: what it means in one line, and the switch. */
function ModeCard({ mode, available, onMode }: { mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void }) {
  if (!mode) return null;
  const aiOffered = available.includes('meta');
  return <div className={`rounded-card p-3 ${mode === 'meta' ? 'bg-muse-tint' : 'bg-sun-tint'}`}>
    <p className={`mb-0.5 flex items-center gap-2 font-display font-bold ${mode === 'meta' ? 'text-muse' : 'text-ink'}`}>
      <span className={`h-2 w-2 rounded-full ${mode === 'meta' ? 'bg-muse' : 'bg-sun'}`} aria-hidden="true" />{mode === 'meta' ? 'Muse is on' : 'Demo mode'}</p>
    <p className="mb-2 text-sm text-ink-muted">{mode === 'meta' ? 'Muse writes. The studio checks every answer.' : 'Demo mode: prepared content, checked by the studio. Switch to AI (Muse) to have Muse write it.'}</p>
    <div className="flex rounded-pill bg-surface p-1" role="group" aria-label="Drafting mode for new drafts">
      <button type="button" className={`${MODE} ${mode === 'mock' ? 'bg-paper text-ink shadow-panel' : OFF}`} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
      <button type="button" className={`${MODE} ${mode === 'meta' ? 'bg-muse text-on-action' : OFF}`} aria-pressed={mode === 'meta'} disabled={!aiOffered}
        aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}><IconSparkles size={14} aria-hidden="true" />AI (Muse)</button>
    </div>
    {!aiOffered && <span id="ai-mode-reason" className="sr-only">AI mode needs a Meta API key on the server.</span>}
  </div>;
}

/**
 * The studio frame: one sidebar for every studio page (country, what to make, your work, support, mode).
 * On wide screens it stays beside the page; below 900px it slides in from the menu button.
 */
export function StudioShell({ country, countryNote, groups, mode, available, onMode, onChangeCountry, children }: {
  country: string; countryNote: string; groups: ShellGroup[];
  mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void;
  onChangeCountry: () => void; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const select = (item: ShellItem) => { setOpen(false); item.onSelect(); };
  // print:block: the hidden sidebar must not keep its grid column when a page (the term plan) is printed.
  return <div className="min-h-screen bg-paper xl:grid xl:grid-cols-[248px_minmax(0,1fr)] print:block">
    <a className="skip-link print:hidden" href="#main">Skip to the studio</a>
    <aside id="studio-sidebar" aria-label="Studio" className={`z-30 flex w-[248px] flex-col gap-1 border-r border-line-soft bg-surface px-3 py-4 print:hidden xl:sticky xl:top-0 xl:h-screen xl:overflow-y-auto
      max-xl:fixed max-xl:inset-y-0 max-xl:left-0 max-xl:overflow-y-auto max-xl:shadow-menu max-xl:transition-transform ${open ? 'max-xl:translate-x-0' : 'max-xl:-translate-x-full max-xl:invisible'}`}>
      <div className="flex items-center px-2 pb-3">
        <Logo size={30} className="text-lg" />
        <button type="button" className="ml-auto grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-paper xl:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><IconX size={22} aria-hidden="true" /></button>
      </div>
      <div className="mx-1 mb-3 rounded-control border border-line-soft bg-paper px-3 py-2">
        <span className="block font-display font-bold">{country}</span><span className="block text-sm text-ink-muted">{countryNote}</span>
        <button type="button" onClick={() => { setOpen(false); onChangeCountry(); }}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-bold text-action hover:underline">
          <IconArrowsExchange size={16} aria-hidden="true" />Switch to {country === 'Uganda' ? 'Zambia' : 'Uganda'}
        </button>
      </div>
      <nav aria-label="Studio pages" className="flex flex-col gap-1">
        {groups.map((group) => <div key={group.label} className="flex flex-col gap-1">
          <p className="mb-0 px-3 pb-1 pt-2 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">{group.label}</p>
          {group.items.map((item) => <button key={item.id} type="button" aria-current={item.current ? 'page' : undefined} onClick={() => select(item)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-left font-display font-bold text-ink-muted hover:bg-paper hover:text-ink aria-[current=page]:bg-action-tint aria-[current=page]:text-action">
            {item.icon}<span className="flex-1">{item.label}</span>{item.badge && <span className="rounded-pill bg-sun px-2 text-sm text-ink">{item.badge}</span>}
          </button>)}
        </div>)}
      </nav>
      <div className="flex-1" />
      <ModeCard mode={mode} available={available} onMode={onMode} />
    </aside>
    {open && <div className="fixed inset-0 z-20 bg-ink/40 xl:hidden" aria-hidden="true" onClick={() => setOpen(false)} />}

    <div className="min-w-0">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line-soft bg-surface/95 px-3 py-2 backdrop-blur print:hidden xl:hidden">
        <button type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-paper" aria-label="Open menu" aria-expanded={open} aria-controls="studio-sidebar" onClick={() => setOpen(true)}><IconMenu2 size={24} aria-hidden="true" /></button>
        <Logo size={26} className="text-md" />
        {mode && <span className={`badge ml-auto ${mode === 'meta' ? 'badge-muse' : 'badge-demo'}`}>{mode === 'meta' ? <><IconSparkles size={14} aria-hidden="true" />Muse on</> : 'Demo'}</span>}
      </div>
      {children}
    </div>
  </div>;
}
