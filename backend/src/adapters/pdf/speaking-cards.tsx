import { PageNumber } from './page-number.tsx';
import * as React from 'react';
import { Image, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { SPEAKING_PRINT, type Activity } from '@somapath/shared';
import type { PdfInput } from './pdf-renderer.ts';
import { printable } from './diagrams.tsx';
import { SchoolHeading } from './school-heading.tsx';

const styles = StyleSheet.create({
  page: { padding: 30, fontSize: SPEAKING_PRINT.fontSize, fontFamily: 'Courier', lineHeight: SPEAKING_PRINT.lineHeight },
  pageWithPicture: { paddingTop: 20, paddingBottom: 22, paddingHorizontal: 30, fontSize: SPEAKING_PRINT.fontSize, fontFamily: 'Courier', lineHeight: SPEAKING_PRINT.lineHeight },
  header: { height: 90, fontFamily: 'Helvetica', fontSize: 10, lineHeight: 1.3 },
  headerCompact: { height: 56, fontFamily: 'Helvetica', fontSize: 9, lineHeight: 1.2 },
  title: { fontSize: 17, marginBottom: 4 },
  titleCompact: { fontSize: 14, marginBottom: 2 },
  pictureBlock: { alignItems: 'center', height: 84, marginBottom: 4 },
  picture: { width: 120, height: 72, objectFit: 'contain' },
  pictureCredit: { fontFamily: 'Helvetica-Oblique', fontSize: 7.5, marginTop: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { width: `${100 / SPEAKING_PRINT.columns}%`, height: SPEAKING_PRINT.cardHeight, borderWidth: 1, borderStyle: 'dashed', padding: 8 },
  cardCompact: { width: `${100 / SPEAKING_PRINT.columns}%`, height: 208, borderWidth: 1, borderStyle: 'dashed', padding: 6 },
  role: { fontFamily: 'Courier-Bold', marginBottom: 4 },
  roleCompact: { fontFamily: 'Courier-Bold', marginBottom: 2 },
  situation: { marginBottom: 4 },
  situationCompact: { marginBottom: 2 },
  phrases: { marginTop: 4 },
  phrasesCompact: { marginTop: 2 },
  footer: { position: 'absolute', bottom: 12, left: 30, right: 30, fontFamily: 'Helvetica', fontSize: 8 },
});

/** Branded sheets use two rows to leave room for the school heading without shrinking card text. */
export function SpeakingCardsPage({ input, activity }: { input: PdfInput; activity: Activity }) {
  const { objective, workbook, reviewed } = input;
  const picture = activity.picture?.origin === 'muse' ? activity.picture : null;
  const cards = activity.speaking?.cards ?? [];
  const pages = input.branding ? Array.from({ length: Math.ceil(cards.length / 4) }, (_, index) => cards.slice(index * 4, index * 4 + 4)) : [cards];
  return <React.Fragment>{pages.map((page, index) => <Page key={index} size="A4" style={picture ? styles.pageWithPicture : styles.page}>
    <SchoolHeading branding={input.branding} />
    <View style={picture ? styles.headerCompact : styles.header}>
      <Text style={picture ? styles.titleCompact : styles.title}>Speaking cards</Text>
      <Text>Uganda | {objective.gradeOrAgeBand} | English | {workbook.provider === 'mock' ? 'Demo' : 'AI draft'}</Text>
      <Text>Learning outcome: {objective.objectiveText}</Text>
      <Text>Cut along the dashed lines. Use the cards in pairs or small groups.</Text>
    </View>
    {picture && <View style={styles.pictureBlock} wrap={false}>
      <Image src={`data:image/png;base64,${picture.data}`} style={styles.picture} />
      <Text style={styles.pictureCredit}>Picture drawn by Muse Image (Meta) and checked by SAM 3.1</Text>
    </View>}
    <View style={styles.grid}>{page.map((card, index) => <View key={index} style={picture ? styles.cardCompact : styles.card} wrap={false}>
      <Text style={picture ? styles.roleCompact : styles.role}>{printable(card.role)}</Text><Text style={picture ? styles.situationCompact : styles.situation}>{printable(card.situation)}</Text>
      {card.prompts.map((prompt, i) => <Text key={i}>{i + 1}. {printable(prompt)}</Text>)}
      <Text style={picture ? styles.phrasesCompact : styles.phrases}>Useful phrases: {printable(card.phrases.join(' / '))}</Text>
    </View>)}</View>
    <PageNumber /><View fixed style={styles.footer}><Text>{objective.id} | {workbook.provider === 'mock' ? 'Demo | ' : ''}{reviewed ? 'Reviewed by the teacher' : 'Draft - not yet reviewed'}. Not an official curriculum resource.</Text></View>
  </Page>)}</React.Fragment>;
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
