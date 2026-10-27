import * as React from 'react';
import { G, Path, Rect, Line, Svg, Text, View, Defs, ClipPath } from '@react-pdf/renderer';
import { mathjax } from '@mathjax/src/js/mathjax.js';
import { TeX } from '@mathjax/src/js/input/tex.js';
import { SVG } from '@mathjax/src/js/output/svg.js';
import { liteAdaptor } from '@mathjax/src/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from '@mathjax/src/js/handlers/html.js';
import type { LiteElement } from '@mathjax/src/js/adaptors/lite/Element.js';
import { printable } from './diagrams.tsx';
import '@mathjax/src/js/input/tex/base/BaseConfiguration.js';
import '@mathjax/src/js/input/tex/ams/AmsConfiguration.js';
import '@mathjax/src/js/util/asyncLoad/esm.js';
import { mathTextParts, type MathPart } from '@somapath/shared';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
type MathSvg = { viewBox: string; width: number; height: number; element: React.ReactNode; definitions: React.ReactNode[] };
export type PdfMath = ReadonlyMap<string, MathSvg>;
let nextClipId = 0;

function svgElement(node: LiteElement, key: number, definitions: React.ReactNode[]): React.ReactNode {
  const attribute = (name: string) => String(adaptor.getAttribute(node, name) ?? '');
  const transform = attribute('transform') || 'translate(0,0)';
  switch (adaptor.kind(node)) {
    case 'svg': {
      const box = attribute('viewBox').split(/\s+/).map(Number);
      const [minX, minY, boxWidth, boxHeight] = box;
      const width = Number(attribute('width')); const height = Number(attribute('height'));
      if (minX === undefined || minY === undefined || !boxWidth || !boxHeight || !width || !height) throw new Error('Invalid nested math viewport.');
      const scale = Math.min(width / boxWidth, height / boxHeight);
      const x = Number(attribute('x')); const y = Number(attribute('y'));
      const id = `math-clip-${nextClipId++}`;
      definitions.push(<ClipPath key={id} id={id}><Rect x={0} y={0} width={width} height={height} /></ClipPath>);
      return <G key={key} transform={`translate(${x},${y})`}>
        <G clipPath={`url(#${id})`}><G transform={`translate(${(width - boxWidth * scale) / 2},${(height - boxHeight * scale) / 2}) scale(${scale}) translate(${-minX},${-minY})`}>
          {adaptor.childNodes(node).map((child, index) => svgElement(child as LiteElement, index, definitions))}
        </G></G>
      </G>;
    }
    case 'g': return <G key={key} transform={transform}>{adaptor.childNodes(node).map((child, index) => svgElement(child as LiteElement, index, definitions))}</G>;
    case 'path': return <Path key={key} d={attribute('d')} transform={transform} fill="black" />;
    case 'rect': return <Rect key={key} x={Number(attribute('x'))} y={Number(attribute('y'))} width={Number(attribute('width'))} height={Number(attribute('height'))} transform={transform} fill="black" />;
    case 'line': return <Line key={key} x1={Number(attribute('x1'))} y1={Number(attribute('y1'))} x2={Number(attribute('x2'))} y2={Number(attribute('y2'))} stroke="black" />;
    default: throw new Error(`Unsupported generated math vector element: ${adaptor.kind(node)}.`);
  }
}

/** Only app-generated, escaped notation reaches MathJax. Font paths load locally. */
export async function preparePdfMath(texts: readonly string[]): Promise<PdfMath> {
  const output = new SVG({ fontCache: 'none' });
  const document = mathjax.document('', { InputJax: new TeX({ packages: ['base', 'ams'], formatError: (_jax: unknown, error: Error) => { throw error; } }), OutputJax: output });
  const expressions = new Set(texts.flatMap((text) => text.split('\n').flatMap(mathTextParts).flatMap((part) => part.kind === 'math' ? [part.latex] : [])));
  const result = new Map<string, MathSvg>();
  try {
    for (const latex of expressions) {
      const container = await document.convertPromise(latex, { display: true });
      const svg = adaptor.childNodes(container).find((node) => adaptor.kind(node) === 'svg') as LiteElement | undefined;
      if (!svg) throw new Error('Math vector missing.');
      const viewBox = String(adaptor.getAttribute(svg, 'viewBox'));
      const dimensions = viewBox.split(/\s+/).map(Number);
      const width = dimensions[2]; const height = dimensions[3];
      if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) throw new Error('Invalid math vector dimensions.');
      const definitions: React.ReactNode[] = [];
      const element = adaptor.childNodes(svg).map((node, index) => svgElement(node as LiteElement, index, definitions));
      result.set(latex, { viewBox, width, height, element, definitions });
    }
  } finally { document.done(); }
  return result;
}

function PdfMathPart({ part, math, size }: { part: MathPart; math: PdfMath; size: number }) {
  if (part.kind === 'text') return <Text style={{ fontSize: size, maxWidth: 510, marginLeft: /^\s/.test(part.plain) ? size * 0.28 : 0, marginRight: /\s$/.test(part.plain) ? size * 0.28 : 0 }}>{part.plain.trim().replace(/→/g, 'becomes').replace(/−/g, '-')}</Text>;
  const svg = math.get(part.latex);
  if (!svg) throw new Error('Math vector was not prepared.');
  // TeX glyphs look larger and heavier than Helvetica at the same size; 0.9 keeps lines even.
  const scale = Math.min(size * 0.9 / 1000, 510 / svg.width);
  return <Svg width={svg.width * scale} height={svg.height * scale} viewBox={svg.viewBox} style={{ marginHorizontal: size * 0.25 }}><Defs>{svg.definitions}</Defs><G fill="black" stroke="black" strokeWidth={0}>{svg.element}</G></Svg>;
}

/** Only fractions, powers and base subscripts need typesetting; other lines read better as plain text. */
function needsTypesetting(parts: readonly MathPart[]): boolean {
  // Helvetica has no √, ∪, ∩, ≤, ≥ or π, so lines using them are typeset too.
  return parts.some((part) => part.kind === 'math' && /\\begin|\\frac|\^|_\{|\\sqrt|\\cup|\\cap|\\le|\\ge|\\lt|\\gt|\\pi|'/.test(part.latex));
}

export function PdfMathText({ text, math, size = 11 }: { text: string; math: PdfMath; size?: number }) {
  return <View>{text.split('\n').map((line, index) => {
    const parts = mathTextParts(line);
    if (!needsTypesetting(parts)) return <Text key={index} style={{ fontSize: size, lineHeight: 1.5, marginBottom: 3 }}>{printable(line)}</Text>;
    return <View key={index} wrap={false} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: size * 1.8, marginBottom: 6 }}>
      {parts.map((part, partIndex) => <PdfMathPart key={partIndex} part={part} math={math} size={size} />)}
    </View>;
  })}</View>;
}
