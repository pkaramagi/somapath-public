import type { SpeakingItem, SpeakingCard } from '@somapath/shared';
import { EnglishAudioControls } from '../english-audio/index.ts';
export function SpeakingCards({ item, showAnswers }: { item: SpeakingItem; showAnswers: boolean }) {
  return <section aria-label="Speaking cards">
    <p className="message message-info">The teacher assesses speaking by listening. The rubric is a proposal.</p>
    <div className="grid gap-3 md:grid-cols-2">{item.cards.map((card, i) => <article key={i} className="min-w-0 border border-dashed border-ink bg-paper p-4" aria-label={card.role}>
      <h3 className="text-base">{card.role}</h3><p>{card.situation}</p><ol className="pl-5">{card.prompts.map((prompt, j) => <li key={j}>{prompt}</li>)}</ol>
      <p className="mb-0"><strong>Useful phrases:</strong> {card.phrases.join(' / ')}</p>
      <EnglishAudioControls texts={card.phrases} label={`useful phrase, card ${i + 1}: ${card.role}`} />
    </article>)}</div>
    {showAnswers && <section className="mt-4" aria-label="Teacher speaking guidance"><h3>Listen for</h3><ul>{item.listenFor.map((line, i) => <li key={i}>{line}</li>)}</ul>
      <table className="scoring"><caption>Proposed rubric (10 scores), not an official marking scheme</caption><thead><tr><th scope="col">Criterion</th><th scope="col">Score</th><th scope="col">Listen for</th></tr></thead>
        <tbody>{item.rubric.map((c) => <tr key={c.category}><th scope="row">{c.category}</th><td>{c.marks}</td><td>{c.evidence}</td></tr>)}</tbody></table>
    </section>}
  </section>;
}
export function SpeakingEditor({ item, onChange }: { item: SpeakingItem; onChange: (item: SpeakingItem) => void }) {
  const update = (index: number, card: SpeakingCard) => onChange({ ...item, cards: item.cards.map((current, i) => i === index ? card : current) });
  return <fieldset className="grid gap-3"><legend>Speaking cards</legend>
    {item.cards.map((card, index) => <fieldset key={index} className="grid gap-2 border border-line-soft p-3"><legend>Card {index + 1}</legend>
      <label className="field-label">Role<input value={card.role} maxLength={50} onChange={(e) => update(index, { ...card, role: e.target.value })} /></label>
      <label className="field-label">Situation<textarea value={card.situation} maxLength={140} onChange={(e) => update(index, { ...card, situation: e.target.value })} /></label>
      {card.prompts.map((prompt, i) => <label className="field-label" key={i}>Prompt {i + 1}<textarea value={prompt} maxLength={80} onChange={(e) => update(index, { ...card, prompts: card.prompts.map((value, j) => i === j ? e.target.value : value) })} /></label>)}
      <label className="field-label">Useful phrases (one per line)<textarea value={card.phrases.join('\n')} onChange={(e) => update(index, { ...card, phrases: e.target.value.split('\n') })} /></label>
    </fieldset>)}
    {item.listenFor.map((line, i) => <label className="field-label" key={i}>Listen for {i + 1}<textarea maxLength={120} value={line} onChange={(e) => onChange({ ...item, listenFor: item.listenFor.map((value, j) => i === j ? e.target.value : value) })} /></label>)}
    {item.rubric.map((c, i) => <label className="field-label" key={c.category}>{c.category} ({c.marks} scores)<textarea maxLength={160} value={c.evidence} onChange={(e) => onChange({ ...item, rubric: item.rubric.map((value, j) => i === j ? { ...value, evidence: e.target.value } : value) as SpeakingItem['rubric'] })} /></label>)}
  </fieldset>;
}
