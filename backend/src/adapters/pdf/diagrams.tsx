import { Svg, G, Line, Circle, Text, View, StyleSheet } from '@react-pdf/renderer';
import { calculateIntegerAnswer, dataTable, formatSignedInteger, integerNumberLine, mathTaskDiagram, openTaskDiagram, type OpenVisual, type Question, type TeachingDiagram } from '@somapath/shared';

const styles = StyleSheet.create({
  caption: { fontSize: 10, marginBottom: 8 },
  table: { width: 240, borderWidth: 1, borderBottomWidth: 0, marginVertical: 8 },
  title: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginTop: 8 },
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  label: { flex: 3, padding: 4, fontSize: 10, borderRightWidth: 1 },
  count: { flex: 2, padding: 4, fontSize: 10, textAlign: 'right' },
  head: { fontFamily: 'Helvetica-Bold' },
});

/** The counts for a data task, as a bordered two-column table. */
export function DataTable({ visual }: { visual: Extract<OpenVisual, { kind: 'data-chart' }> }) {
  const table = dataTable(visual);
  return <View wrap={false}>
    {visual.title && <Text style={styles.title}>{visual.title.charAt(0).toUpperCase() + visual.title.slice(1)}</Text>}
    <View style={styles.table}>
      <View style={styles.row}><Text style={[styles.label, styles.head]}>{table.category}</Text><Text style={[styles.count, styles.head]}>{table.countLabel}</Text></View>
      {table.rows.map((row) => <View key={row.label} style={styles.row}><Text style={styles.label}>{printable(row.label)}</Text><Text style={styles.count}>{row.count}</Text></View>)}
    </View>
  </View>;
}

/** Helvetica lacks some symbols; print plain equivalents. */
export function printable(text: string): string {
  return text.replace(/[−‑–—]/g, '-').replace(/→/g, 'becomes').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/′/g, "'").replace(/∪/g, ' union ').replace(/∩/g, ' intersect ');
}

export function AbacusDiagram({ question }: { question: Extract<Question, { kind: 'base-abacus' }> }) {
  return <View style={{ marginVertical: 8 }}><Svg width={question.columns.length * 32 + 20} height={74}>
    <Line x1={10} x2={question.columns.length * 32 + 10} y1={70} y2={70} stroke="black" strokeWidth={2} />
    {question.columns.map((count, column) => <G key={column}>
      <Line x1={column * 32 + 26} x2={column * 32 + 26} y1={3} y2={70} stroke="black" strokeWidth={1} />
      {Array.from({ length: count }, (_, bead) => <Circle key={bead} cx={column * 32 + 26} cy={66 - bead * 4} r={1.8} stroke="black" strokeWidth={1} />)}
    </G>)}
  </Svg><View style={{ flexDirection: 'row', marginLeft: 10 }}>
    {question.columns.map((_, index) => <Text key={index} style={{ width: 32, textAlign: 'center', fontSize: 8 }}>{question.base ** (question.columns.length - index - 1)}</Text>)}
  </View></View>;
}

export function VectorDiagram({ diagram }: { diagram: TeachingDiagram }) {
  const scale = 300 / diagram.width;
  return <View style={{ width: 300, height: diagram.height * scale, marginVertical: 8 }}>
    <Svg width={300} height={diagram.height * scale} viewBox={`0 0 ${diagram.width} ${diagram.height}`}>
      {diagram.lines.map((line, index) => <Line key={index} x1={line.x1} x2={line.x2} y1={line.y1} y2={line.y2} stroke="black" strokeWidth={line.dashed ? 0.5 : 2} {...(line.dashed ? { strokeDasharray: '2 3' } : {})} />)}
      {diagram.circles.map((circle, index) => <Circle key={index} cx={circle.x} cy={circle.y} r={circle.radius} fill={circle.hollow ? "white" : "black"} stroke="black" strokeWidth={1.5} />)}
    </Svg>
    {diagram.labels.map((label, index) => <Text key={index} style={{ position: 'absolute', left: label.x * scale, top: (label.y - 7.5) * scale, fontSize: 9 * scale }}>{printable(label.text)}</Text>)}
  </View>;
}

function NumberLine({ question }: { question: Extract<Question, { kind: 'signed-integer' | 'integer-expression' }> }) {
  const result = calculateIntegerAnswer(question);
  if (!result.ok) return null;
  const value = Number(result.answer);
  const scale = integerNumberLine(value);
  return <View style={{ marginVertical: 8 }}>
    <Svg width={350} height={46}>
      <Line x1={35} x2={315} y1={24} y2={24} stroke="black" strokeWidth={1.5} />
      {scale.ticks.map((tick, index) => <Line key={tick} x1={35 + index * 70} x2={35 + index * 70} y1={18} y2={30} stroke="black" strokeWidth={1.5} />)}
      <Circle cx={35 + scale.markerPercent * 2.8} cy={24} r={4} stroke="black" strokeWidth={1.5} fill="black" />
    </Svg>
    <View style={{ flexDirection: 'row', width: 350 }}>{scale.ticks.map((tick) => <Text key={tick} style={{ width: 70, textAlign: 'center', fontSize: 10 }}>{formatSignedInteger(tick)}</Text>)}</View>
    <Text style={styles.caption}>Negative numbers are left of zero. Positive numbers are right of zero. The marked number is {formatSignedInteger(value)}.</Text>
  </View>;
}

/** Diagram for a question; `withAnswer` adds the answer marks used in the answer key and worked example. */
export function QuestionDiagram({ question, withAnswer }: { question: Question; withAnswer: boolean }) {
  if (question.kind === 'base-abacus') return <AbacusDiagram question={question} />;
  if (question.kind === 'math-task') { const diagram = mathTaskDiagram(question.task, withAnswer); return diagram ? <VectorDiagram diagram={diagram} /> : null; }
  if (question.kind === 'open') return question.visual ? <>
    {question.visual.kind === 'data-chart' && <DataTable visual={question.visual} />}
    <VectorDiagram diagram={openTaskDiagram(question.visual, withAnswer)} />
  </> : null;
  return null;
}

/** The worked example also shows a number line for integers. */
export function ExampleDiagram({ question }: { question: Question }) {
  if (question.kind === 'signed-integer' || question.kind === 'integer-expression') return <NumberLine question={question} />;
  return <QuestionDiagram question={question} withAnswer />;
}
