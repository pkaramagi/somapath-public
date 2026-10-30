import { IconHome, IconInfoCircle, IconUser, IconMessage } from '@tabler/icons-react';
import { navigate } from '../lib/router.ts';
import type { ShellGroup } from './StudioShell.tsx';

/** Website information shared by both studios. These are not support services. */
export function supportGroup(): ShellGroup {
  const open = (path: string) => { navigate(path); window.scrollTo({ top: 0 }); };
  return { label: 'Explore', items: [
    { id: 'website', label: 'Home', icon: <IconHome size={20} aria-hidden="true" />, current: false, onSelect: () => open('/') },
    { id: 'about', label: 'About SomaPath', icon: <IconInfoCircle size={20} aria-hidden="true" />, current: false, onSelect: () => open('/about') },
    { id: 'creator', label: 'Creator', icon: <IconUser size={20} aria-hidden="true" />, current: false, onSelect: () => open('/team') },
    { id: 'feedback', label: 'Teacher feedback', icon: <IconMessage size={20} aria-hidden="true" />, current: false, onSelect: () => open('/feedback') },
  ] };
}
