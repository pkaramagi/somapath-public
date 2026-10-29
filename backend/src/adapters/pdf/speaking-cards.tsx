import { PageNumber } from './page-number.tsx';
import * as React from 'react';
import { Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { SPEAKING_PRINT, type Activity } from '@somapath/shared';
import type { PdfInput } from './pdf-renderer.ts';
import { printable } from './diagrams.tsx';
const styles = StyleSheet.create({
  page: { padding: 30, fontSize: SPEAKING_PRINT.fontSize, fontFamily: 'Courier', lineHeight: SPEAKING_PRINT.lineHeight },
  header: { height: 90, fontFamily: 'Helvetica', fontSize: 10, lineHeight: 1.3 },
  title: { fontSize: 17, marginBottom: 4 }, grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { width: `${100 / SPEAKING_PRINT.columns}%`, height: SPEAKING_PRINT.cardHeight, borderWidth: 1, borderStyle: 'dashed', padding: 8 },
  role: { fontFamily: 'Courier-Bold', marginBottom: 4 }, situation: { marginBottom: 4 },
  phrases: { marginTop: 4 }, footer: { position: 'absolute', bottom: 15, left: 30, right: 30, fontFamily: 'Helvetica', fontSize: 8 },
});
/** A dedicated A4 page: two columns, three rows. Teacher fields are never read here. */
export function SpeakingCardsPage({ input, activity }: { input: PdfInput; activity: Activity }) {
  const { objective, workbook, reviewed } = input;
  return <React.Fragment><Page size="A4" style={styles.page}>
    <View style={styles.header}>
      <Text style={styles.title}>Speaking cards</Text>
      <Text>Uganda | {objective.gradeOrAgeBand} | English | {workbook.provider === 'mock' ? 'Demo' : 'AI draft'}</Text>
      <Text>Learning outcome: {objective.objectiveText}</Text>
      <Text>Cut along the dashed lines. Use the cards in pairs or small groups.</Text>
    </View>
    <View style={styles.grid}>{activity.speaking?.cards.map((card, index) => <View key={index} style={styles.card} wrap={false}>
      <Text style={styles.role}>{printable(card.role)}</Text><Text style={styles.situation}>{printable(card.situation)}</Text>
      {card.prompts.map((prompt, i) => <Text key={i}>{i + 1}. {printable(prompt)}</Text>)}
      <Text style={styles.phrases}>Useful phrases: {printable(card.phrases.join(' / '))}</Text>
    </View>)}</View>
    <PageNumber /><View fixed style={styles.footer}><Text>{objective.id} | {workbook.provider === 'mock' ? 'Demo | ' : ''}{reviewed ? 'Reviewed by the teacher' : 'Draft - not yet reviewed'}. Not an official curriculum resource.</Text></View>
  </Page></React.Fragment>;
}

export function SpeakingTeacherGuide({ activity }: { activity: Activity }) {
  const item = activity.speaking;
  if (!item) return null;
  return <React.Fragment><View style={{ marginVertical: 14 }}>
    <Text style={{ fontSize: 15, marginBottom: 6 }}>{activity.title}</Text>
    <Text>Teacher assesses by listening. Automatic checks do not assess speech.</Text>
    <Text style={{ marginTop: 8, fontFamily: 'Helvetica-Bold' }}>Listen for</Text>
    {item.listenFor.map((line, i) => <Text key={i}>{i + 1}. {printable(line)}</Text>)}
    <Text style={{ marginTop: 8, fontFamily: 'Helvetica-Bold' }}>Proposed rubric (10 scores), not an official marking scheme</Text>
    {item.rubric.map((criterion) => <Text key={criterion.category}>{criterion.category} ({criterion.marks}): {printable(criterion.evidence)}</Text>)}
  </View></React.Fragment>;
}
