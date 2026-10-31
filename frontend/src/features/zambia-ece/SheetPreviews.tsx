import { useId, type ReactNode } from 'react';
import { ZAMBIA_ECE_PRACTICE_PARTS, type ZambiaEcePack, type ZambiaEcePreviewPart } from '@somapath/shared';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';

const BLOCK = 'rounded-control bg-muse-border animate-pulse motion-reduce:animate-none';

/** The shape of a picture sheet while Muse draws: two bands of picture blocks, so the teacher sees where pictures will go. */
function SheetSkeleton() {
  // A fixed width, hidden overflow and short blocks keep the A4 shape inside the column; tall content would widen it.
  return <div className="grid w-full min-w-0 max-w-[520px] gap-3 rounded-control border border-muse-border bg-muse-tint/40 p-3">
    <p role="status" className="m-0 flex min-w-0 items-start gap-2 text-sm font-bold text-muse"><span className="spinner shrink-0 border-muse-border border-t-muse" aria-hidden="true" /><span className="min-w-0">Muse is drawing the pictures. The page appears here when they have been checked.</span></p>
    <div className="grid aspect-[210/297] w-full min-w-0 content-start gap-3 overflow-hidden border border-line-soft bg-surface p-[6%]" aria-hidden="true">
      {[2, 2].map((rows, band) => <div key={band} className="grid min-w-0 gap-2 rounded-control border border-line-soft p-2">
        <div className={`${BLOCK} h-3 w-1/3`} />
        {Array.from({ length: rows }, (_, row) => <div key={row} className="grid grid-cols-3 gap-3">{[0, 1, 2].map((cell) => <div key={cell} className={`${BLOCK} h-14 min-w-0`} />)}</div>)}
      </div>)}
    </div>
  </div>;
}

export function SheetPreviews({ pack, selectedId, onSelect, colour, onColour, notice, drawing = false }: {
  pack: ZambiaEcePack; selectedId: string | null; onSelect: (id: string | null) => void; colour: boolean; onColour: (colour: boolean) => void; notice?: ReactNode; drawing?: boolean;
}) {
  const id = useId();
  const tabs: Array<{ id: string | null; label: string; part: ZambiaEcePreviewPart }> = [
    { id: null, label: 'Picture sheet', part: 'learner-sheet' },
    ...(pack.learnerSheet.practicePages ?? []).flatMap((page, index) => {
      const part = ZAMBIA_ECE_PRACTICE_PARTS[index];
      return part ? [{ id: page.id, label: `Practice ${index + 1}`, part }] : [];
    }),
  ];
  const selected = Math.max(0, tabs.findIndex((tab) => tab.id === selectedId));
  const current = tabs[selected] ?? tabs[0];
  if (!current) return null;
  function select(index: number) { const tab = tabs[index]; if (tab) { onSelect(tab.id); document.getElementById(`${id}-tab-${index}`)?.focus(); } }
  return <section aria-label="Print previews" className="grid min-w-0 gap-3">
    <h3 className="m-0 text-base">Print preview</h3>
    {notice}
    {/* Tabs only when there is a choice; a lone "Picture sheet" tab looks like a button that does nothing. */}
    {tabs.length > 1 && <div role="tablist" aria-label="Picture and practice previews" className="flex min-w-0 gap-1 overflow-x-auto border-b border-line-soft pb-2">
      {tabs.map((tab, index) => <button type="button" key={tab.id ?? 'main'} id={`${id}-tab-${index}`} role="tab" aria-selected={selected === index} aria-controls={`${id}-panel`} tabIndex={selected === index ? 0 : -1}
        className={`button shrink-0 ${selected === index ? 'primary' : 'secondary'}`} onClick={() => onSelect(tab.id)} onKeyDown={(event) => {
          const next = event.key === 'ArrowRight' ? (selected + 1) % tabs.length : event.key === 'ArrowLeft' ? (selected - 1 + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
          if (next !== null) { event.preventDefault(); select(next); }
        }}>{tab.label}</button>)}
    </div>}
    <div id={`${id}-panel`} {...(tabs.length > 1 ? { role: 'tabpanel', 'aria-labelledby': `${id}-tab-${selected}`, tabIndex: 0 } : {})}>
      {/* While Muse draws, a skeleton replaces the preview: the icons on screen are about to change. */}
      {drawing ? <SheetSkeleton /> : <ZambiaEcePdfPreview key={current.id ?? 'main'} pack={pack} part={current.part} colour={colour} onColour={onColour} showColourChoice={false} />}
    </div>
  </section>;
}
