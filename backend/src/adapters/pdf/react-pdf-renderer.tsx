import { Document, Page, Text, View, Svg, G, Line, Circle, Rect, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import * as React from 'react';
import { COUNTRY_NAMES, calculateIntegerAnswer, formatSignedInteger, integerNumberLine, questionMathText, explainAnswer, displayQuestionAnswer, workbookOriginLabel, mathTaskDiagram, openTaskDiagram, type TeachingDiagram as Diagram, type Activity, type Question } from '@somapath/shared';
import type { PdfInput, PdfRenderer } from './pdf-renderer.ts';
import { PdfMathText, preparePdfMath, type PdfMath } from './math-svg.tsx';
import { businessCaseStory, businessCaseMarks, businessCaseScoringText } from '@somapath/shared';

const MathContext = React.createContext<PdfMath>(new Map());
function MathContent({ text, size = 11 }: { text: string; size?: number }) {
  return <PdfMathText text={text} size={size} math={React.useContext(MathContext)} />;
}

const styles = StyleSheet.create({
  page: { padding: 42, paddingBottom: 100, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.5, color: '#1B2433' },
  context: { fontSize: 9, marginBottom: 12 }, title: { fontSize: 24, lineHeight: 1.2, fontFamily: 'Helvetica-Bold', marginBottom: 14 },
  heading: { fontSize: 16, lineHeight: 1.3, fontFamily: 'Helvetica-Bold', marginTop: 16, marginBottom: 8 },
  source: { borderLeftWidth: 3, paddingLeft: 10, marginBottom: 16, fontSize: 9, lineHeight: 1.4 },
  question: { marginTop: 16, paddingBottom: 12 }, math: { fontSize: 14, lineHeight: 1.4, fontFamily: 'Helvetica-Bold', marginVertical: 8 },
  line: { borderBottomWidth: 1, height: 24, marginTop: 8 }, answer: { marginTop: 8, fontFamily: 'Helvetica-Bold' },
  footer: { position: 'absolute', bottom: 22, left: 42, right: 42, fontSize: 8, lineHeight: 1.4, borderTopWidth: 1, paddingTop: 8 },
  diagram: { marginVertical: 16 }, caption: { fontSize: 10, marginBottom: 12 },
});

function printable(text: string): string {
  return text.replace(/[\u2212\u2011\u2013\u2014]/g, '-').replace(/→/g, 'becomes');
}

function Footer({ objective, reviewed, workbook, curriculumContext }: PdfInput) {
  return <View fixed style={styles.footer}>
    <Text>{COUNTRY_NAMES[objective.countryCode]} · {objective.gradeOrAgeBand} · {objective.subject} · {workbookOriginLabel(workbook.provider)} · {reviewed ? 'Reviewed by you' : 'Draft - not reviewed'}</Text>
    {curriculumContext && <Text>Term {curriculumContext.topic.term ?? 'not recorded'} · Theme: {curriculumContext.theme?.title ?? 'not recorded'} · Topic: {curriculumContext.topic.title}</Text>}
    <Text>Generated draft. Not an official curriculum resource.</Text>
    <Text>{objective.id} · NCDC Mathematics Syllabus · copyright 2019</Text>
  </View>;
}

function Header({ workbook, objective, kind, curriculumContext, showCompetency = kind === 'answer-key' }: PdfInput & { showCompetency?: boolean }) {
  return <View>
    <Text style={styles.context}>SomaPath / {COUNTRY_NAMES[objective.countryCode]} / {objective.gradeOrAgeBand} / {objective.subject} / {curriculumContext?.topic.title ?? objective.topic} / {workbookOriginLabel(workbook.provider)}</Text>
    <Text style={styles.title}>{workbook.title}{kind === 'answer-key' ? ' - Answer key' : ''}</Text>
    <View style={styles.source}>
      {curriculumContext && <Text>Term {curriculumContext.topic.term ?? 'not recorded'} · Theme: {curriculumContext.theme?.title ?? 'not recorded'}</Text>}
      {showCompetency && curriculumContext?.topic.competency && <><Text>Topic competency (syllabus): {curriculumContext.topic.competency.text}</Text><Text>{curriculumContext.topic.competency.source.pageOrSection}</Text></>}
      <Text>Learning outcome: {objective.objectiveText}</Text><Text>NCDC Mathematics Syllabus · copyright 2019 · {objective.source.pageOrSection}</Text>
      {showCompetency && curriculumContext?.topic.discrepancies.map((difference) => <Text key={difference.field}>Source difference ({difference.field}): planner: {difference.plannerValue}; detailed: {difference.detailedValue}. Navigation follows the planner. {difference.plannerSource.pageOrSection}; {difference.detailedSource.pageOrSection}.</Text>)}
    </View>
  </View>;
}

function AbacusDiagram({ question }: { question: Extract<Question, { kind: 'base-abacus' }> }) {
  return <View><Svg width={question.columns.length * 32 + 20} height={74}>
    <Line x1={10} x2={question.columns.length * 32 + 10} y1={70} y2={70} stroke="black" strokeWidth={2} />
    {question.columns.map((count, column) => <G key={column}>
      <Line x1={column * 32 + 26} x2={column * 32 + 26} y1={3} y2={70} stroke="black" strokeWidth={1} />
      {Array.from({ length: count }, (_, bead) => <Circle key={bead} cx={column * 32 + 26} cy={66 - bead * 4} r={1.8} stroke="black" strokeWidth={1} />)}
    </G>)}
  </Svg><View style={{ flexDirection: 'row', marginLeft: 10 }}>
    {question.columns.map((_, index) => <Text key={index} style={{ width: 32, textAlign: 'center', fontSize: 8 }}>{question.base ** (question.columns.length - index - 1)}</Text>)}
  </View></View>;
}

function MangoDiagram() {
  return <View style={styles.diagram}>
    <Svg width={300} height={68}>
      {[0, 1].map((group) => <G key={group}>
        <Rect x={group * 100 + 2} y={2} width={84} height={60} rx={3} stroke="black" strokeWidth={1.5} />
        {Array.from({ length: 5 }, (_, index) => <Circle key={index} cx={group * 100 + 20 + index % 3 * 22} cy={index < 3 ? 22 : 44} r={7} stroke="black" strokeWidth={1} />)}
      </G>)}
      {[0, 1, 2].map((index) => <Circle key={index} cx={220 + index * 22} cy={32} r={7} stroke="black" strokeWidth={1} />)}
    </Svg>
    <Text style={styles.caption}>Two bundles of five, and three single mangoes.</Text>
    <Text style={styles.math}>2 × 5 + 3 × 1 = 13 mangoes</Text>
  </View>;
}

function TeachingDiagram({ question }: { question: Question }) {
  if (question.kind === 'math-task') { const diagram = mathTaskDiagram(question.task, true); return diagram ? <VectorDiagram diagram={diagram} /> : null; }
  if (question.kind === 'open') return question.visual ? <VectorDiagram diagram={openTaskDiagram(question.visual, true)} /> : null;
  if (question.kind !== 'signed-integer' && question.kind !== 'integer-expression') return <MangoDiagram />;
  const result = calculateIntegerAnswer(question);
  if (!result.ok) return null;
  const value = Number(result.answer);
  const scale = integerNumberLine(value);
  return <View style={styles.diagram}>
    <Svg width={350} height={46}>
      <Line x1={35} x2={315} y1={24} y2={24} stroke="black" strokeWidth={1.5} />
      {scale.ticks.map((tick, index) => <Line key={tick} x1={35 + index * 70} x2={35 + index * 70} y1={18} y2={30} stroke="black" strokeWidth={1.5} />)}
      <Circle cx={35 + scale.markerPercent * 2.8} cy={24} r={4} stroke="black" strokeWidth={1.5} fill="black" />
    </Svg>
    <View style={{ flexDirection: 'row', width: 350 }}>{scale.ticks.map((tick) => <Text key={tick} style={{ width: 70, textAlign: 'center', fontSize: 10 }}>{formatSignedInteger(tick)}</Text>)}</View>
    <Text style={styles.caption}>Negative numbers are left of zero. Positive numbers are right of zero.</Text>
    <Text>Worked example: the marked number is {formatSignedInteger(value)}.</Text>
    {question.kind === 'integer-expression' && question.answerUnit === 'thousands-of-shillings' && <Text style={styles.caption}>The numbers on this line are in thousands of shillings.</Text>}
  </View>;
}

function VectorDiagram({ diagram }: { diagram: Diagram }) {
  const scale = 300 / diagram.width;
  return <View style={{ width: 300, height: diagram.height * scale, marginVertical: 8 }}>
    <Svg width={300} height={diagram.height * scale} viewBox={`0 0 ${diagram.width} ${diagram.height}`}>
      {diagram.lines.map((line, index) => <Line key={index} x1={line.x1} x2={line.x2} y1={line.y1} y2={line.y2} stroke="black" strokeWidth={line.dashed ? 0.5 : 2} {...(line.dashed ? { strokeDasharray: '2 3' } : {})} />)}
      {diagram.circles.map((circle, index) => <Circle key={index} cx={circle.x} cy={circle.y} r={circle.radius} fill="black" />)}
    </Svg>
    {diagram.labels.map((label, index) => <Text key={index} style={{ position: 'absolute', left: label.x * scale, top: (label.y - 8) * scale + 8, fontSize: 9 * scale }}>{printable(label.text)}</Text>)}
  </View>;
}

function QuestionBlock({ question, index, kind }: { question: Question; index: number; kind: PdfInput['kind'] }) {
  const caseTask = question.kind === 'math-task' && question.task.skill === 'business-case' ? question.task : null;
  return <View style={styles.question} wrap={kind === 'answer-key'}>
    <View wrap={false}>
    <Text>{caseTask ? `(${String.fromCharCode(97 + index)})` : `${index + 1}.`} {printable(question.prompt)}{caseTask ? ` [${businessCaseMarks(caseTask)} proposed marks]` : ''}</Text>
    {question.kind === 'base-abacus' && <AbacusDiagram question={question} />}
    {question.kind !== 'open' && !caseTask && <View style={{ marginVertical: 8 }}><MathContent size={14} text={question.kind === 'base-abacus' ? `Write the number shown in base ${question.base}: ______` : questionMathText(question)} /></View>}
    {question.kind === 'math-task' && (() => { const diagram = mathTaskDiagram(question.task, kind === 'answer-key'); return diagram ? <VectorDiagram diagram={diagram} /> : null; })()}
    {question.kind === 'open' && question.visual && <VectorDiagram diagram={openTaskDiagram(question.visual, kind === 'answer-key')} />}
    </View>
    {kind === 'answer-key' ? <>
      <Text style={styles.answer} minPresenceAhead={40}>{question.kind === 'open' ? 'Assessment guidance' : 'Answer:'}</Text>
      {question.kind !== 'open' && <MathContent size={12} text={displayQuestionAnswer(question)} />}
      <MathContent text={explainAnswer(question)} />
      {caseTask && <MathContent text={businessCaseScoringText(caseTask)} />}
    </> : question.kind === 'open' ? null : <>{Array.from({ length: caseTask ? 6 : 2 }, (_, line) => <View key={line} style={styles.line} />)}{question.kind !== 'base-abacus' && question.kind !== 'math-task' && <View style={styles.line} />}</>}
  </View>;
}

function ActivityContent({ activity, index, kind }: { activity: Activity; index: number; kind: PdfInput['kind'] }) {
  const first = activity.questions[0];
  return <View>
    <View wrap={kind === 'answer-key'}>
      <Text style={styles.heading} minPresenceAhead={70}>{index + 1}. {activity.title}</Text>
      <Text>{activity.instructions}</Text>
      <Text style={styles.caption}>{activity.format === 'assessment' ? 'Assessment-style task - original draft, not an official paper' : 'Classroom practice'}</Text>
      {activity.caseStudy && <Text>{businessCaseStory(activity.caseStudy)}</Text>}
      {first && <QuestionBlock question={first} index={0} kind={kind} />}
    </View>
    {activity.questions.slice(1).map((question, questionIndex) => <QuestionBlock key={question.id} question={question} index={questionIndex + 1} kind={kind} />)}
  </View>;
}

function buildWorkbookDocument(input: PdfInput, math: PdfMath): React.ReactElement<React.ComponentProps<typeof Document>> {
  const { workbook, kind } = input;
  const topicGuide = workbook.guide?.example.kind === 'math-task' || workbook.guide?.example.kind === 'open';
  return <Document title={`${workbook.title} - ${kind}`} author="SomaPath"><MathContext.Provider value={math}>
    {kind === 'student' && workbook.guide && <Page size="A4" style={styles.page}>
      <Header {...input} showCompetency />{workbook.provider === 'meta' && <Text style={styles.caption}>Prepared learning guide and checked maths. AI supplies the scenario wording.</Text>}<Text style={styles.heading}>{workbook.guide.title}</Text>
      <Text>{workbook.guide.context}</Text>{!topicGuide && <TeachingDiagram question={workbook.guide.example} />}
      <MathContent text={workbook.guide.explanation} /><View><View wrap={false}><Text style={styles.heading}>Worked example</Text>
      <Text>{workbook.guide.example.prompt}</Text>
      {(workbook.guide.example.kind === 'signed-integer' || workbook.guide.example.kind === 'integer-expression' || workbook.guide.example.kind === 'math-task' || workbook.guide.example.kind === 'base-conversion' || workbook.guide.example.kind === 'base-arithmetic' || workbook.guide.example.kind === 'base-place-value') && <MathContent size={14} text={questionMathText(workbook.guide.example)} />}
      {topicGuide && <TeachingDiagram question={workbook.guide.example} />}
      {workbook.guide.example.kind === 'base-abacus' && <AbacusDiagram question={workbook.guide.example} />}
      </View><MathContent text={explainAnswer(workbook.guide.example)} /></View><Footer {...input} />
    </Page>}
    {kind === 'student' ? workbook.activities.map((activity, index) => <Page key={activity.id} size="A4" style={styles.page}>
      <Header {...input} /><ActivityContent activity={activity} index={index} kind={kind} /><Footer {...input} />
    </Page>) : workbook.activities.map((activity, index) => <Page key={activity.id} size="A4" style={styles.page}>
      <Header {...input} /><ActivityContent activity={activity} index={index} kind={kind} />
      <Footer {...input} />
    </Page>)}
  </MathContext.Provider></Document>;
}

export function createPdfRenderer(): PdfRenderer {
  return { render: async (input) => {
    const questions = input.workbook.activities.flatMap((activity) => activity.questions);
    const visible = input.kind === 'answer-key' ? questions : [];
    const guide = input.kind === 'student' ? input.workbook.guide : undefined;
    const math = await preparePdfMath([
      ...questions.filter((question) => question.kind !== 'open').map(questionMathText),
      ...visible.flatMap((question) => [displayQuestionAnswer(question), explainAnswer(question), ...(question.kind === 'math-task' && question.task.skill === 'business-case' ? [businessCaseScoringText(question.task)] : [])]),
      ...(guide ? [guide.explanation, questionMathText(guide.example), explainAnswer(guide.example)] : []),
    ]);
    return renderToBuffer(buildWorkbookDocument(input, math));
  } };
}
