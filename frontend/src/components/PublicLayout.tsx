import { useState, type ReactNode } from 'react';
import { IconArrowRight, IconMenu2, IconX } from '@tabler/icons-react';
import { navigate } from '../lib/router.ts';
import { Logo } from './Logo.tsx';

type Page = 'home' | 'about' | 'team';
const LINKS: { page: Page; label: string; path: string }[] = [
  { page: 'home', label: 'How it works', path: '/' },
  { page: 'about', label: 'About', path: '/about' },
  { page: 'team', label: 'Team', path: '/team' },
];
export const SITE_SECTION = 'mx-auto max-w-[1040px] px-8 max-md:px-4';

/**
 * The website frame for Home, About and Team: a top header in the studio's design, without the sidebar.
 * "Open the studio" goes to the teacher's country, or to the country choice on Home.
 */
export function PublicLayout({ current, onOpenStudio, children }: { current: Page; onOpenStudio: () => void; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const go = (path: string) => { setMenu(false); navigate(path); window.scrollTo({ top: 0 }); };
  return <div className="min-h-screen overflow-x-hidden bg-paper">
    <a className="skip-link print:hidden" href="#main">Skip to the content</a>
    <header className="sticky top-0 z-10 border-b border-line-soft bg-surface/95 backdrop-blur">
      <div className={`${SITE_SECTION} relative flex min-h-16 items-center gap-2`}>
        <a href="/" className="no-underline" onClick={(event) => { event.preventDefault(); go('/'); }} aria-label="SomaPath home"><Logo size={34} className="text-lg" /></a>
        <nav className="ml-8 flex gap-1 max-md:hidden" aria-label="Website">
          {LINKS.map((link) => <a key={link.page} href={link.path} aria-current={current === link.page ? 'page' : undefined}
            className="rounded-pill px-3.5 py-2 font-display font-bold text-ink-muted no-underline hover:bg-paper aria-[current=page]:text-ink"
            onClick={(event) => { event.preventDefault(); go(link.path); }}>{link.label}</a>)}
        </nav>
        <button type="button" className="button primary ml-auto max-md:hidden" onClick={onOpenStudio}>Open the studio<IconArrowRight size={18} aria-hidden="true" /></button>
        <button type="button" className="ml-auto hidden h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-paper max-md:grid" aria-expanded={menu} aria-controls="site-menu"
          aria-label={menu ? 'Close menu' : 'Menu'} onClick={() => setMenu(!menu)}>{menu ? <IconX size={24} aria-hidden="true" /> : <IconMenu2 size={24} aria-hidden="true" />}</button>
        {menu && <div id="site-menu" className="absolute inset-x-3 top-full z-20 mt-2 flex flex-col gap-1 rounded-card border border-line-soft bg-surface p-2 shadow-menu md:hidden">
          {LINKS.map((link) => <a key={link.page} href={link.path} className="rounded-control px-3 py-3 font-display font-bold text-ink no-underline hover:bg-paper" onClick={(event) => { event.preventDefault(); go(link.path); }}>{link.label}</a>)}
          <button type="button" className="button primary mt-1 w-full" onClick={() => { setMenu(false); onOpenStudio(); }}>Open the studio</button>
        </div>}
      </div>
    </header>
    <main id="main">{children}</main>
    <footer className={`${SITE_SECTION} flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-ink-muted`}>
      <span>Independent project; not reviewed or approved by NCDC or the Zambian Ministry of Education. No learner names or details are collected.</span>
      <span>Pictures: OpenMoji, CC BY-SA 4.0</span>
    </footer>
  </div>;
}
