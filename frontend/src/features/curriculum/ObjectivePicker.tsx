import { isSupportedPracticeObjective, practiceDefinition, type CurriculumTopic, type Objective, type Theme } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';

export function ObjectivePicker({ objectives, topicRecords, themes, selectedId, onChange, disabled }: {
  objectives: Objective[]; topicRecords: CurriculumTopic[]; themes: Theme[]; selectedId: string;
  onChange: (id: string) => void; disabled: boolean;
}) {
  const available = objectives.filter((objective) => objective.verification.status === 'verified' && isSupportedPracticeObjective(objective.id));
  const selected = available.find((objective) => objective.id === selectedId);
  const availableTopics = topicRecords.filter((topic) => topic.verification.status === 'verified' && available.some((objective) => objective.topicId === topic.id)).sort((a, b) => a.order - b.order);
  const topicRecord = availableTopics.find((topic) => topic.id === selected?.topicId);
  const terms = [...new Set(availableTopics.flatMap((topic) => topic.term === null ? [] : [topic.term]))].sort((a, b) => a - b);
  const termTopics = topicRecord ? availableTopics.filter((topic) => topic.term === topicRecord.term) : availableTopics;
  const availableThemes = themes.filter((theme) => termTopics.some((topic) => topic.themeId === theme.id));
  const visibleTopics = topicRecord ? termTopics.filter((topic) => topic.themeId === topicRecord.themeId) : availableTopics;
  const topicOutcomes = available.filter((objective) => topicRecord ? objective.topicId === topicRecord.id : objective.topic === selected?.topic);
  const chooseTopic = (topic: CurriculumTopic | undefined) => {
    const first = available.find((objective) => objective.topicId === topic?.id);
    if (first) onChange(first.id);
  };
  return <>
    {topicRecord && terms.length > 0 && <><label className="field-label" htmlFor="term">Term</label>
      <select id="term" value={topicRecord.term ?? ''} disabled={disabled} onChange={(event) => chooseTopic(availableTopics.find((topic) => topic.term === Number(event.target.value)))}>
        {terms.map((term) => <option value={term} key={term}>Term {term}</option>)}
      </select></>}
    {topicRecord?.themeId && <><label className="field-label" htmlFor="theme">Theme</label>
      <select id="theme" value={topicRecord.themeId} disabled={disabled} onChange={(event) => chooseTopic(termTopics.find((topic) => topic.themeId === event.target.value))}>
        {availableThemes.map((theme) => <option value={theme.id} key={theme.id}>{theme.title}</option>)}
      </select></>}
    <label className="field-label" htmlFor="topic">Topic</label>
    <select id="topic" value={topicRecord?.id ?? selected?.topic ?? ''} disabled={disabled} onChange={(event) => {
      if (topicRecord) chooseTopic(visibleTopics.find((topic) => topic.id === event.target.value));
      else { const first = available.find((objective) => objective.topic === event.target.value); if (first) onChange(first.id); }
    }}>
      {topicRecord ? visibleTopics.map((topic) => <option value={topic.id} key={topic.id}>{topic.title}</option>) : [...new Set(available.map((objective) => objective.topic))].map((title) => <option value={title} key={title}>{title}</option>)}
    </select>
    <p className="field-help">{availableTopics.length || new Set(available.map((objective) => objective.topic)).size} S1 topics. Choose a term, theme, topic and outcome to practise.</p>
    {topicRecord?.competency && <ProvenanceBlock kind="official" label="Topic competency - syllabus wording" source={<span>{topicRecord.competency.source.pageOrSection}</span>}><p>{topicRecord.competency.text}</p></ProvenanceBlock>}
    {topicRecord && !topicRecord.competency && <p className="field-help">A topic competency is not recorded in this catalogue.</p>}
    {!topicRecord && selected && <p className="field-help">Theme and topic competency are not available in this catalogue response.</p>}
    {topicRecord && topicRecord.discrepancies.length > 0 && <details className="source-differences"><summary>Source labels differ</summary>
      <p>Navigation follows the programme planner. The detailed syllabus also records these values:</p>
      <ul>{topicRecord.discrepancies.map((difference) => <li key={difference.field}>
        <strong>{difference.field}:</strong> planner: {difference.plannerValue} ({difference.plannerSource.pageOrSection}); detailed: {difference.detailedValue} ({difference.detailedSource.pageOrSection}).
      </li>)}</ul>
    </details>}
    <label className="field-label" htmlFor="objective">Learning outcome</label>
    <select id="objective" value={selectedId} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
      {topicOutcomes.map((objective) => <option key={objective.id} value={objective.id}>{practiceDefinition(objective.id)?.label ?? objective.topic}</option>)}
    </select>
    <p className="field-help">{topicOutcomes.length} of {topicRecord?.totalOutcomes ?? topicOutcomes.length} syllabus outcomes have practice available. More activities are needed for full topic coverage.</p>
    {selected && <ProvenanceBlock kind="official" label="Learning outcome - syllabus wording" source={<>
      <span>NCDC Mathematics Syllabus - copyright 2019</span><span>{selected.source.pageOrSection}</span>
      <span>Wording checked {selected.verification.status === 'verified' ? selected.verification.verifiedOn : 'pending'}</span>
    </>}><p>{selected.objectiveText}</p></ProvenanceBlock>}
  </>;
}
