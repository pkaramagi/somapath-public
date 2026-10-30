import { SpeakingTeacherGuide } from './speaking-cards.tsx';
import * as React from 'react';
import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  isOpenMuseModel, activityMarks, activityTables, displayQuestionAnswer, questionTable, explainAnswer, questionCriteria, questionLabel, questionMarks, questionMathText, scoreText, scoringNotes, sectionHeading, showsPrintedTask,
  type Activity, type DataTable, type ExportKind, type Question, type Workbook, type ScoringCriterion,
} from '@somapath/shared';
import { printable, QuestionDiagram } from './diagrams.tsx';

export const styles = StyleSheet.create({
  section: { fontSize: 15, lineHeight: 1.3, fontFamily: 'Helvetica-Bold', marginTop: 18, marginBottom: 2 },
  title: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  instructions: { fontSize: 10, fontFamily: 'Helvetica-Oblique', marginBottom: 8 },
  situation: { borderWidth: 1, padding: 10, marginVertical: 8 },
  label: { fontFamily: 'Helvetica-Bold' },
  question: { marginTop: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  marks: { fontSize: 10, marginLeft: 12 },
  line: { borderBottomWidth: 0.75, height: 22 },
  answer: { marginTop: 6, fontFamily: 'Helvetica-Bold' },
  answerBlock: { marginLeft: 22, marginTop: 6, padding: 8, backgroundColor: '#F4F6F4', borderRadius: 3 },
  answerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  working: { borderLeftWidth: 1.5, borderLeftColor: '#7A8A7A', paddingLeft: 8, marginBottom: 2 },
  note: { fontSize: 9, fontFamily: 'Helvetica-Oblique', marginTop: 4 },
  pictureBlock: { alignItems: 'center', marginVertical: 6 },
  picture: { width: 220, height: 146, objectFit: 'contain' },
  pictureCredit: { fontSize: 8, fontFamily: 'Helvetica-Oblique', marginTop: 2 },
  table: { borderWidth: 0.75, marginTop: 6 },
  tableRow: { flexDirection: 'row', borderTopWidth: 0.75 },
  cellMarks: { width: 52, padding: 4, fontSize: 9, borderRightWidth: 0.75 },
  cell: { flex: 1, padding: 4, fontSize: 9 },
});

/** Every block typeset as maths. The renderer prepares exactly these texts before drawing. */
export function activityMathTexts(activity: Activity, kind: ExportKind, scoring?: (question: Question) => ScoringCriterion[]): string[] {
  return activity.questions.flatMap((question) => [
    ...(question.kind !== 'open' && activity.section === 'guided' ? [printedTask(question)] : []),
    // Every prompt goes through the maths renderer, so "x^2 + 8x + 16" in a guided story prints as maths too.
    question.prompt,
    ...(kind === 'answer-key' ? [...(question.kind === 'open' ? [] : [displayQuestionAnswer(question)]), explainAnswer(question), ...(scoring?.(question) ?? questionCriteria(question, activity.section)).map((criterion) => criterion.evidence), ...scoringNotes(question, activity.section)] : []),
  ]).concat(activity.situation ? [activity.situation] : [], [activity.instructions]);
}

function printedTask(question: Question): string {
  return question.kind === 'base-abacus' ? `Write the number shown in base ${question.base}: ______` : questionMathText(question);
}

/** Tax bands or frequency data, printed from the checked task data. */
function DataTableBlock({ table }: { table: DataTable }) {
  const width = table.header.length || Math.max(...table.rows.map((row) => row.length));
  return <View style={{ marginVertical: 6 }} wrap={false}>
    <Text style={styles.label}>{table.caption}</Text>
    <View style={[styles.table, { width: width <= 2 ? '60%' : '100%' }]}>
      {table.header.length > 0 && <View style={[styles.row, { backgroundColor: '#EEEEEE' }]}>{table.header.map((cell) => <Text key={cell} style={[styles.cell, styles.label]}>{printable(cell)}</Text>)}</View>}
      {table.rows.map((row, index) => <View key={index} style={styles.tableRow}>{row.map((cell, column) => <Text key={column} style={styles.cell}>{printable(cell)}</Text>)}</View>)}
    </View>
  </View>;
}

function WritingLines({ count }: { count: number }) {
  return <View>{Array.from({ length: count }, (_, index) => <View key={index} style={styles.line} />)}</View>;
}

function ScoringTable({ question, activity, MathContent, criteria }: { question: Question; activity: Activity; MathContent: MathRenderer; criteria: ScoringCriterion[] }) {
  if (!criteria.length) return null;
  return <View style={styles.table}>
    <View style={[styles.row, { backgroundColor: '#EEEEEE' }]} wrap={false}><Text style={styles.cellMarks}>Score</Text><Text style={styles.cell}>Award for (proposed)</Text></View>
    {criteria.map((criterion, index) => <View key={index} style={styles.tableRow} wrap={false}>
      <Text style={styles.cellMarks}>{criterion.marks}</Text><View style={styles.cell}><MathContent text={criterion.evidence} size={9} /></View>
    </View>)}
    {scoringNotes(question, activity.section).map((note) => <View key={note} style={styles.tableRow} wrap={false}><Text style={styles.cellMarks}>Note</Text><View style={styles.cell}><MathContent text={note} size={10} /></View></View>)}
  </View>;
}

/** The regional-guide summary under an extended item: the score for each part and the item total. */
function ItemTotal({ activity, scoring }: { activity: Activity; scoring?: ((question: Question) => ScoringCriterion[]) | undefined }) {
  const scoresFor = (question: Question) => scoring ? scoring(question).reduce((sum, criterion) => sum + criterion.marks, 0) : questionMarks(question, activity.section);
  const total = activity.questions.reduce((sum, question) => sum + scoresFor(question), 0);
  if (!total) return null;
  return <View style={[styles.table, { marginTop: 12, width: 220 }]} wrap={false}>
    <View style={[styles.row, { backgroundColor: '#EEEEEE' }]}><Text style={styles.cellMarks}>Part</Text><Text style={styles.cell}>Score (proposed)</Text></View>
    {activity.questions.map((question, index) => <View key={question.id} style={styles.tableRow}><Text style={styles.cellMarks}>{questionLabel('extended', index)}</Text><Text style={styles.cell}>{scoresFor(question)}</Text></View>)}
    <View style={styles.tableRow}><Text style={[styles.cellMarks, styles.label]}>Total</Text><Text style={[styles.cell, styles.label]}>{total}</Text></View>
  </View>;
}

function QuestionBlock({ question, index, activity, kind, MathContent, scoring }: { question: Question; index: number; activity: Activity; kind: ExportKind; MathContent: MathRenderer; scoring?: ((question: Question) => ScoringCriterion[]) | undefined }) {
  const criteria = scoring?.(question) ?? questionCriteria(question, activity.section);
  const marks = criteria.reduce((sum, criterion) => sum + criterion.marks, 0);
  // A writing task gets about one line per ten words it asks for, up to two pages of lines.
  const words = Number(/Write \d+–(\d+) words/.exec(question.prompt)?.[1] ?? 0);
  const lines = words ? Math.min(45, Math.ceil(words / 10)) : activity.section === 'extended' ? 6 : activity.section === 'short' ? 3 : 2;
  // Long working and writing areas can span pages; keep prompts/diagrams and individual score rows together.
  return <View style={styles.question} wrap={kind === 'answer-key' || lines > 20}>
    <View wrap={false}>
      <View style={styles.row}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Text style={{ width: 22 }}>{questionLabel(activity.section, index)}</Text>
          <View style={{ flex: 1 }}><MathContent text={question.prompt} /></View>
        </View>
        {marks > 0 && <Text style={styles.marks}>({scoreText(marks)})</Text>}
      </View>
      {activity.section !== 'extended' && questionTable(question) && <View style={{ marginLeft: 22 }}><DataTableBlock table={questionTable(question)!} /></View>}
      {question.kind !== 'open' && showsPrintedTask(activity.section) && activity.section === 'guided' && <View style={{ marginVertical: 6, marginLeft: 22 }}><MathContent size={13} text={printedTask(question)} /></View>}
      <View style={{ marginLeft: 22 }}><QuestionDiagram question={question} withAnswer={kind === 'answer-key'} /></View>
    </View>
    {kind === 'answer-key' ? <View style={styles.answerBlock} minPresenceAhead={80}>
      {question.kind === 'open' && question.script && <View style={{ marginBottom: 6 }}><Text style={styles.label}>Read aloud twice:</Text><Text>{printable(question.script)}</Text></View>}
      {question.kind === 'open'
        ? <Text style={styles.answer} minPresenceAhead={40}>Assessment guidance</Text>
        : <View style={styles.answerRow} minPresenceAhead={40}><Text style={[styles.answer, { marginTop: 0, marginRight: 6 }]}>Answer:</Text><MathContent size={12} text={displayQuestionAnswer(question)} /></View>}
      <View style={styles.working}><MathContent text={explainAnswer(question)} /></View>
      {activity.section === 'short' && question.kind === 'math-task' && question.mistakes?.map((mistake) =>
        <Text key={mistake.code} style={styles.note}>Common mistake: {mistake.wrongAnswer}. {mistake.note} ({mistake.origin === 'muse' ? 'Muse explanation' : 'Prepared explanation'})</Text>)}
      <ScoringTable question={question} activity={activity} MathContent={MathContent} criteria={criteria} />
    </View> : question.kind === 'open' && question.visual ? null : <View style={{ marginLeft: 22, marginTop: 4 }}><WritingLines count={lines} /></View>}
  </View>;
}

function IntegrationContent({ activity, kind, MathContent, head }: { activity: Activity; kind: ExportKind; MathContent: MathRenderer; head: React.ReactElement }) {
  const task = activity.questions[0];
  if (!activity.integration || !task) return null;
  return <View>
    {/* The heading never ends a page without its scenario. */}
    <View wrap={false}>{head}<View style={styles.situation}>
      <Text><Text style={styles.label}>Scenario: </Text>{printable(activity.situation ?? '')}</Text>
      <Text style={{ marginTop: 6 }}><Text style={styles.label}>Support: </Text>{printable(activity.integration.support)}</Text>
      <Text style={{ marginTop: 6 }}><Text style={styles.label}>Resources: </Text>{printable(activity.integration.resources)}</Text>
      <Text style={{ marginTop: 6 }}><Text style={styles.label}>Task: </Text>{printable(task.prompt)}</Text>
    </View></View>
    {kind === 'student' ? <><WritingLines count={14} /><Text style={styles.note}>Your teacher will assess this task using four criteria: interpretation, use of resources, flow of ideas and excellence (10 scores).</Text></> : <>
      <Text style={styles.answer}>Expected solution outline</Text>
      <MathContent text={explainAnswer(task)} />
      <Text style={styles.answer}>Proposed rubric (10 scores)</Text>
      <View style={styles.table} wrap={false}>
        {activity.integration.rubric.map((criterion) => <View key={criterion.code} style={styles.tableRow}>
          <Text style={styles.cellMarks}>{criterion.code} /{criterion.marks}</Text>
          <View style={styles.cell}><Text style={styles.label}>{criterion.title}</Text>{criterion.indicators.map((indicator, index) => <Text key={index}>• {printable(indicator)}</Text>)}</View>
        </View>)}
      </View>
      <Text style={styles.note}>Criteria shape and scores follow the NCDC S1 prototype teacher guide. The indicators are a proposal, not an official scoring guide.</Text>
    </>}
  </View>;
}

export type MathRenderer = (props: { text: string; size?: number }) => React.ReactElement;

export function ActivitySection({ workbook, activity, kind, MathContent, scoring, heading }: { workbook: Workbook; activity: Activity; kind: ExportKind; MathContent: MathRenderer; scoring?: (question: Question) => ScoringCriterion[]; heading?: string }) {
  if (activity.speaking) return kind === 'answer-key' ? <SpeakingTeacherGuide activity={activity} /> : null;
  const total = scoring ? activity.questions.reduce((sum, question) => sum + scoring(question).reduce((part, criterion) => part + criterion.marks, 0), 0) : activityMarks(activity);
  const head = <View wrap={false} minPresenceAhead={100}>
    <View style={styles.row}>
      <Text style={styles.section}>{heading ?? sectionHeading(workbook.activities, activity.id)}</Text>
      {total > 0 && activity.section !== 'guided' && <Text style={[styles.marks, { marginTop: 22 }]}>{scoreText(total)}</Text>}
    </View>
    {(activity.section === 'extended' || activity.section === 'integration') && <Text style={styles.title}>{printable(activity.title)}</Text>}
    {workbook.provider === 'meta' && activity.model && <Text style={styles.note}>{activity.model === 'prepared' ? 'Prepared questions' : isOpenMuseModel(activity.model) ? 'open Muse model on Baseten' : 'Muse on Meta'}</Text>}
    {activity.notesModel && <Text style={styles.note}>Mistake notes: {isOpenMuseModel(activity.notesModel) ? 'open Muse model on Baseten' : 'Muse on Meta'}</Text>}
    <View style={styles.instructions}><MathContent text={activity.instructions} /></View>
  </View>;
  if (activity.section === 'integration') return <IntegrationContent activity={activity} kind={kind} MathContent={MathContent} head={head} />;
  const keepsFirst = !activity.passage && !activity.script;
  // A checked story picture prints under the Section A heading in the learners' copy only.
  const picture = kind === 'student' && activity.section === 'guided' && activity.picture?.origin === 'muse' ? <View style={styles.pictureBlock} wrap={false}>
    <Image src={`data:image/png;base64,${activity.picture.data}`} style={styles.picture} />
    <Text style={styles.pictureCredit}>Picture drawn by Muse Image (Meta) and checked by SAM 3.1</Text>
  </View> : null;
  return <View>
    {keepsFirst ? <View wrap={kind === 'answer-key'}>
      {head}
      {picture}
      {activity.situation && <View style={styles.situation}><MathContent text={activity.situation} />{activityTables(activity).map((table, index) => <DataTableBlock key={index} table={table} />)}</View>}
      {activity.section === 'extended' && <Text style={[styles.label, { marginTop: 4 }]}>Task</Text>}
      {activity.questions[0] && <QuestionBlock question={activity.questions[0]} index={0} activity={activity} kind={kind} MathContent={MathContent} scoring={scoring} />}
    </View> : <View wrap={false} minPresenceAhead={180}>{head}</View>}
    {!keepsFirst && picture}
    {!keepsFirst && activity.situation && <View style={styles.situation} wrap={false}><MathContent text={activity.situation} />{activityTables(activity).map((table, index) => <DataTableBlock key={index} table={table} />)}</View>}
    {/* A listening script is for the teacher to read aloud: it is printed only in the answer key. */}
    {activity.script && kind === 'answer-key' && <View style={[styles.situation, { borderStyle: 'dashed' }]}>
      <Text style={styles.label}>Read aloud twice: {printable(activity.script.title)}</Text>
      <Text style={styles.note}>Not printed in the student workbook. Read at a steady pace; pause after the first reading.</Text>
      {activity.script.text.split(/\n+/).map((paragraph, index) => <Text key={index} style={{ marginTop: 4, lineHeight: 1.45 }}>{printable(paragraph)}</Text>)}
    </View>}
    {activity.passage && <View style={{ marginVertical: 6 }}>
      <Text style={[styles.label, { textAlign: 'center', marginBottom: 4 }]}>{printable(activity.passage.title)}</Text>
      {activity.passage.text.split(/\n+/).map((paragraph, index) => <Text key={index} style={{ marginBottom: 6, lineHeight: 1.45 }}>{printable(paragraph)}</Text>)}
    </View>}
    {!keepsFirst && activity.section === 'extended' && <Text style={[styles.label, { marginTop: 4 }]} minPresenceAhead={160}>Task</Text>}
    {activity.questions.map((question, index) => (index === 0 && keepsFirst) ? null : <QuestionBlock key={question.id} question={question} index={index} activity={activity} kind={kind} MathContent={MathContent} scoring={scoring} />)}
    {kind === 'answer-key' && activity.section === 'extended' && <ItemTotal activity={activity} scoring={scoring} />}
  </View>;
}
