import { IconAlertTriangle, IconCheck, IconDownload, IconEdit, IconInfoCircle, IconRefresh, type Icon as TablerIcon } from '@tabler/icons-react';

export type IconName = 'alert' | 'check' | 'download' | 'edit' | 'info' | 'refresh';

const iconMap: Record<IconName, TablerIcon> = {
  alert: IconAlertTriangle, check: IconCheck, download: IconDownload, edit: IconEdit, info: IconInfoCircle, refresh: IconRefresh,
};

/** Decorative only: every icon sits next to a text label. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const Component = iconMap[name];
  return <Component size={size} stroke={1.8} aria-hidden="true" />;
}
