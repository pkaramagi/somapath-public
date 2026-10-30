import { useId } from 'react';
import { ZAMBIA_ECE_PRACTICE_PARTS, type ZambiaEcePack, type ZambiaEcePreviewPart } from '@somapath/shared';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';

export function SheetPreviews({ pack, selectedId, onSelect, colour, onColour }: {
  pack: ZambiaEcePack; selectedId: string | null; onSelect: (id: string | null) => void; colour: boolean; onColour: (colour: boolean) => void;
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
    <div role="tablist" aria-label="Picture and practice previews" className="flex min-w-0 gap-1 overflow-x-auto border-b border-line-soft pb-2">
      {tabs.map((tab, index) => <button type="button" key={tab.id ?? 'main'} id={`${id}-tab-${index}`} role="tab" aria-selected={selected === index} aria-controls={`${id}-panel`} tabIndex={selected === index ? 0 : -1}
        className={`button shrink-0 ${selected === index ? 'primary' : 'secondary'}`} onClick={() => onSelect(tab.id)} onKeyDown={(event) => {
          const next = event.key === 'ArrowRight' ? (selected + 1) % tabs.length : event.key === 'ArrowLeft' ? (selected - 1 + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
          if (next !== null) { event.preventDefault(); select(next); }
        }}>{tab.label}</button>)}
    </div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${selected}`} tabIndex={0}>
      <ZambiaEcePdfPreview key={current.id ?? 'main'} pack={pack} part={current.part} colour={colour} onColour={onColour} showColourChoice={false} />
    </div>
  </section>;
}
