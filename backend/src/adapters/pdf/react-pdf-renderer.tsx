import { PageNumber } from './page-number.tsx';
import { SpeakingCardsPage } from './speaking-cards.tsx';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import * as React from 'react';
import { COUNTRY_NAMES, periodTimeText, questionMathText, explainAnswer, workbookModelLabel } from '@somapath/shared';
import type { PdfInput, PdfRenderer } from './pdf-renderer.ts';
import { PdfMathText, preparePdfMath, type PdfMath } from './math-svg.tsx';
import { ExampleDiagram, printable } from './diagrams.tsx';
import { ActivitySection, activityMathTexts, type MathRenderer } from './sections.tsx';
import { SchoolHeading } from './school-heading.tsx';

const MathContext = React.createContext<PdfMath>(new Map());
const MathContent: MathRenderer = ({ text, size = 11 }) => <PdfMathText text={text} size={size} math={React.useContext(MathContext)} />;

const styles = StyleSheet.create({
  page: { padding: 42, paddingBottom: 96, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.5, color: '#1B2433' },
  context: { fontSize: 9, marginBottom: 10 }, title: { fontSize: 22, lineHeight: 1.2, fontFamily: 'Helvetica-Bold', marginBottom: 10 },
  heading: { fontSize: 15, lineHeight: 1.3, fontFamily: 'Helvetica-Bold', marginTop: 14, marginBottom: 6 },
  source: { borderLeftWidth: 3, paddingLeft: 10, marginBottom: 12, fontSize: 9, lineHeight: 1.4 },
  learner: { flexDirection: 'row', marginBottom: 12, fontSize: 10 },
  blank: { flex: 1, borderBottomWidth: 0.75, marginHorizontal: 6 },
  footer: { position: 'absolute', bottom: 22, left: 42, right: 42, fontSize: 8, lineHeight: 1.4, borderTopWidth: 1, paddingTop: 6 },
  note: { fontSize: 9, fontFamily: 'Helvetica-Oblique', marginBottom: 8 },
  subheading: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginTop: 10, marginBottom: 3 },
  listItem: { marginBottom: 2, paddingLeft: 6 },
  bold: { fontFamily: 'Helvetica-Bold' },
  box: { borderWidth: 0.75, borderRadius: 3, padding: 8, marginTop: 6 },
  teacherNote: { borderLeftWidth: 3, paddingLeft: 8, marginBottom: 10, fontSize: 10 },
});

function Footer({ objective, reviewed, workbook, kind }: PdfInput) {
  return <><PageNumber /><View fixed style={styles.footer}>
    <Text>{COUNTRY_NAMES[objective.countryCode]} · {objective.gradeOrAgeBand} · {objective.subject} · {workbookModelLabel(workbook)} · {reviewed ? 'Reviewed by the teacher' : 'Draft - not yet reviewed'}</Text>
    <Text>Prepared practice, not an official NCDC paper.{kind === 'answer-key' ? ' Scores and rubrics are proposals for teacher review, not an official scoring guide.' : ''}</Text>
    <Text>{objective.id} · NCDC {objective.subject} Syllabus · copyright 2019</Text>
  </View></>;
}

function Header({ workbook, objective, kind, curriculumContext, branding }: PdfInput) {
  return <View>
    <SchoolHeading branding={branding} teacher={kind === 'answer-key'} />
    <Text style={styles.context}>{COUNTRY_NAMES[objective.countryCode]} / {objective.gradeOrAgeBand} / {objective.subject} / {curriculumContext?.topic.title ?? objective.topic}</Text>
    <Text style={styles.title}>{printable(workbook.title)}{kind === 'answer-key' ? ': answer key' : ''}</Text>
    <View style={styles.source}>
      <Text>Learning outcome: {objective.objectiveText}</Text>
      <Text>NCDC {objective.subject} Syllabus · copyright 2019 · {objective.source.pageOrSection}{curriculumContext ? ` · Term ${curriculumContext.topic.term ?? 'not recorded'}` : ''}{curriculumContext?.topic.plannedPeriods ? ` · Topic time: ${periodTimeText(curriculumContext.topic.plannedPeriods)}` : ''}</Text>
      {kind === 'answer-key' && curriculumContext?.topic.competency && <Text>Topic competency (syllabus): {curriculumContext.topic.competency.text}</Text>}
    </View>
    {kind === 'student' && <View style={styles.learner}><Text>Name</Text><View style={styles.blank} /><Text>Class</Text><View style={[styles.blank, { flex: 0.4 }]} /><Text>Date</Text><View style={[styles.blank, { flex: 0.5 }]} /></View>}
    {kind === 'student' && branding && <Text style={{ fontSize: 10, marginBottom: 10 }}>Admission number: __________________________  Stream: __________________</Text>}
  </View>;
}

function GuidePage(input: PdfInput) {
  const guide = input.workbook.guide;
  if (!guide) return null;
  return <Page size="A4" style={styles.page}>
    <Footer {...input} />
    <Header {...input} />
    <Text style={styles.heading}>Learn the idea</Text>
    {guide.keyWords && <View style={styles.box} wrap={false}>
      <Text style={styles.subheading}>Key words</Text>
      {guide.keyWords.map((word) => <View key={word.term} style={[styles.listItem, { flexDirection: 'row' }]}><Text style={styles.bold}>{word.term}: </Text><View style={{ flex: 1 }}><MathContent text={word.meaning} /></View></View>)}
    </View>}
    {guide.startingPoint && <><Text style={styles.subheading}>What you already know</Text><MathContent text={guide.startingPoint} /></>}
    <Text style={styles.subheading}>The idea</Text>
    <MathContent text={guide.context} />
    <View style={{ marginTop: 6 }}><MathContent text={guide.explanation} /></View>
    {guide.steps && <View wrap={false}><Text style={styles.subheading}>Steps</Text>
      {guide.steps.map((step, index) => <View key={step} style={styles.listItem}><MathContent text={`${index + 1}. ${step}`} /></View>)}</View>}
    <View wrap={false}>
      <Text style={styles.subheading}>Worked example</Text>
      {guide.example.kind !== 'open' && <MathContent size={13} text={questionMathText(guide.example)} />}
      <ExampleDiagram question={guide.example} />
    </View>
    <MathContent text={explainAnswer(guide.example)} />
    {guide.mistakes && guide.mistakes.length > 0 && <View wrap={false}><Text style={styles.subheading}>Watch out</Text>
      {guide.mistakes.map((mistake) => <View key={mistake} style={styles.listItem}><MathContent text={`• ${mistake}`} /></View>)}</View>}
    {guide.summary && <View style={styles.box} wrap={false}><Text style={styles.subheading}>Summary</Text>
      {guide.summary.map((point) => <View key={point} style={styles.listItem}><MathContent text={`• ${point}`} /></View>)}</View>}
  </Page>;
}

function mathTexts({ workbook, kind }: PdfInput): string[] {
  const guide = kind === 'student' ? workbook.guide : undefined;
  return [
    ...(kind === 'answer-key' && workbook.guide?.teacherNote ? [workbook.guide.teacherNote.opening] : []),
    ...workbook.activities.flatMap((activity) => activityMathTexts(activity, kind)),
    ...(guide ? [guide.explanation, guide.context, guide.startingPoint ?? '', ...(guide.keyWords ?? []).map((word) => word.meaning), ...(guide.steps ?? []).map((step, index) => `${index + 1}. ${step}`),
      ...(guide.mistakes ?? []).map((mistake) => `• ${mistake}`), ...(guide.summary ?? []).map((point) => `• ${point}`),
      explainAnswer(guide.example), ...(guide.example.kind === 'open' ? [] : [questionMathText(guide.example)])] : []),
  ];
}

function buildWorkbookDocument(input: PdfInput, math: PdfMath): React.ReactElement<React.ComponentProps<typeof Document>> {
  const { workbook, kind } = input;
  return <Document title={`${workbook.title} - ${kind === 'student' ? 'student workbook' : 'answer key'}`} author="SomaPath"><MathContext.Provider value={math}>
    {kind === 'student' && <GuidePage {...input} />}
    {(kind === 'answer-key' || workbook.activities.some((activity) => !activity.speaking)) && <Page size="A4" style={styles.page}>
      <Footer {...input} />
      <Header {...input} />
      {workbook.provider === 'meta' && kind === 'answer-key' && !workbook.activities.some((activity) => activity.speaking) && <Text style={styles.note}>AI reworded the teaching passages. The numbers, questions and answers were prepared and checked by the app.</Text>}
      {kind === 'answer-key' && workbook.guide?.teacherNote && <View style={styles.teacherNote} wrap={false}>
        <Text style={styles.bold}>For the teacher: opening the topic</Text>
        <MathContent text={workbook.guide.teacherNote.opening} />
        <Text style={styles.note}>Source: {workbook.guide.teacherNote.source}</Text>
      </View>}
      {workbook.activities.filter((activity) => kind === 'answer-key' || !activity.speaking).map((activity) => <ActivitySection key={activity.id} workbook={workbook} activity={activity} kind={kind} MathContent={MathContent} />)}
    </Page>}
    {kind === 'student' && workbook.activities.filter((activity) => activity.speaking).map((activity) => <SpeakingCardsPage key={activity.id} input={input} activity={activity} />)}
  </MathContext.Provider></Document>;
}

export function createPdfRenderer(): PdfRenderer {
  return { render: async (input) => renderToBuffer(buildWorkbookDocument(input, await preparePdfMath(mathTexts(input)))) };
}
