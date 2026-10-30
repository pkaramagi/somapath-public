import { PageNumber } from './page-number.tsx';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { isOpenMuseModel, termTestQuestionCriteria, type ExportTermTestRequest, type TermTest, type TermCatalogue } from '@somapath/shared';
import { ActivitySection, activityMathTexts, type MathRenderer } from './sections.tsx';
import { PdfMathText, preparePdfMath } from './math-svg.tsx';
import { printable } from './diagrams.tsx';
import { SchoolHeading, LearnerDetails } from './school-heading.tsx';
import type { PrintBranding } from '@somapath/shared';

const styles = StyleSheet.create({
  page: { padding: 42, paddingBottom: 84, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.5, color: '#14213d' },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 22, marginVertical: 20 },
  heading: { fontFamily: 'Helvetica-Bold', fontSize: 14, marginVertical: 10 },
  source: { borderLeftWidth: 2, paddingLeft: 8, marginBottom: 8, fontSize: 9 },
  footer: { position: 'absolute', bottom: 24, left: 42, right: 42, height: 56, fontSize: 8, lineHeight: 1.4, borderTopWidth: 1, paddingTop: 5 },
  box: { borderWidth: 1, padding: 16, marginVertical: 20 },
});

function TermTestFooter({ test, item }: { test: TermTest; item?: number }) {
  return <><PageNumber /><View fixed style={styles.footer}>
    <Text>Uganda / {test.settings.gradeOrAgeBand} / Mathematics / Term {test.settings.term} / {test.planningLabel}{isOpenMuseModel(test.model) ? ' (open Muse model on Baseten)' : ''} / Prepared items</Text>
    <Text>{test.provider === 'mock' ? 'Demo mode - no live Muse content. ' : ''}Reviewed by the teacher. Not an official or approved paper.</Text>
    <Text>{item ? `Item ${item}` : 'Front page'}</Text>
  </View></>;
}

export async function renderTermTestDocument(test: TermTest, kind: ExportTermTestRequest['kind'], catalogue: TermCatalogue, branding?: PrintBranding): Promise<Buffer> {
  const exportKind = kind === 'student' ? 'student' : 'answer-key';
  const math = await preparePdfMath(test.items.flatMap((item, index) => item.workbook.activities.flatMap((activity) =>
    activityMathTexts(activity, exportKind, (question) => termTestQuestionCriteria(activity, test.blueprint.items[index]?.scores ?? 0, question)))));
  const MathContent: MathRenderer = ({ text, size = 11 }) => <PdfMathText text={text} size={size} math={math} />;
  return renderToBuffer(<Document title={`End-of-term mathematics test - ${kind}`} author="SomaPath">
    <Page size="A4" style={styles.page}>
      <TermTestFooter test={test} /><SchoolHeading branding={branding} teacher={kind === 'scoring-guide'} /><Text style={styles.title}>{kind === 'student' ? 'End-of-term mathematics test' : 'Mathematics scoring guide'}</Text>
      <Text>Uganda / {test.settings.gradeOrAgeBand} / Term {test.settings.term}</Text>
      {!branding?.schoolName && <Text>School: __________________________________________________</Text>}
      {kind === 'student' && <LearnerDetails />}
      <View style={styles.box}><Text>{test.settings.itemCount} compulsory items</Text><Text>Duration: {test.settings.durationMinutes} minutes</Text>
        <Text>Total: {test.blueprint.total} scores (proposed)</Text><Text style={styles.heading}>Answer all items</Text><Text>Show all necessary working.</Text></View>
      <Text>{test.planningLabel}. All item stories, tasks and answers are prepared and checked by the studio.</Text>
      <Text>This is a classroom draft inspired by school-paper item structure. It is not the UNEB examination format.</Text>
      {kind === 'scoring-guide' && <><Text style={styles.heading}>Proposed scores, not an official marking scheme</Text>
        <Text>Score steps reuse the existing prepared criteria. Their weights are distributed proportionally to each proposed item total. Accept any other correct method.</Text></>}
    </Page>
    {test.items.map((item, index) => {
      const outcome = catalogue.objectives.find((candidate) => candidate.id === item.outcomeId);
      const scores = test.blueprint.items[index]?.scores ?? 0;
      return <Page key={index} size="A4" style={styles.page}>
        <TermTestFooter test={test} item={index + 1} />
        {kind === 'scoring-guide' && <View style={styles.source}><Text>Syllabus outcome: {printable(outcome?.objectiveText ?? '')}</Text>
          <Text>{outcome?.source.title} / {outcome?.source.pageOrSection} / {item.outcomeId}</Text></View>}
        {item.workbook.activities.map((activity) => <ActivitySection key={activity.id} workbook={item.workbook} activity={activity} kind={exportKind}
          heading={`Item ${index + 1}`} MathContent={MathContent} scoring={(question) => termTestQuestionCriteria(activity, scores, question)} />)}
      </Page>;
    })}
  </Document>);
}
