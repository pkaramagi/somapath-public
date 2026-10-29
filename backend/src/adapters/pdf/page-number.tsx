import * as React from 'react';
import { Text } from '@react-pdf/renderer';
/** Fixed A4 footer: explicit width keeps dynamic text measurable before totalPages is known. */
/** "Page N of M". `right` keeps it clear of footers whose credit lines start at the left (the Zambia pages). */
export function PageNumber({ landscape = false, right = false }: { landscape?: boolean; right?: boolean }) {
  void React.version;
  const side = right ? { right: 34, textAlign: 'right' as const } : { left: 34 };
  return <Text fixed style={{ position: 'absolute', top: landscape ? 573 : 820, width: 200, fontSize: 8, ...side }} render={({ pageNumber, totalPages }) => 'Page ' + pageNumber + ' of ' + totalPages} />;
}
