import { bearingDegrees, type MathTask, type OpenVisual } from './math-tasks.ts';
import { s2Diagram } from './s2-diagrams.ts';
import { s3cDiagram } from './s3c-diagrams.ts';

export interface TeachingDiagram {
  label: string; width: number; height: number;
  lines: { x1: number; y1: number; x2: number; y2: number; dashed?: boolean }[];
  /** Filled dots, or rings when hollow (an open circle on a number line). */
  circles: { x: number; y: number; radius: number; hollow?: boolean }[];
  labels: { x: number; y: number; text: string }[];
}
function empty(label: string): TeachingDiagram { return { label, width: 360, height: 260, lines: [], circles: [], labels: [] }; }
function grid(diagram: TeachingDiagram) {
  for (let n = -8; n <= 8; n++) {
    diagram.lines.push({ x1: 60 + (n + 8) * 15, y1: 10, x2: 60 + (n + 8) * 15, y2: 250, dashed: n !== 0 });
    diagram.lines.push({ x1: 60, y1: 130 - n * 15, x2: 300, y2: 130 - n * 15, dashed: n !== 0 });
    if (n !== 0 && n % 2 === 0) { diagram.labels.push({ x: 60 + (n + 8) * 15 - 3, y: 143, text: String(n) }); diagram.labels.push({ x: 164, y: 133 - n * 15, text: String(n) }); }
  }
  diagram.labels.push({ x: 182, y: 143, text: '0' }, { x: 305, y: 133, text: 'x' }, { x: 181, y: 9, text: 'y' });
}
function mark(diagram: TeachingDiagram, point: readonly number[], label: string) {
  const x = point[0] ?? 0; const y = point[1] ?? 0;
  diagram.circles.push({ x: 180 + x * 15, y: 130 - y * 15, radius: 3 });
  diagram.labels.push({ x: 185 + x * 15, y: 125 - y * 15, text: label });
}
export function mathTaskDiagram(task: MathTask, showAnswer = false): TeachingDiagram | null {
  if (task.skill === 'coordinate-point') {
    const diagram = empty('Coordinate grid; each small square is one grid unit.'); grid(diagram);
    if (task.operation !== 'plot' || showAnswer) mark(diagram, task.point, 'P');
    if (task.operation === 'reflect-diagonal') diagram.lines.push({ x1: 60, y1: 250, x2: 300, y2: 10 });
    if (showAnswer && task.operation.startsWith('reflect')) {
      const [x, y] = task.point;
      mark(diagram, task.operation === 'reflect-x' ? [x, -y] : task.operation === 'reflect-y' ? [-x, y] : [y, x], "P'");
    }
    return diagram;
  }
  if (task.skill === 'line-equation') { const diagram = empty('Two points on a coordinate grid.'); grid(diagram); mark(diagram, task.first, 'A'); mark(diagram, task.second, 'B'); if (showAnswer) diagram.lines.push({ x1: 180 + task.first[0] * 15, y1: 130 - task.first[1] * 15, x2: 180 + task.second[0] * 15, y2: 130 - task.second[1] * 15 }); return diagram; }
  if (task.skill === 'bearing') {
    const diagram = empty('Compass direction. Bearings are measured clockwise from north.'); diagram.height = 180;
    diagram.lines.push({ x1: 180, y1: 15, x2: 180, y2: 160 }, { x1: 105, y1: 90, x2: 255, y2: 90 });
    diagram.labels.push({ x: 177, y: 12, text: 'N' }, { x: 260, y: 93, text: 'E' }, { x: 177, y: 174, text: 'S' }, { x: 90, y: 93, text: 'W' });
    const radians = bearingDegrees(task.direction) * Math.PI / 180;
    diagram.lines.push({ x1: 180, y1: 90, x2: 180 + Math.sin(radians) * 60, y2: 90 - Math.cos(radians) * 60 });
    diagram.circles.push({ x: 180 + Math.sin(radians) * 60, y: 90 - Math.cos(radians) * 60, radius: 3 });
    return diagram;
  }
  return s2Diagram(task, showAnswer) ?? s3cDiagram(task, showAnswer);
}
export function openTaskDiagram(visual: OpenVisual, showAnswer = false): TeachingDiagram {
  const diagram = empty(visual.kind === 'construction' ? 'Drawing space; an adult checks the construction.' : `Fictional counts in ${visual.unit}; the table gives the counts; draw the bars on these axes.`);
  if (visual.kind === 'construction') {
    for (let x = 20; x <= 340; x += 20) diagram.lines.push({ x1: x, y1: 20, x2: x, y2: 220, dashed: true });
    for (let y = 20; y <= 220; y += 20) diagram.lines.push({ x1: 20, y1: y, x2: 340, y2: y, dashed: true });
    if (showAnswer) {
      diagram.lines.push({ x1: 60, y1: 80, x2: 300, y2: 80 }, visual.construction === 'parallel' ? { x1: 60, y1: 160, x2: 300, y2: 160 } : { x1: 180, y1: 40, x2: 180, y2: 200 });
      diagram.labels.push({ x: 48, y: 83, text: 'A' }, { x: 305, y: 83, text: 'B' }, { x: visual.construction === 'parallel' ? 48 : 180, y: visual.construction === 'parallel' ? 163 : 30, text: 'C' }, { x: visual.construction === 'parallel' ? 305 : 180, y: visual.construction === 'parallel' ? 163 : 215, text: 'D' });
      if (visual.construction === 'perpendicular') diagram.lines.push({ x1: 180, y1: 68, x2: 192, y2: 68 }, { x1: 192, y1: 68, x2: 192, y2: 80 });
    }
    return diagram;
  }
  // The counts are printed in a separate bordered table (see dataTable); the chart holds only the axes.
  const maximum = Math.max(5, ...visual.rows.map((row) => row.count));
  const step = 160 / maximum;
  for (let n = 0; n <= maximum; n++) {
    diagram.lines.push({ x1: 50, y1: 210 - n * step, x2: 350, y2: 210 - n * step, dashed: n !== 0 });
    diagram.labels.push({ x: 30, y: 213 - n * step, text: String(n) });
  }
  diagram.lines.push({ x1: 50, y1: 40, x2: 50, y2: 210 });
  diagram.labels.push({ x: 30, y: 28, text: dataTable(visual).countLabel });
  const width = 290 / visual.rows.length;
  visual.rows.forEach((row, i) => {
    const x = 65 + i * width;
    diagram.labels.push({ x, y: 230, text: row.label.slice(0, 10) });
    if (showAnswer) diagram.lines.push({ x1: x, y1: 210, x2: x, y2: 210 - row.count * step }, { x1: x, y1: 210 - row.count * step, x2: x + 30, y2: 210 - row.count * step }, { x1: x + 30, y1: 210 - row.count * step, x2: x + 30, y2: 210 });
  });
  return diagram;
}

/** Column headings and rows for the bordered data table printed with a data task. */
export function dataTable(visual: Extract<OpenVisual, { kind: 'data-chart' }>): { category: string; countLabel: string; rows: { label: string; count: number }[] } {
  return { category: visual.category ?? 'Category', countLabel: visual.countLabel ?? (visual.unit === 'number' ? 'Count' : `Number of ${visual.unit}`), rows: visual.rows };
}
