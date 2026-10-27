import type { MathTask } from './math-tasks.ts';
import type { TeachingDiagram } from './math-diagrams.ts';
import { lpCorners, lpLinearText, lpOptimum, sideName, solveTriangle, vennFacts, vennLetters } from './s3c-tasks.ts';

/**
 * Diagrams for the Senior 3/4 data, triangle, Venn and linear-programming tasks, drawn from checked data.
 * A triangle sketch is shown to the learner with the unknown marked "?". The Venn diagram and the
 * feasible region are what the learner must draw, so they appear only with the answers.
 */
const blank = (label: string, width = 360, height = 240): TeachingDiagram => ({ label, width, height, lines: [], circles: [], labels: [] });
const fmt = (value: number) => value.toLocaleString('en-UG', { maximumFractionDigits: 1 });

function circle(diagram: TeachingDiagram, cx: number, cy: number, r: number) {
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI; const b = ((i + 1) / 48) * 2 * Math.PI;
    diagram.lines.push({ x1: cx + r * Math.cos(a), y1: cy + r * Math.sin(a), x2: cx + r * Math.cos(b), y2: cy + r * Math.sin(b) });
  }
}

function triangle(task: Extract<MathTask, { skill: 'triangle-rule' }>, showAnswer: boolean): TeachingDiagram | null {
  const solved = solveTriangle(task);
  if (!solved) return null;
  const [a, b, c] = solved.sides;
  // Vertex 1 at the origin, vertex 2 along the base, vertex 0 above it.
  const x0 = (c * c + a * a - b * b) / (2 * a); const y0 = Math.sqrt(Math.max(0, c * c - x0 * x0));
  const points = [{ x: x0, y: y0 }, { x: 0, y: 0 }, { x: a, y: 0 }];
  const minX = Math.min(...points.map((p) => p.x)); const maxX = Math.max(...points.map((p) => p.x)); const maxY = Math.max(...points.map((p) => p.y));
  const scale = Math.min(260 / (maxX - minX || 1), 160 / (maxY || 1));
  const at = (p: { x: number; y: number }) => ({ x: 50 + (p.x - minX) * scale, y: 200 - p.y * scale });
  const diagram = blank('A sketch of the triangle (not drawn to scale). The unknown is marked with a question mark.');
  const screen = points.map(at);
  const centre = { x: screen.reduce((s, p) => s + p.x, 0) / 3, y: screen.reduce((s, p) => s + p.y, 0) / 3 };
  screen.forEach((p, i) => {
    const q = screen[(i + 1) % 3] as { x: number; y: number };
    diagram.lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y });
    const away = { x: p.x - centre.x, y: p.y - centre.y }; const length = Math.hypot(away.x, away.y) || 1;
    diagram.labels.push({ x: p.x + (away.x / length) * 14 - 4, y: p.y + (away.y / length) * 14 + 4, text: task.vertices[i] ?? '' });
    const angleText = task.angles[i] ? `${task.angles[i]}°` : (task.rule === 'sine-angle' || task.rule === 'cosine-angle') && task.find === i ? (showAnswer ? `${fmt(solved.angles[i] as number)}°` : '?') : '';
    if (angleText) diagram.labels.push({ x: p.x - (away.x / length) * 26 - 8, y: p.y - (away.y / length) * 26 + 4, text: angleText });
  });
  [0, 1, 2].forEach((i) => {
    const [p, q] = [0, 1, 2].filter((j) => j !== i).map((j) => screen[j] as { x: number; y: number }) as [{ x: number; y: number }, { x: number; y: number }];
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; const away = { x: mid.x - centre.x, y: mid.y - centre.y }; const length = Math.hypot(away.x, away.y) || 1;
    const wanted = (task.rule === 'sine-side' || task.rule === 'cosine-side') && task.find === i;
    const text = task.sides[i] ? `${fmt(task.sides[i] as number)} ${task.unit}` : wanted ? (showAnswer ? `${fmt(solved.sides[i] as number)} ${task.unit}` : '?') : '';
    if (text) diagram.labels.push({ x: mid.x + (away.x / length) * 16 - 10, y: mid.y + (away.y / length) * 16 + 4, text });
  });
  diagram.label = `Triangle ${task.vertices.join('')} (sketch, not to scale). ${sideName(task, task.find)} is the side opposite ${task.vertices[task.find]}.`;
  return diagram;
}

function venn(task: Extract<MathTask, { skill: 'venn-probability' }>): TeachingDiagram {
  const three = task.labels.length === 3; const letters = vennLetters(task.labels);
  const diagram = blank(`Venn diagram with the number in each region (n(U) = ${vennFacts(task).total}).`, 360, three ? 260 : 220);
  const h = diagram.height - 15;
  diagram.lines.push({ x1: 15, y1: 15, x2: 345, y2: 15 }, { x1: 345, y1: 15, x2: 345, y2: h }, { x1: 345, y1: h, x2: 15, y2: h }, { x1: 15, y1: h, x2: 15, y2: 15 });
  diagram.labels.push({ x: 22, y: 30, text: 'U' });
  const put = (mask: number, x: number, y: number) => diagram.labels.push({ x: x - 5, y: y + 4, text: String(task.regions[mask] ?? 0) });
  if (!three) {
    circle(diagram, 140, 110, 72); circle(diagram, 220, 110, 72);
    diagram.labels.push({ x: 85, y: 45, text: letters[0] ?? 'A' }, { x: 268, y: 45, text: letters[1] ?? 'B' });
    put(1, 105, 110); put(3, 180, 110); put(2, 255, 110); put(0, 315, 190);
    return diagram;
  }
  circle(diagram, 145, 100, 65); circle(diagram, 215, 100, 65); circle(diagram, 180, 160, 65);
  diagram.labels.push({ x: 75, y: 45, text: letters[0] ?? 'A' }, { x: 278, y: 45, text: letters[1] ?? 'B' }, { x: 250, y: 228, text: letters[2] ?? 'C' });
  put(1, 115, 80); put(2, 245, 80); put(4, 180, 195); put(3, 180, 72); put(5, 140, 145); put(6, 220, 145); put(7, 180, 120); put(0, 320, 235);
  return diagram;
}

function region(task: Extract<MathTask, { skill: 'lp-optimum' }>): TeachingDiagram | null {
  const best = lpOptimum(task);
  if (!best) return null;
  const corners = lpCorners(task);
  const intercepts = task.constraints.flatMap(({ a, b, c }) => [a > 0 && c > 0 ? c / a : 0, b > 0 && c > 0 ? c / b : 0]);
  const span = Math.max(4, ...corners.flatMap((p) => [p.x, p.y]), ...intercepts.filter((v) => v <= 3 * Math.max(...corners.flatMap((p) => [p.x, p.y]), 4))) * 1.1;
  const step = Math.max(1, Math.ceil(span / 10));
  const diagram = blank('Graph of the boundary lines; the feasible region is the part that satisfies every condition. The dot marks the optimum.', 360, 280);
  const ox = 45; const oy = 250; const size = 225; const scale = size / span;
  const at = (x: number, y: number) => ({ x: ox + x * scale, y: oy - y * scale });
  diagram.lines.push({ x1: ox, y1: oy, x2: ox + size, y2: oy }, { x1: ox, y1: oy, x2: ox, y2: oy - size });
  for (let v = step; v <= span; v += step) {
    const p = at(v, 0); const q = at(0, v);
    diagram.lines.push({ x1: p.x, y1: oy, x2: p.x, y2: oy + 4 });
    diagram.lines.push({ x1: ox - 4, y1: q.y, x2: ox, y2: q.y });
    if ((v / step) % 2 === 0) { diagram.labels.push({ x: p.x - 6, y: oy + 16, text: String(v) }); diagram.labels.push({ x: ox - 28, y: q.y + 4, text: String(v) }); }
  }
  diagram.labels.push({ x: ox + size + 4, y: oy + 4, text: 'x' }, { x: ox - 4, y: oy - size - 8, text: 'y' });
  task.constraints.forEach(({ a, b, c }) => {
    // Clip a·x + b·y = c to the square [0, span] × [0, span].
    const ends: { x: number; y: number }[] = [];
    const add = (x: number, y: number) => { if (x >= -1e-9 && y >= -1e-9 && x <= span + 1e-9 && y <= span + 1e-9 && !ends.some((p) => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9)) ends.push({ x, y }); };
    if (b !== 0) { add(0, c / b); add(span, (c - a * span) / b); }
    if (a !== 0) { add(c / a, 0); add((c - b * span) / a, span); }
    if (ends.length < 2) return;
    const [p, q] = [at(ends[0]?.x ?? 0, ends[0]?.y ?? 0), at(ends[1]?.x ?? 0, ends[1]?.y ?? 0)];
    diagram.lines.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y });
    const label = (p.y < q.y ? p : q);
    diagram.labels.push({ x: Math.min(label.x + 4, 265), y: Math.max(label.y + 12, 24), text: `${lpLinearText(a, b)} = ${c}` });
  });
  const dot = at(best.x, best.y);
  diagram.circles.push({ x: dot.x, y: dot.y, radius: 4 });
  diagram.labels.push({ x: dot.x + 6, y: dot.y - 6, text: `(${best.x}, ${best.y})` });
  return diagram;
}

export function s3cDiagram(task: MathTask, showAnswer: boolean): TeachingDiagram | null {
  switch (task.skill) {
    case 'triangle-rule': return triangle(task, showAnswer);
    case 'venn-probability': return showAnswer ? venn(task) : null;
    case 'lp-optimum': return showAnswer ? region(task) : null;
    default: return null;
  }
}
