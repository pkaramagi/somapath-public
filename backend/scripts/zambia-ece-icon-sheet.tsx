/**
 * Draws every Zambia ECE picture on one A4 review sheet, at learner size, with its name, so a reviewer
 * can check that each one is recognisable before it is used on a learner sheet.
 * Usage: node --import tsx scripts/zambia-ece-icon-sheet.tsx [output.pdf]
 * Offline; uses the same drawing component as the learner sheet.
 */
import { writeFileSync } from 'node:fs';
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import * as React from 'react';
import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEceObjectIconKey } from '@somapath/shared';
import { ObjectIcon } from '../src/adapters/pdf/zambia-ece-document.tsx';

const output = process.argv[2] ?? '../tmp/zambia-ece-icons/icon-sheet.pdf';
const styles = StyleSheet.create({
  page: { padding: 28, fontFamily: 'Helvetica', fontSize: 9, color: '#17212B' },
  title: { fontSize: 15, fontFamily: 'Helvetica-Bold', marginBottom: 2 },
  note: { fontSize: 8.5, color: '#52616B', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '16.66%', alignItems: 'center', marginBottom: 12 },
  label: { marginTop: 2, fontSize: 9 },
  meta: { fontSize: 7, color: '#52616B' },
});

const keys = Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as ZambiaEceObjectIconKey[];
const sheet = <Document title="Zambia ECE pictures for review">
  <Page size="A4" style={styles.page}>
    <Text style={styles.title}>Zambia ECE pictures — for review</Text>
    <Text style={styles.note}>Is each picture clear to a 3–5-year-old in Zambia? Mark any that should be redrawn. Shown a little smaller than on learner sheets.</Text>
    <View style={styles.grid}>{keys.map((key) => {
      const icon = ZAMBIA_ECE_OBJECT_ICONS[key];
      return <View key={key} style={styles.cell} wrap={false}>
        <ObjectIcon iconKey={key} size={70} />
        <Text style={styles.label}>{icon.label}</Text>
        <Text style={styles.meta}>{icon.category}{icon.countable ? '' : ' · not used for counting yet'}</Text>
      </View>;
    })}</View>
  </Page>
</Document>;

const buffer = await renderToBuffer(sheet);
writeFileSync(output, buffer);
console.log(`${keys.length} pictures written to ${output}`);
