import { PageNumber } from './page-number.tsx';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { LESSON_STAGES, type LessonResponse, type Objective } from '@somapath/shared';
import { printable } from './diagrams.tsx';
import { SchoolHeading } from './school-heading.tsx';
import type { PrintBranding } from '@somapath/shared';
const styles = StyleSheet.create({ page: { padding: 36, paddingBottom: 60, fontSize: 10, fontFamily: 'Helvetica', lineHeight: 1.35 },
  title: { fontSize: 19, marginBottom: 8 }, header: { fontSize: 10, marginBottom: 12 },
  stage: { borderTopWidth: 0.7, paddingTop: 7, paddingBottom: 7 }, bold: { fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  footer: { position: 'absolute', bottom: 22, left: 36, right: 36, fontSize: 8 } });
export async function renderLessonPlan(input: LessonResponse, objective: Objective, reviewed: boolean, branding?: PrintBranding) {
  return renderToBuffer(<Document><Page size="A4" style={[styles.page, { fontSize: JSON.stringify(input.plan).length > 4000 ? 8 : JSON.stringify(input.plan).length > 3000 ? 9 : 10 }]}>
    <SchoolHeading branding={branding} teacher /><Text style={styles.title}>Lesson plan (40 minutes)</Text>
    <View style={styles.header}><Text>Uganda | {objective.gradeOrAgeBand} | {objective.subject} | {input.demo ? 'Demo' : 'AI draft'}</Text>
      <Text>Learning outcome: {objective.objectiveText}</Text><Text>{objective.id} | {objective.source.pageOrSection}</Text></View>
    {input.plan.stages.map((stage, i) => <View key={stage.stage} style={styles.stage}>
      <Text style={styles.bold}>{stage.stage} | {LESSON_STAGES[i]?.minutes} minutes</Text><Text>{printable(stage.text)}</Text>
    </View>)}
    <View style={styles.stage}><Text style={styles.bold}>Materials</Text>{input.plan.materials.map((line, i) => <Text key={i}>{printable(line)}</Text>)}</View>
    <View style={styles.stage}><Text style={styles.bold}>Differentiation</Text><Text>Support: {printable(input.plan.differentiation.support)}</Text><Text>Finish early: {printable(input.plan.differentiation.earlyFinishers)}</Text></View>
    <PageNumber /><View fixed style={styles.footer}><Text>{input.demo ? 'Demo | ' : ''}{reviewed ? 'Reviewed by the teacher' : 'Draft - not yet reviewed'} | Teacher only. Not an official curriculum resource.</Text></View>
  </Page></Document>);
}
