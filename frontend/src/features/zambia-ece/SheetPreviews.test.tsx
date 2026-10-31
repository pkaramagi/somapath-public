// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { SheetPreviews } from './SheetPreviews.tsx';
import { zambiaPackFixture } from './zambia-ece-fixture.test-data.ts';
import { previewZambiaEcePdf } from '../../lib/api/index.ts';

vi.mock('../../lib/api/index.ts', () => ({ previewZambiaEcePdf: vi.fn(() => new Promise(() => undefined)) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('shows a page skeleton instead of the preview while Muse draws, then the preview', () => {
  const pack = zambiaPackFixture();
  const view = render(<SheetPreviews pack={pack} selectedId={null} onSelect={() => undefined} colour={false} onColour={() => undefined} drawing />);
  expect(screen.getByText(/Muse is drawing the pictures. The page appears here/)).toBeTruthy();
  expect(previewZambiaEcePdf).not.toHaveBeenCalled();
  view.rerender(<SheetPreviews pack={pack} selectedId={null} onSelect={() => undefined} colour={false} onColour={() => undefined} />);
  expect(screen.queryByText(/Muse is drawing the pictures/)).toBeNull();
  expect(previewZambiaEcePdf).toHaveBeenCalledTimes(1);
});
