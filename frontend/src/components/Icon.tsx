import { IconAlertTriangle, IconArrowBackUp, IconCheck, IconCopy, IconDownload, IconEdit, IconInfoCircle, IconPlus, IconPrinter, IconRefresh, type Icon as TablerIcon } from '@tabler/icons-react';

export type IconName = 'alert' | 'check' | 'copy' | 'download' | 'edit' | 'info' | 'plus' | 'printer' | 'refresh' | 'undo';

const iconMap: Record<IconName, TablerIcon> = {
  alert: IconAlertTriangle, check: IconCheck, copy: IconCopy, download: IconDownload, edit: IconEdit, info: IconInfoCircle, plus: IconPlus, printer: IconPrinter, refresh: IconRefresh, undo: IconArrowBackUp,
};

/** Decorative only: every icon sits next to a text label. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const Component = iconMap[name];
  return <Component size={size} stroke={1.8} aria-hidden="true" />;
}
