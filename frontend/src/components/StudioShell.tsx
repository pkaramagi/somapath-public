import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconArrowsExchange, IconMenu2, IconSparkles, IconX } from '@tabler/icons-react';
import type { ModelProvider } from '@somapath/shared';
import { navigate } from '../lib/router.ts';
import { Logo } from './Logo.tsx';

export interface ShellItem { id: string; label: string; icon: ReactNode; current: boolean; onSelect: () => void; badge?: string }
export interface ShellGroup { label: string; items: ShellItem[] }

const MODE = 'flex-1 inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-pill border-0 px-2 font-display text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
/** Selected and unselected looks are separate class sets, so no two background colours compete. */
const OFF = 'bg-transparent text-ink-muted hover:text-ink';

/** The drafting mode, at the foot of the sidebar: what it means in one line, and the switch. */
function ModeCard({ mode, available, onMode }: { mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void }) {
  if (!mode) return null;
  const aiOffered = available.includes('meta');
  return <div className={`rounded-card p-3 ${mode === 'meta' ? 'bg-muse-tint' : 'bg-sun-tint'}`}>
    <p className={`mb-0.5 flex items-center gap-2 font-display font-bold ${mode === 'meta' ? 'text-muse' : 'text-ink'}`}>
      <span className={`h-2 w-2 rounded-full ${mode === 'meta' ? 'bg-muse' : 'bg-sun'}`} aria-hidden="true" />{mode === 'meta' ? 'Muse is on' : 'Demo mode'}</p>
    <p className="mb-2 text-sm text-ink-muted">{mode === 'meta' ? 'Muse writes drafts. You review before printing.' : 'Demo mode: prepared content, checked by the studio. Switch to AI (Muse) to have Muse write it.'}</p>
    <div className="flex rounded-pill bg-surface p-1" role="group" aria-label="Drafting mode for new drafts">
      <button type="button" className={`${MODE} ${mode === 'mock' ? 'bg-paper text-ink shadow-panel' : OFF}`} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
      <button type="button" className={`${MODE} ${mode === 'meta' ? 'bg-muse text-on-action' : OFF}`} aria-pressed={mode === 'meta'} disabled={!aiOffered}
        aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}><IconSparkles size={14} aria-hidden="true" />AI (Muse)</button>
    </div>
    {!aiOffered && <p id="ai-mode-reason" className="mb-0 mt-2 text-sm text-ink-muted">AI mode is not available here. You can use Demo.</p>}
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
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = () => { setOpen(false); requestAnimationFrame(() => menuButton.current?.focus()); };
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => [...(sidebar.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? [])];
    sidebar.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeMenu(); }
      if (event.key !== 'Tab') return;
      const buttons = controls();
      const first = buttons[0]; const last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const breakpoint = window.matchMedia?.('(min-width: 900px)');
    const onWiden = () => { if (breakpoint?.matches) setOpen(false); };
    breakpoint?.addEventListener('change', onWiden);
    window.addEventListener('keydown', handleKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKey); breakpoint?.removeEventListener('change', onWiden); };
  }, [open]);
  const select = (item: ShellItem) => { setOpen(false); item.onSelect(); };
  // The logo goes to the website home, as it does on the public pages.
  const homeLogo = (size: number, text: string) => <a href="/" className="no-underline" aria-label="SomaPath home"
    onClick={(event) => { event.preventDefault(); setOpen(false); navigate('/'); window.scrollTo({ top: 0 }); }}><Logo size={size} className={text} /></a>;
  // print:block: the hidden sidebar must not keep its grid column when a page (the term plan) is printed.
  return <div className="min-h-screen bg-paper xl:grid xl:grid-cols-[248px_minmax(0,1fr)] print:block">
    <a className="skip-link print:hidden" href="#main">Skip to the studio</a>
    <aside ref={sidebar} id="studio-sidebar" aria-label="Studio" role={open ? 'dialog' : undefined} aria-modal={open ? true : undefined} className={`z-30 flex w-[248px] flex-col gap-1 border-r border-line-soft bg-surface px-3 py-4 print:hidden xl:sticky xl:top-0 xl:h-screen xl:overflow-y-auto
      max-xl:fixed max-xl:inset-y-0 max-xl:left-0 max-xl:overflow-y-auto max-xl:shadow-menu max-xl:transition-transform ${open ? 'max-xl:translate-x-0' : 'max-xl:-translate-x-full max-xl:invisible'}`}>
      <div className="flex items-center px-2 pb-3">
        {homeLogo(30, 'text-lg')}
        <button type="button" className="ml-auto grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-paper xl:hidden" aria-label="Close menu" onClick={closeMenu}><IconX size={22} aria-hidden="true" /></button>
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
    {open && <div className="fixed inset-0 z-20 bg-ink/40 xl:hidden" aria-hidden="true" onClick={closeMenu} />}

    <div className="min-w-0" inert={open}>
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line-soft bg-surface/95 px-3 py-2 backdrop-blur print:hidden xl:hidden">
        <button ref={menuButton} type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-paper" aria-label="Open menu" aria-expanded={open} aria-controls="studio-sidebar" onClick={() => setOpen(true)}><IconMenu2 size={24} aria-hidden="true" /></button>
        <div className="min-w-0">{homeLogo(26, 'text-md')}<span className="block text-sm text-ink-muted">{country}</span></div>
        {mode && <span className={`badge ml-auto ${mode === 'meta' ? 'badge-muse' : 'badge-demo'}`}>{mode === 'meta' ? <><IconSparkles size={14} aria-hidden="true" />Muse on</> : 'Demo'}</span>}
      </div>
      {children}
    </div>
  </div>;
}
