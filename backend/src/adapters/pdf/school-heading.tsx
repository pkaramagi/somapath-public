import * as React from 'react';
import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';
import { hasPrintBranding, type PrintBranding } from '@somapath/shared';
import { printable } from './diagrams.tsx';

const styles = StyleSheet.create({
  header: { marginBottom: 10, borderBottomWidth: 0.75, paddingBottom: 8, fontFamily: 'Helvetica', color: '#1B2433' },
  row: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 54, height: 42, objectFit: 'contain', marginRight: 10 },
  school: { fontFamily: 'Helvetica-Bold', fontSize: 14, lineHeight: 1.2 },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 11, marginTop: 3 },
  meta: { fontSize: 9, marginTop: 3 },
  instructions: { fontSize: 9, lineHeight: 1.3, marginTop: 5 },
});

export function SchoolHeading({ branding, teacher = false }: { branding?: PrintBranding | undefined; teacher?: boolean }): React.ReactElement | null {
  if (!branding || !hasPrintBranding(branding)) return null;
  return <View style={styles.header} wrap={false}>
    <View style={styles.row}>
      {branding.logo && <Image src={branding.logo} style={styles.logo} />}
      <View style={{ flex: 1 }}>
        {branding.schoolName && <Text style={styles.school}>{printable(branding.schoolName)}</Text>}
        {branding.documentTitle && <Text style={styles.title}>{printable(branding.documentTitle)}{teacher ? ' - teacher copy' : ''}</Text>}
        {(branding.term || branding.date) && <Text style={styles.meta}>{[branding.term, branding.date].filter(Boolean).join(' | ')}</Text>}
      </View>
    </View>
    {branding.instructions && <Text style={styles.instructions}>{printable(branding.instructions.replace(/\s+/g, ' '))}</Text>}
  </View>;
}

export function LearnerDetails({ compact = false }: { compact?: boolean }) {
  return <View style={{ fontSize: compact ? 9 : 10, marginVertical: compact ? 0 : 10, gap: compact ? 1 : 7 }} wrap={false}>
    <Text>Name: _______________________________________  Class/stream: ______________</Text>
    <Text>Admission number: ___________________________  Date: ______________________</Text>
  </View>;
}
