import { useEffect, useState, type ReactNode } from 'react';
import { EMPTY_PRINT_BRANDING, hasPrintBranding, PrintBrandingSchema, type PrintBranding } from '@somapath/shared';
import { PrintSettingsContext } from '../lib/print-settings.ts';

const KEY = 'somapath.print-branding.v1';
function load(): PrintBranding {
  try {
    const parsed = PrintBrandingSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    if (parsed.success) return parsed.data;
  } catch { /* Printing remains available when storage is blocked. */ }
  return EMPTY_PRINT_BRANDING;
}

export function PrintSettingsProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(load);
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(profile)); }
    catch { queueMicrotask(() => setStorageAvailable(false)); }
  }, [profile]);
  return <PrintSettingsContext.Provider value={{ profile, branding: hasPrintBranding(profile) ? profile : undefined, storageAvailable,
    update: (change) => setProfile((previous) => ({ ...previous, ...change })), clear: () => setProfile(EMPTY_PRINT_BRANDING) }}>
    {children}
  </PrintSettingsContext.Provider>;
}
