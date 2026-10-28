import { IconHome, IconInfoCircle } from '@tabler/icons-react';
import { navigate } from '../lib/router.ts';
import type { ShellGroup } from './StudioShell.tsx';

/** The same last group in both studios: the website's About page and Home. */
export function supportGroup(): ShellGroup {
  const open = (path: string) => { navigate(path); window.scrollTo({ top: 0 }); };
  return { label: 'Support', items: [
    { id: 'about', label: 'About SomaPath', icon: <IconInfoCircle size={20} aria-hidden="true" />, current: false, onSelect: () => open('/about') },
    { id: 'website', label: 'SomaPath website', icon: <IconHome size={20} aria-hidden="true" />, current: false, onSelect: () => open('/') },
  ] };
}
