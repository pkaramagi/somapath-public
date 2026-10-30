import { render as renderComponent, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { NotificationProvider } from '../components/Notifications.tsx';
import { PrintSettingsProvider } from '../app/PrintSettingsProvider.tsx';

/** Feature tests use the same notification boundary as the app. Rerenders keep the provider. */
export function renderWithNotifications(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return renderComponent(ui, { ...options, wrapper: ({ children }) => <NotificationProvider><PrintSettingsProvider>{children}</PrintSettingsProvider></NotificationProvider> });
}
