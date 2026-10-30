// @vitest-environment jsdom
import { renderWithNotifications as render } from '../../test/render.tsx';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, STORY_SCENE_PROMPT_VERSION,
  type AcceptedStoryPicture, type Activity, type Workbook,
} from '@somapath/shared';
import { ActivityCard } from './ActivityCard.tsx';
import { WorkbookPictureControls } from './WorkbookPictureControls.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const acceptedPicture: AcceptedStoryPicture = {
  origin: 'muse',
  promptVersion: STORY_SCENE_PROMPT_VERSION,
  imageModel: SCENE_IMAGE_MODEL,
  segmentModel: SCENE_SEGMENT_MODEL,
  attempts: 1,
  durationMs: 1800,
  description: {
    setting: 'a market stall',
    place: 'Lira',
    people: ['a young woman'],
    objects: ['table', 'basket'],
  },
  objectCounts: [1, 1],
  personCount: 1,
  countedObject: { noun: 'mango', allowedCount: 9, samCount: 0 },
  confidences: [0.91, 0.88, 0.94],
  mime: 'image/png',
  data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
  width: 1200,
  height: 800,
  signature: '0'.repeat(64),
};

function makeWorkbook(provider: 'mock' | 'meta' = 'meta'): Workbook {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    objectiveId: 'UG-LS-MATH-2019-S1-NB-001',
    countryCode: 'UG',
    title: 'Number Bases',
    audience: 'teacher',
    difficulty: 'medium',
    language: 'en',
    provider,
    promptVersion: 'v1',
    generatedAt: '2026-10-29T10:00:00.000Z',
    activities: [
      {
        id: 'guided',
        section: 'guided',
        title: 'Guided practice',
        instructions: 'Follow the steps.',
        questions: [
          {
            id: 'guided-1',
            kind: 'base-conversion',
            prompt: 'In Lira, Sarah sets a basket on a table and counts 14 (base 5) mangoes. Convert 14 (base 5) to base 10.',
            digits: '14',
            fromBase: 5,
            toBase: 10,
            expectedAnswer: '9',
          },
          {
            id: 'guided-2',
            kind: 'base-conversion',
            prompt: 'In Gulu, Okello counts 21 (base 5) books. Convert 21 (base 5) to base 10.',
            digits: '21',
            fromBase: 5,
            toBase: 10,
            expectedAnswer: '11',
          },
        ],
      },
      {
        id: 'short',
        section: 'short',
        title: 'Short-response items',
        instructions: 'Answer each question.',
        questions: [{
          id: 'short-1',
          kind: 'base-conversion',
          prompt: 'Convert 23 (base 5) to base 10.',
          digits: '23',
          fromBase: 5,
          toBase: 10,
          expectedAnswer: '13',
        }],
      },
    ],
  };
}

describe('WorkbookPictureControls and story-edit picture clearing', () => {
  it('explains why picture drawing is unavailable in demo mode and hides controls on non-guided sections', () => {
    const demo = makeWorkbook('mock');
    const { rerender } = render(
      <WorkbookPictureControls workbook={demo} activity={demo.activities[0]!} onChange={vi.fn()} />,
    );
    expect(screen.getByText(/Demo mode keeps the first guided story without a picture/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Draw picture with Muse/i })).toBeNull();

    rerender(<WorkbookPictureControls workbook={demo} activity={demo.activities[1]!} onChange={vi.fn()} />);
    expect(screen.queryByLabelText(/Guided-story picture/i)).toBeNull();
  });

  it('draws, displays and removes a checked Muse picture in AI mode', async () => {
    const workbook = makeWorkbook('meta');
    const onChange = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      accepted: true,
      message: 'Drawn by Muse Image - checked by SAM 3.1.',
      picture: acceptedPicture,
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const { rerender } = render(
      <WorkbookPictureControls workbook={workbook} activity={workbook.activities[0]!} onChange={onChange} />,
    );
    expect(screen.getByText(/Editing the first guided story clears the picture/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Draw picture with Muse' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(acceptedPicture));

    const picturedActivity: Activity = { ...workbook.activities[0]!, picture: acceptedPicture };
    rerender(<WorkbookPictureControls workbook={workbook} activity={picturedActivity} onChange={onChange} />);
    expect(screen.getByText('Drawn by Muse Image · checked by SAM 3.1')).toBeTruthy();
    expect(screen.getAllByText(/Drawn by Muse Image/)).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Notifications' }).textContent).toBe('Picture ready.');
    expect(screen.getByRole('img', { name: /Line drawing of a market stall in Lira/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Draw another' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('clears the picture when the first guided story is edited, and keeps it when a later question is edited', () => {
    const workbook = makeWorkbook('meta');
    const pictured: Activity = { ...workbook.activities[0]!, picture: acceptedPicture };
    const onSave = vi.fn();

    render(
      <ActivityCard
        workbook={{ ...workbook, activities: [pictured] }}
        activity={pictured}
        original={pictured}
        provider="meta"
        edited={false}
        showAnswers={false}
        issues={[]}
        busy={false}
        regenerating={{ active: false, error: null }}
        canUndo={false}
        onSave={onSave}
        onRevert={vi.fn()}
        onRegenerate={vi.fn()}
        onUndo={vi.fn()}
        onDismissError={vi.fn()}
      />,
    );

    // Edit question 2 — keeps the picture for question 1
    fireEvent.click(screen.getByRole('button', { name: 'Edit question 2 in Section A: Guided practice' }));
    fireEvent.change(screen.getByLabelText(/Question 2 wording/i), {
      target: { value: 'In Arua, Okello counts 21 (base 5) books. Convert 21 (base 5) to base 10.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save question' }));
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ picture: acceptedPicture }));

    // Edit question 1 (the depicted story) — clears the picture
    fireEvent.click(screen.getByRole('button', { name: 'Edit question 1 in Section A: Guided practice' }));
    fireEvent.change(screen.getByLabelText(/Question 1 wording/i), {
      target: { value: 'In Gulu, Sarah counts 14 (base 5) mangoes. Convert 14 (base 5) to base 10.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save question' }));
    expect(onSave.mock.lastCall?.[0]?.picture).toBeUndefined();
  });
});

