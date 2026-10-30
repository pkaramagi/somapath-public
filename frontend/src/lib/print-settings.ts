import { createContext, useContext } from 'react';
import type { PrintBranding } from '@somapath/shared';

export const PrintSettingsContext = createContext<{
  profile: PrintBranding; branding: PrintBranding | undefined; storageAvailable: boolean;
  update: (change: Partial<PrintBranding>) => void; clear: () => void;
} | null>(null);

export function usePrintSettings() {
  const settings = useContext(PrintSettingsContext);
  if (!settings) throw new Error('Print settings provider is missing');
  return settings;
}
