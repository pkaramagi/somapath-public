import type { MathTask } from './math-tasks.ts';
import type { TeachingDiagram } from './math-diagrams.ts';
import { relationPairsOf } from './s2b-tasks.ts';

/**
 * Diagrams for Senior 2 tasks, drawn from the checked task data. The same description is used on
 * screen (SVG) and in the PDF, so a picture never shows a number the task does not contain.
 */
const blank = (label: string, width = 360, height = 260): TeachingDiagram => ({ label, width, height, lines: [], circles: [], labels: [] });
const minus = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));

/** A coordinate grid from −range to range, centred in the diagram; returns the point mapper. */
function grid(diagram: TeachingDiagram, range: number) {
  const step = Math.min(15, 230 / (2 * range)); const cx = 180; const cy = 130;
  for (let n = -range; n <= range; n++) {
    diagram.lines.push({ x1: cx + n * step, y1: cy - range * step, x2: cx + n * step, y2: cy + range * step, dashed: n !== 0 });
    diagram.lines.push({ x1: cx - range * step, y1: cy - n * step, x2: cx + range * step, y2: cy - n * step, dashed: n !== 0 });
    if (n !== 0 && n % 2 === 0) diagram.labels.push({ x: cx + n * step - 4, y: cy + 13, text: minus(n) }, { x: cx - 16, y: cy - n * step + 3, text: minus(n) });
  }
  diagram.labels.push({ x: cx + range * step + 5, y: cy + 3, text: 'x' }, { x: cx + 2, y: cy - range * step - 3, text: 'y' });
  const at = (x: number, y: number) => ({ x: cx + x * step, y: cy - y * step });
  return { at, mark: (x: number, y: number, text: string) => { if (Math.abs(x) > range || Math.abs(y) > range) return; const p = at(x, y); diagram.circles.push({ x: p.x, y: p.y, radius: 3 }); diagram.labels.push({ x: p.x + 5, y: p.y - 5, text }); } };
}
function circleOutline(diagram: TeachingDiagram, cx: number, cy: number, r: number) {
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI; const b = ((i + 1) / 48) * 2 * Math.PI;
    diagram.lines.push({ x1: cx + r * Math.cos(a), y1: cy + r * Math.sin(a), x2: cx + r * Math.cos(b), y2: cy + r * Math.sin(b) });
  }
}
function arrow(diagram: TeachingDiagram, x1: number, y1: number, x2: number, y2: number) {
  diagram.lines.push({ x1, y1, x2, y2 });
  const angle = Math.atan2(y2 - y1, x2 - x1);
  for (const side of [-1, 1]) diagram.lines.push({ x1: x2, y1: y2, x2: x2 - 8 * Math.cos(angle + side * 0.45), y2: y2 - 8 * Math.sin(angle + side * 0.45) });
}
const rangeFor = (...values: number[]) => Math.max(5, Math.min(12, Math.ceil(Math.max(...values.map(Math.abs)) + 1)));

export function s2Diagram(task: MathTask, showAnswer: boolean): TeachingDiagram | null {
  switch (task.skill) {
    case 'travel-graph': {
      const diagram = blank('Distance–time graph of the journey. Flat parts are rests.');
      const totalMinutes = task.stages.reduce((sum, s) => sum + s.minutes, 0); const totalKm = task.stages.reduce((sum, s) => sum + s.km, 0);
      const ox = 50; const oy = 220; const w = 290; const h = 190;
      diagram.lines.push({ x1: ox, y1: oy, x2: ox + w, y2: oy }, { x1: ox, y1: oy, x2: ox, y2: oy - h });
      for (let i = 1; i <= 4; i++) {
        diagram.lines.push({ x1: ox + (w * i) / 4, y1: oy - h, x2: ox + (w * i) / 4, y2: oy, dashed: true }, { x1: ox, y1: oy - (h * i) / 4, x2: ox + w, y2: oy - (h * i) / 4, dashed: true });
        diagram.labels.push({ x: ox + (w * i) / 4 - 8, y: oy + 14, text: String(Math.round((totalMinutes * i) / 4)) }, { x: 8, y: oy - (h * i) / 4 + 3, text: String(Math.round((totalKm * i) / 4)) });
      }
      diagram.labels.push({ x: ox + w - 70, y: oy + 30, text: 'Time (minutes)' }, { x: 8, y: 14, text: 'Distance (km)' }, { x: ox - 10, y: oy + 14, text: '0' });
      let t = 0; let d = 0;
      for (const [index, stage] of task.stages.entries()) {
        const from = { x: ox + (w * t) / totalMinutes, y: oy - (h * d) / Math.max(1, totalKm) };
        t += stage.minutes; d += stage.km;
        const to = { x: ox + (w * t) / totalMinutes, y: oy - (h * d) / Math.max(1, totalKm) };
        diagram.lines.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y });
        diagram.circles.push({ x: to.x, y: to.y, radius: 2.5 });
        diagram.labels.push({ x: (from.x + to.x) / 2 - 4, y: (from.y + to.y) / 2 - 6, text: String.fromCharCode(65 + index) });
      }
      return diagram;
    }
    case 'collinear': {
      const diagram = blank('The three points on a coordinate grid.');
      const g = grid(diagram, rangeFor(...task.points.flat()));
      task.points.forEach(([x, y], i) => g.mark(x, y, String.fromCharCode(65 + i)));
      return diagram;
    }
    case 'vector': {
      const diagram = blank('Vectors and points on a coordinate grid.');
      const [a, b] = [task.a, task.b];
      if (task.operation === 'combine') {
        const g = grid(diagram, rangeFor(...a, ...b, a[0] + b[0], a[1] + b[1]));
        const o = g.at(0, 0); const pa = g.at(a[0], a[1]); const pb = g.at(a[0] + b[0], a[1] + b[1]);
        arrow(diagram, o.x, o.y, pa.x, pa.y); arrow(diagram, pa.x, pa.y, pb.x, pb.y);
        diagram.labels.push({ x: (o.x + pa.x) / 2 + 4, y: (o.y + pa.y) / 2 - 4, text: 'a' }, { x: (pa.x + pb.x) / 2 + 4, y: (pa.y + pb.y) / 2 - 4, text: 'b' });
        return diagram;
      }
      const image = task.operation === 'translate' ? [a[0] + b[0], a[1] + b[1]] as const : b;
      const g = grid(diagram, rangeFor(...a, ...image));
      const names = task.operation === 'between-points' ? ['A', 'B'] : ['P', "P′"];
      g.mark(a[0], a[1], names[0] ?? 'P');
      if (task.operation !== 'translate' || showAnswer) { g.mark(image[0], image[1], names[1] ?? "P′"); if (showAnswer) { const p = g.at(a[0], a[1]); const q = g.at(image[0], image[1]); arrow(diagram, p.x, p.y, q.x, q.y); } }
      return diagram;
    }
    case 'number-line': {
      const diagram = blank('A number line. A filled circle includes the number; an open circle does not.', 360, 80);
      const values = [task.lower?.value, task.upper?.value].filter((v): v is number => v !== undefined);
      const low = Math.min(...values) - 3; const high = Math.max(...values) + 3; const x = (v: number) => 20 + ((v - low) / (high - low)) * 320;
      diagram.lines.push({ x1: 10, y1: 40, x2: 350, y2: 40 });
      for (let v = low; v <= high; v++) { diagram.lines.push({ x1: x(v), y1: 35, x2: x(v), y2: 45 }); diagram.labels.push({ x: x(v) - 4, y: 62, text: minus(v) }); }
      for (const end of [task.lower, task.upper]) {
        if (!end) continue;
        diagram.circles.push({ x: x(end.value), y: 28, radius: 5, ...(end.closed ? {} : { hollow: true }) });
      }
      if (task.lower && task.upper) diagram.lines.push({ x1: x(task.lower.value), y1: 28, x2: x(task.upper.value), y2: 28 });
      else if (task.lower) arrow(diagram, x(task.lower.value), 28, 350, 28);
      else if (task.upper) arrow(diagram, x(task.upper.value), 28, 10, 28);
      return diagram;
    }
    case 'region': {
      const diagram = blank(`Graph of the boundary line (${task.symbol === '<' || task.symbol === '>' ? 'broken' : 'solid'}) and the point.`);
      const g = grid(diagram, 6);
      const dashed = task.symbol === '<' || task.symbol === '>';
      if (task.vertical) { const p = g.at(task.c, -6); const q = g.at(task.c, 6); diagram.lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, dashed }); }
      else {
        const xs = [-6, 6].map((x) => ({ x, y: task.m * x + task.c }));
        const clip = xs.map(({ x, y }) => (Math.abs(y) <= 6 ? { x, y } : { x: task.m === 0 ? x : ((Math.sign(y) * 6) - task.c) / task.m, y: Math.sign(y) * 6 }));
        const [p, q] = clip.map((point) => g.at(point.x, point.y));
        if (p && q) diagram.lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, dashed });
      }
      g.mark(task.point[0], task.point[1], 'P');
      return diagram;
    }
    case 'enlargement': {
      const diagram = blank('Centre of enlargement C and point P on a coordinate grid.');
      const image = [task.centre[0] + task.k * (task.point[0] - task.centre[0]), task.centre[1] + task.k * (task.point[1] - task.centre[1])] as const;
      const g = grid(diagram, rangeFor(...task.centre, ...task.point, ...image));
      g.mark(task.centre[0], task.centre[1], 'C'); g.mark(task.point[0], task.point[1], 'P');
      if (task.operation === 'scale-factor' || showAnswer) g.mark(image[0], image[1], "P′");
      return diagram;
    }
    case 'rotation': case 'rotation-property': {
      const diagram = blank('Point P on a coordinate grid; the centre of rotation is the origin.');
      const [x, y] = task.point;
      const image = task.turn === '90-clockwise' ? [y, -x] : task.turn === '90-anticlockwise' ? [-y, x] : [-x, -y];
      const g = grid(diagram, rangeFor(x, y));
      g.mark(x, y, 'P');
      if ((task.skill === 'rotation-property' && task.operation === 'angle') || showAnswer) g.mark(image[0] ?? 0, image[1] ?? 0, "P′");
      return diagram;
    }
    case 'pythagoras': {
      const diagram = blank('A right-angled triangle. The small square marks the right angle.', 360, 220);
      const [a, b] = task.legs; const scale = 150 / Math.max(a, b);
      const o = { x: 80, y: 190 }; const top = { x: 80, y: 190 - a * scale }; const right = { x: 80 + b * scale, y: 190 };
      diagram.lines.push({ x1: o.x, y1: o.y, x2: top.x, y2: top.y }, { x1: o.x, y1: o.y, x2: right.x, y2: right.y }, { x1: top.x, y1: top.y, x2: right.x, y2: right.y },
        { x1: o.x + 10, y1: o.y, x2: o.x + 10, y2: o.y - 10 }, { x1: o.x, y1: o.y - 10, x2: o.x + 10, y2: o.y - 10 });
      const c = Math.hypot(a, b);
      diagram.labels.push({ x: o.x - 45, y: (o.y + top.y) / 2, text: `${a} ${task.unit}` },
        { x: (o.x + right.x) / 2 - 10, y: o.y + 16, text: task.find === 'leg' && !showAnswer ? '?' : `${b} ${task.unit}` },
        { x: (top.x + right.x) / 2 + 8, y: (top.y + right.y) / 2 - 4, text: task.find === 'hypotenuse' && !showAnswer ? '?' : `${c} ${task.unit}` });
      return diagram;
    }
    case 'venn-region': {
      const diagram = blank('Venn diagram: region 1 is A only, 2 is A ∩ B, 3 is B only, 4 is outside both.', 360, 220);
      diagram.lines.push({ x1: 20, y1: 15, x2: 340, y2: 15 }, { x1: 340, y1: 15, x2: 340, y2: 205 }, { x1: 340, y1: 205, x2: 20, y2: 205 }, { x1: 20, y1: 205, x2: 20, y2: 15 });
      circleOutline(diagram, 145, 112, 70); circleOutline(diagram, 215, 112, 70);
      diagram.labels.push({ x: 26, y: 30, text: 'U' }, { x: 95, y: 52, text: 'A' }, { x: 258, y: 52, text: 'B' },
        { x: 105, y: 116, text: '1' }, { x: 176, y: 116, text: '2' }, { x: 248, y: 116, text: '3' }, { x: 300, y: 190, text: '4' });
      return diagram;
    }
    case 'relation-pairs': {
      const diagram = blank('Arrow diagram: domain on the left, codomain on the right.', 360, 40 + 30 * Math.max(task.domain.length, task.codomain.length));
      const yFor = (i: number) => 40 + i * 30;
      task.domain.forEach((v, i) => diagram.labels.push({ x: 90, y: yFor(i) + 4, text: String(v) }));
      task.codomain.forEach((v, i) => diagram.labels.push({ x: 260, y: yFor(i) + 4, text: String(v) }));
      diagram.labels.push({ x: 72, y: 18, text: 'Domain' }, { x: 240, y: 18, text: 'Codomain' });
      if (showAnswer) for (const [x, y] of relationPairsOf(task)) arrow(diagram, 108, yFor(task.domain.indexOf(x)), 252, yFor(task.codomain.indexOf(y)));
      return diagram;
    }
    default: return null;
  }
}
