// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { SchoolBranding } from './SchoolBranding.tsx';
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('prepares a selected logo using a data URL compatible with the production image policy', async () => {
  const decoded: string[] = [];
  vi.stubGlobal('Image', class {
    src = ''; naturalWidth = 180; naturalHeight = 90;
    async decode() { decoded.push(this.src); }
  });
  const logo = 'data:image/png;base64,cHJlcGFyZWQ=';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(logo);
  render(<SchoolBranding />);
  fireEvent.click(screen.getByText('School details and print heading'));
  fireEvent.change(screen.getByLabelText(/School logo \(PNG or JPEG/), { target: { files: [new File(['fake raster fixture'], 'logo.png', { type: 'image/png' })] } });
  expect((await screen.findByAltText('Current school logo')).getAttribute('src')).toBe(logo);
  expect(decoded[0]).toMatch(/^data:image\/png;base64,/);
});

it('keeps a saved logo when a replacement has an unsupported format, and can clear the profile', async () => {
  const logo = 'data:image/png;base64,aGVsbG8=';
  localStorage.setItem('somapath.print-branding.v1', JSON.stringify({ schoolName: 'Example school', logo }));
  render(<SchoolBranding />);
  fireEvent.click(screen.getByText('School details and print heading'));
  fireEvent.change(screen.getByLabelText(/School logo \(PNG or JPEG/), { target: { files: [new File(['fake'], 'logo.svg', { type: 'image/svg+xml' })] } });
  await screen.findByRole('alert');
  expect(screen.getByAltText('Current school logo').getAttribute('src')).toBe(logo);
  expect(screen.getByLabelText('School name')).toHaveProperty('value', 'Example school');
  fireEvent.click(screen.getByRole('button', { name: 'Clear school details', hidden: true }));
  expect(screen.queryByAltText('Current school logo')).toBeNull();
});
