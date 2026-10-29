import * as React from 'react';
import { Text } from '@react-pdf/renderer';
/** Fixed A4 footer: explicit width keeps dynamic text measurable before totalPages is known. */
export function PageNumber({ landscape = false }: { landscape?: boolean }) {
  void React.version;
  return <Text fixed style={{ position: 'absolute', top: landscape ? 573 : 820, left: 34, width: 200, fontSize: 8 }} render={({ pageNumber, totalPages }) => 'Page ' + pageNumber + ' of ' + totalPages} />;
}
