import {
  IconBook2,
  IconCheck,
  IconDownload,
  IconEdit,
  IconRefresh,
  IconArrowRight,
  IconLayoutGrid,
  IconX,
  IconPrinter,
  IconInfoCircle,
  IconAlertTriangle,
  IconChevronRight,
  IconChevronDown,
  type Icon as TablerIcon,
} from '@tabler/icons-react';

export type IconName =
  | 'book'
  | 'check'
  | 'download'
  | 'edit'
  | 'refresh'
  | 'arrow'
  | 'grid'
  | 'close'
  | 'printer'
  | 'info'
  | 'alert'
  | 'chevronRight'
  | 'chevronDown';

const iconMap: Record<IconName, TablerIcon> = {
  book: IconBook2,
  check: IconCheck,
  download: IconDownload,
  edit: IconEdit,
  refresh: IconRefresh,
  arrow: IconArrowRight,
  grid: IconLayoutGrid,
  close: IconX,
  printer: IconPrinter,
  info: IconInfoCircle,
  alert: IconAlertTriangle,
  chevronRight: IconChevronRight,
  chevronDown: IconChevronDown,
};

interface IconProps {
  name: IconName;
  size?: number | string;
  stroke?: number | string;
  className?: string;
}

export function Icon({ name, size = 18, stroke = 1.8, className }: IconProps) {
  const Component = iconMap[name];
  if (!Component) return null;
  return <Component size={size} stroke={stroke} className={className} aria-hidden="true" />;
}

export {
  IconBook2,
  IconCheck,
  IconDownload,
  IconEdit,
  IconRefresh,
  IconArrowRight,
  IconLayoutGrid,
  IconX,
  IconPrinter,
  IconInfoCircle,
  IconAlertTriangle,
  IconChevronRight,
  IconChevronDown,
};
