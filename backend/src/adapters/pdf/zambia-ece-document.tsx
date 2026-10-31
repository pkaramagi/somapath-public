import { SchoolHeading, LearnerDetails } from './school-heading.tsx';
import type { PrintBranding } from '@somapath/shared';
import { isOpenMuseModel } from '@somapath/shared';
import { PageNumber } from './page-number.tsx';
import {
  Circle,
  Document,
  Ellipse,
  Image,
  G,
  Page,
  Path,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';
import * as React from 'react';
import {
  OPENMOJI_CREDIT,
  usesOpenMoji,
  ZAMBIA_ECE_NUMERAL_TRACES,
  ZAMBIA_ECE_PATTERN_TRACES,
  ZAMBIA_ECE_SHAPE_TRACES,
  ZAMBIA_ECE_CIRCLE_RULES,
  ZAMBIA_ECE_OBJECT_ICONS,
  hasPictureSheet,
  sheetObjectKeys,
  type ZambiaSheetObjectPicture,
  type ZambiaEceColourShape,
  type ZambiaEceIconShape,
  type ZambiaEcePracticePage,
  type ZambiaRowPicture,
  type ZambiaEceTask,
  type ZambiaEceObjectIconKey,
  type ZambiaEcePack,
  type ZambiaEceExportPart,
  type ZambiaEceTraceNumeral,
} from '@somapath/shared';

const PrintBrandingContext = React.createContext<PrintBranding | undefined>(undefined);
function PackSchoolHeading({ teacher = false }: { teacher?: boolean }) {
  return <SchoolHeading branding={React.useContext(PrintBrandingContext)} teacher={teacher} />;
}
function PackLearnerDetails() {
  return React.useContext(PrintBrandingContext) ? <LearnerDetails compact /> : null;
}

export interface ZambiaEcePdfInput {
  pack: ZambiaEcePack;
  part: ZambiaEceExportPart;
  reviewed: boolean;
  /** OpenMoji pictures in colour. Off by default: black outlines photocopy well and can be coloured in. */
  colour?: boolean;
  branding?: PrintBranding | undefined;
}

export interface ZambiaEcePdfRenderer {
  render(input: ZambiaEcePdfInput): Promise<Buffer>;
}

const INK = '#17212B';
const MUTED = '#52616B';
const ACCENT = '#1F6B57';
const PALE = '#EDF5F1';
const BORDER = '#87949B';
const POINTS_PER_MM = 72 / 25.4;
const LEARNER_OBJECT_ICON_SIZE = 84;
/** Clear space between neighbouring pictures, so a child can point to and count each one. */
const PICTURE_GAP = 16;
/** Width a counting group may use beside the numbers to circle, and a Circle row beside its row number. */
const COUNT_GROUP_WIDTH = 420;
const CIRCLE_ROW_WIDTH = 430;
const TRACE_GLYPH_WIDTH = 92;
const TRACE_GLYPH_HEIGHT = 112;

export const ZAMBIA_ECE_LEARNER_MEASUREMENTS = {
  orangeBodyMm: (44 / 64 * LEARNER_OBJECT_ICON_SIZE) / POINTS_PER_MM,
  traceBoxWidthMm: (62 / 64 * TRACE_GLYPH_WIDTH) / POINTS_PER_MM,
  traceBoxHeightMm: (70 / 72 * TRACE_GLYPH_HEIGHT) / POINTS_PER_MM,
} as const;

const styles = StyleSheet.create({
  page: { padding: 34, paddingBottom: 48, fontFamily: 'Helvetica', fontSize: 9.5, lineHeight: 1.35, color: INK },
  learnerPage: { padding: 32, paddingBottom: 46, fontFamily: 'Helvetica', color: INK },
  pageLandscape: { padding: 28, paddingBottom: 42, fontFamily: 'Helvetica', fontSize: 8.5, lineHeight: 1.25, color: INK },
  eyebrow: { fontSize: 8, color: ACCENT, fontFamily: 'Helvetica-Bold', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: 20, lineHeight: 1.15, fontFamily: 'Helvetica-Bold', marginBottom: 7 },
  subtitle: { fontSize: 10, color: MUTED, marginBottom: 10 },
  heading: { fontSize: 12, lineHeight: 1.2, fontFamily: 'Helvetica-Bold', marginTop: 8, marginBottom: 4, color: ACCENT },
  smallHeading: { fontSize: 9.5, fontFamily: 'Helvetica-Bold', marginTop: 5, marginBottom: 2 },
  source: { backgroundColor: PALE, borderLeftWidth: 3, borderLeftColor: ACCENT, padding: 7, marginBottom: 8, fontSize: 8.5 },
  twoColumns: { flexDirection: 'row', gap: 12 },
  column: { flex: 1 },
  listItem: { flexDirection: 'row', marginBottom: 2 },
  listBullet: { width: 13, fontFamily: 'Helvetica-Bold' },
  listText: { flex: 1 },
  box: { borderWidth: 0.8, borderColor: BORDER, borderRadius: 4, padding: 7, marginTop: 6 },
  story: { borderWidth: 0.8, borderColor: ACCENT, backgroundColor: PALE, borderRadius: 4, padding: 8, marginTop: 5 },
  provenance: { fontSize: 7.5, color: MUTED, marginTop: 3 },
  footer: { position: 'absolute', bottom: 18, left: 34, right: 34, borderTopWidth: 0.7, borderTopColor: BORDER, paddingTop: 4, fontSize: 7.2, color: MUTED },
  band: { borderWidth: 1, borderColor: INK, borderRadius: 6, padding: 12, marginBottom: 12 },
  bandTitle: { fontSize: 20, fontFamily: 'Helvetica-Bold', marginBottom: 5 },
  countRow: { flexDirection: 'row', alignItems: 'center', minHeight: 132, borderTopWidth: 0.7, borderTopColor: BORDER, paddingVertical: 7 },
  pictureGroup: { flex: 1, height: 86, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  choices: { width: 72, minHeight: 116, borderLeftWidth: 1, borderLeftColor: BORDER, paddingLeft: 8, alignItems: 'center', justifyContent: 'space-around' },
  choice: { width: 45, height: 45, borderWidth: 1.5, borderColor: INK, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  plainChoice: { width: 58, height: 36, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 30, fontFamily: 'Helvetica-Bold' },
  tokenText: { fontSize: 22, fontFamily: 'Helvetica-Bold' },
  smallChoice: { width: 40, height: 40, borderWidth: 1.5, borderColor: INK, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  smallTokenText: { fontSize: 18, fontFamily: 'Helvetica-Bold' },
  operator: { fontSize: 34, fontFamily: 'Helvetica-Bold', marginHorizontal: 6 },
  matchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingVertical: 3 },
  matchSide: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  patternRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 112, borderTopWidth: 0.7, borderTopColor: BORDER, paddingVertical: 6 },
  letter: { fontSize: 56, fontFamily: 'Helvetica-Bold' },
  traceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', minHeight: 155, borderTopWidth: 0.7, borderTopColor: BORDER, paddingVertical: 8 },
  numeralModel: { fontSize: 54, fontFamily: 'Helvetica-Bold', width: 48, textAlign: 'center' },
  table: { borderWidth: 0.7, borderColor: INK, marginTop: 7 },
  tableRow: { flexDirection: 'row', minHeight: 24, borderTopWidth: 0.5, borderTopColor: BORDER },
  tableHead: { flexDirection: 'row', minHeight: 42, backgroundColor: PALE },
  learnerCell: { width: 95, borderRightWidth: 0.5, borderRightColor: BORDER, padding: 4 },
  indicatorCell: { flex: 1, borderRightWidth: 0.5, borderRightColor: BORDER, padding: 4, textAlign: 'center' },
  notesCell: { width: 100, padding: 4 },
  checkLevel: { fontSize: 7.5, color: MUTED, textAlign: 'center', paddingTop: 4 },
  feedbackLine: { height: 32, borderBottomWidth: 0.8, borderBottomColor: INK, marginBottom: 7 },
  paperFields: { flexDirection: 'row', gap: 18, marginTop: 14 },
  paperField: { flex: 1, borderBottomWidth: 0.8, borderBottomColor: INK, paddingBottom: 3 },
});

function printable(text: string): string {
  return text.replace(/[−‑–—]/g, '-').replace(/…/g, '...');
}

function BulletList({ items, numbered = false }: { items: readonly string[]; numbered?: boolean }) {
  return <View>{items.map((item, index) => <View key={`${index}-${item}`} style={styles.listItem} wrap={false}>
    <Text style={styles.listBullet}>{numbered ? `${index + 1}.` : '•'}</Text><Text style={styles.listText}>{printable(item)}</Text>
  </View>)}</View>;
}

/** Whether pictures print in colour; the colouring-in scene turns it off for its own pictures. */
const ColourPrint = React.createContext(false);
const SheetObjectPictures = React.createContext<readonly ZambiaSheetObjectPicture[]>([]);
function SheetPictures({ pack, children }: { pack: ZambiaEcePack; children: React.ReactNode }) {
  const colour = React.useContext(ColourPrint);
  return <SheetObjectPictures.Provider value={(pack.learnerSheet.objectPictures ?? []).filter((picture) => (picture.colour === true) === colour)}>{children}</SheetObjectPictures.Provider>;
}

function IconShapes({ iconKey, strokeWidth = 3, transform }: { iconKey: ZambiaEceObjectIconKey; strokeWidth?: number; transform?: string }) {
  const colour = React.useContext(ColourPrint);
  // Every drawing is placed in a 64 box. OpenMoji drawings (72 box) are scaled down, with the line weight
  // scaled up by the same factor, so they print as heavily as the studio's own drawings.
  const icon = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  const box = 'box' in icon ? icon.box : 64;
  const scaled = box === 64 ? transform : `${transform ?? ''} scale(${64 / box})`.trim();
  const width = strokeWidth * box / 64;
  const line = (fill?: 'ink') => ({ fill: fill === 'ink' ? INK : 'none', stroke: INK, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' } as const);
  const fills = colour && 'colourFills' in icon ? icon.colourFills as readonly ZambiaEceColourShape[] : [];
  return <G {...(scaled ? { transform: scaled } : {})}>{fills.map((shape, index) => {
    if (shape.kind === 'path') return <Path key={`fill-${index}`} d={shape.d} fill={shape.colour} />;
    if (shape.kind === 'circle') return <Circle key={`fill-${index}`} cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.colour} />;
    return <Ellipse key={`fill-${index}`} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={shape.colour} />;
  })}{(icon.shapes as readonly ZambiaEceIconShape[]).map((shape, index) => {
    if (shape.kind === 'path') return <Path key={index} d={shape.d} {...line(shape.fill)} />;
    if (shape.kind === 'circle') return <Circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} {...line(shape.fill)} />;
    if (shape.kind === 'text') return <Text key={index} x={shape.x} y={shape.y} textAnchor="middle" fill={INK} style={{ fontSize: shape.size, fontFamily: 'Helvetica-Bold' }}>{shape.value}</Text>;
    return <Ellipse key={index} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...line(shape.fill)} />;
  })}</G>;
}

export function ObjectIcon({ iconKey, size = LEARNER_OBJECT_ICON_SIZE }: { iconKey: ZambiaEceObjectIconKey; size?: number }) {
  const picture = React.useContext(SheetObjectPictures).find((picture) => picture.iconKey === iconKey);
  // Muse is credited once per page (see SheetPictureCredit), not on every picture.
  if (picture) return <Image src={`data:image/png;base64,${picture.data}`} style={{ width: size, height: size, objectFit: 'contain' }} />;
  return <Svg width={size} height={size} viewBox="0 0 64 64" aria-label={iconKey}><IconShapes iconKey={iconKey} /></Svg>;
}

const SCENE_ROOF_SCALLOPS = Array.from({ length: 10 }, (_, index) => `Q ${131 + index * 26} 114 ${144 + index * 26} 100`).join(' ');

/**
 * A market stall with a basket and `count` of the counting object on its table, a tree and the sun.
 * Drawn in outline for colouring. People are not drawn. The object count comes from checked data.
 */
export function MarketScene({ iconKey, count, width }: { iconKey: ZambiaEceObjectIconKey; count: number; width: number }) {
  const ink = { fill: 'none', stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const placed = (x: number, y: number, size: number) => `translate(${x} ${y}) scale(${size / 64})`;
  const objectSize = 34;
  const spacing = 32;
  // The scene is for colouring in, so it stays in outline even when the pack prints in colour.
  return <ColourPrint.Provider value={false}><Svg width={width} height={width * 0.65} viewBox="0 0 400 260" aria-label={`market stall with ${count} ${ZAMBIA_ECE_OBJECT_ICONS[iconKey].plural}`}>
    <Path d="M 6 236 L 394 236" {...ink} />
    <IconShapes iconKey="sun-outline" transform={placed(322, 6, 64)} strokeWidth={2.4 * 64 / 64} />
    <IconShapes iconKey="tree-outline" transform={placed(6, 92, 146)} strokeWidth={2.4 * 64 / 146} />
    <Path d={`M 140 70 L 370 70 L 386 100 L 124 100 Z`} {...ink} />
    <Path d={`M 131 100 ${SCENE_ROOF_SCALLOPS}`} {...ink} />
    <Path d="M 145 100 L 145 236 M 365 100 L 365 236" {...ink} />
    <Path d="M 134 176 L 376 176 L 376 188 L 134 188 Z" {...ink} />
    <Path d="M 152 188 L 152 236 M 358 188 L 358 236" {...ink} />
    <IconShapes iconKey="basket-outline" transform={placed(150, 128, 46)} strokeWidth={2.4 * 64 / 46} />
    {Array.from({ length: count }, (_, index) => <IconShapes key={index} iconKey={iconKey}
      transform={placed(200 + index * spacing, 176 - objectSize, objectSize)} strokeWidth={2.4 * 64 / objectSize} />)}
  </Svg></ColourPrint.Provider>;
}

function TraceGlyph({ numeral }: { numeral: number }) {
  const glyph = ZAMBIA_ECE_NUMERAL_TRACES[numeral as ZambiaEceTraceNumeral];
  return <Svg width={TRACE_GLYPH_WIDTH} height={TRACE_GLYPH_HEIGHT} viewBox="0 0 64 72">
    <Rect x={1} y={1} width={62} height={70} rx={4} fill="none" stroke={BORDER} strokeWidth={1.5} />
    <Path d={glyph.path} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="2 2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={glyph.start.x} cy={glyph.start.y} r={3.2} fill={ACCENT} />
  </Svg>;
}

function PackOrigin({ pack }: { pack: ZambiaEcePack }) {
  // Pictures drawn after the pack was written change who made them; say so for the print version in use.
  const colour = React.useContext(ColourPrint);
  const drawn = [...(pack.learnerSheet.rowPictures ?? []), ...(pack.learnerSheet.objectPictures ?? [])].some((picture) => (picture.colour === true) === colour);
  const label = drawn ? pack.scene.statusLabel.replace('Prepared scene and pictures', 'Prepared scene; Muse Image drew pictures') : pack.scene.statusLabel;
  return <Text>{pack.provider === 'mock' ? 'Demo pack: prepared content' : label}{isOpenMuseModel(pack.model) ? ' | open Muse model on Baseten' : ''}</Text>;
}

function TeacherFooter({ pack, reviewed }: Pick<ZambiaEcePdfInput, 'pack' | 'reviewed'>) {
  const authoredText = [pack.teacherCard.readAloud, ...pack.teacherCard.spokenPrompts];
  const allMuse = pack.scene.origin === 'muse' && authoredText.every((text) => text.origin === 'muse');
  const anyMuse = pack.scene.origin === 'muse' || authoredText.some((text) => text.origin === 'muse');
  const reason = pack.scene.rejectedMuseReason ?? authoredText.find((text) => text.rejectedMuseReason)?.rejectedMuseReason;
  const originLabel = pack.provider === 'mock' ? 'Demo content'
    : allMuse ? 'Scene and wording by Muse'
      : anyMuse ? `Mixed Muse and prepared content${reason ? `: ${reason}` : ''}`
        : `Prepared content — Muse not used${reason ? `: ${reason}` : ''}`;
  return <><PageNumber right /><View fixed style={styles.footer}>
    <Text>{[pack.id, 'Teacher activity card', reviewed ? 'Reviewed by the teacher' : 'Draft for teacher review'].join(' | ')}</Text>
    <Text>{printable(originLabel)} | Not an official assessment. Exact syllabus wording is provisional for the hackathon demo.</Text>
    <PackOrigin pack={pack} /><PictureCredit pack={pack} />
  </View></>;
}

/** CC BY-SA 4.0 asks for credit wherever OpenMoji drawings are printed. */
function PictureCredit({ pack }: { pack: ZambiaEcePack }) {
  return usesOpenMoji(pack) ? <Text>{OPENMOJI_CREDIT}</Text> : null;
}

function QuietFooter({ pack, label, notice, landscape = false }: { pack: ZambiaEcePack; label: string; notice?: string | undefined; landscape?: boolean }) {
  return <><PageNumber landscape={landscape} right /><View fixed style={styles.footer}><Text>SomaPath Zambia ECE | {printable(pack.context.ageBand)} | {label}{notice ? ' | ' + notice : ''}</Text><PackOrigin pack={pack} /><PictureCredit pack={pack} /></View></>;
}

function LearnerFooter({ pack, label = 'Learner picture sheet' }: { pack: ZambiaEcePack; label?: string }) {
  return <><PageNumber right /><View fixed style={styles.footer}><Text>{pack.id} | {label}</Text><PackOrigin pack={pack} /><PictureCredit pack={pack} /></View></>;
}

export function ZambiaEceTeacherCardPage({ pack, reviewed }: Pick<ZambiaEcePdfInput, 'pack' | 'reviewed'>) {
  const rowRules = circleRowInstructions(pack);
  const promptLabels = [...new Set(pack.teacherCard.spokenPrompts.map((prompt) => prompt.statusLabel))];
  const promptGroups = promptLabels.map((label) => ({
    label,
    numbers: pack.teacherCard.spokenPrompts.flatMap((prompt, index) => prompt.statusLabel === label ? [index + 1] : []),
  }));
  return <Page size="A4" style={styles.page}>
    <TeacherFooter pack={pack} reviewed={reviewed} /><PackSchoolHeading teacher />
    <Text style={styles.eyebrow}>Zambia ECE | Section {pack.context.section} | {pack.context.level}, {printable(pack.context.ageBand)}</Text>
    <Text style={styles.title}>{printable(pack.teacherCard.title)}</Text>
    <Text style={styles.subtitle}>{pack.context.learningArea} | {pack.context.topicCode} {pack.context.topicName} | {pack.context.subTopicCode} {pack.context.subTopicName}</Text>
    <Text style={styles.provenance}>Scene: {printable(pack.scene.statusLabel)}</Text>
    <View style={styles.source}>
      <Text><Text style={{ fontFamily: 'Helvetica-Bold' }}>Specific competence {pack.context.printedCode}: </Text>{pack.context.exactCompetence}</Text>
      <Text><Text style={{ fontFamily: 'Helvetica-Bold' }}>Syllabus expected standard: </Text>{pack.context.exactExpectedStandard}</Text>
      <Text>Source: {pack.context.sourceTitle} ({pack.context.sourceYear}), printed pages {pack.context.sourcePrintedPages.join('-')}</Text>
      <Text style={{ marginTop: 3 }}>{printable(pack.focus.limitations.join(' '))}</Text>
    </View>
    <Text style={styles.smallHeading}>Purpose</Text><Text>{printable(pack.teacherCard.purpose)}</Text>
    <View style={styles.twoColumns}>
      <View style={styles.column}><Text style={styles.heading}>Materials</Text><BulletList items={pack.teacherCard.materials.map((item) => item.text)} />
        <Text style={styles.heading}>Preparation</Text><BulletList items={pack.teacherCard.preparation} numbered />
        <Text style={styles.heading}>Safety and access</Text><BulletList items={[...pack.teacherCard.safetyNotes, ...pack.teacherCard.accessibilityAlternatives]} />
      </View>
      <View style={styles.column}><Text style={styles.heading}>Steps</Text><BulletList items={pack.teacherCard.steps} numbered /></View>
    </View>
    <View style={styles.story} wrap={false}>
      <Text style={styles.smallHeading}>Read aloud</Text><Text>{printable(pack.teacherCard.readAloud.text)}</Text>
      <Text style={styles.provenance}>{printable(pack.teacherCard.readAloud.statusLabel)}</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={styles.heading}>What to say</Text>
        <BulletList items={pack.teacherCard.spokenPrompts.map((prompt) => prompt.text)} numbered />
        {promptLabels.length === 1
          ? <Text style={styles.provenance}>Spoken prompts: {printable(promptLabels[0]!)}</Text>
          : <View>{promptGroups.map((group) => <Text key={group.label} style={styles.provenance}>Spoken {group.numbers.length === 1 ? 'prompt' : 'prompts'} {group.numbers.join(', ')}: {printable(group.label)}</Text>)}</View>}
      </View>
      {pack.parentTakeHome.colouring
        ? <View style={{ marginTop: 8 }}><MarketScene iconKey={pack.parentTakeHome.colouring.iconKey} count={pack.parentTakeHome.colouring.count} width={140} /></View>
        : rowRules.length > 0 && <View style={[styles.box, { flex: 1, marginTop: 8 }]}><Text style={styles.smallHeading}>Say the rule for each row</Text><BulletList items={rowRules} /></View>}
    </View>
    {pack.parentTakeHome.colouring && rowRules.length > 0 && <View style={styles.box} wrap={false}>
      <Text style={styles.smallHeading}>Say the rule for each row of the picture sheet</Text><BulletList items={rowRules} />
    </View>}
    <View style={styles.box} wrap={false}><Text style={styles.smallHeading}>How this links to the competence</Text><Text>{printable(pack.teacherCard.competenceLink)}</Text></View>
  </Page>;
}

/** Up to five pictures in one row; larger groups in rows of five, like a ten-frame, so each stays countable. */
function PictureGroup({ iconKey, count }: { iconKey: ZambiaEceObjectIconKey; count: number }) {
  const rows = Array.from({ length: Math.ceil(count / 5) }, (_, row) => Math.min(5, count - row * 5));
  const perRow = Math.min(5, count);
  // Shrink only as much as the gaps need: five pictures and four gaps must fit beside the numbers.
  const size = Math.min(rows.length > 1 ? 58 : LEARNER_OBJECT_ICON_SIZE, Math.floor((COUNT_GROUP_WIDTH - (perRow - 1) * PICTURE_GAP) / perRow));
  // This sits inside a column wrapper. The horizontal groups' flex: 1 would collapse its height
  // there, leaving the SVGs to overflow below the counting row instead of centring within it.
  return <View style={{ height: rows.length * size + (rows.length - 1) * 6 + 4, gap: 6, flexShrink: 0, flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center' }}>
    {rows.map((length, row) => <View key={row} style={{ flexDirection: 'row', gap: PICTURE_GAP }}>{Array.from({ length }, (_, index) => <ObjectIcon key={index} iconKey={iconKey} size={size} />)}</View>)}
  </View>;
}

/** A counting row Muse Image drew and SAM 3.1 counted, at the height of the reviewed drawings it replaces. */
function DrawnRow({ picture }: { picture: ZambiaRowPicture }) {
  const height = LEARNER_OBJECT_ICON_SIZE;
  const width = Math.min(380, Math.round(height * picture.width / picture.height));
  return <Image src={`data:image/png;base64,${picture.data}`} style={{ width, height, objectFit: 'contain' }} />;
}

function CountBand({ task, rowPictures = [] }: { task: Extract<ZambiaEcePack['learnerSheet']['tasks'][number], { kind: 'count-and-circle' }>; rowPictures?: readonly ZambiaRowPicture[] }) {
  return <View style={styles.band} wrap={false}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    {task.groups.map((group) => <View key={group.sceneGroupId} style={styles.countRow} wrap={false}>
      {(() => {
        const drawn = rowPictures.find((row) => row.taskId === task.id && row.groupId === group.sceneGroupId && row.requiredCount === group.shownCount);
        // The picture takes the row's width, so the numbers to circle always sit at the right edge.
        return <View style={{ flex: 1 }}>{drawn ? <DrawnRow picture={drawn} /> : <PictureGroup iconKey={group.iconKey} count={group.shownCount} />}</View>;
      })()}
      <View style={styles.choices}>{group.choices.map((choice) => <View key={choice} style={styles.plainChoice}><Text style={styles.choiceText}>{choice}</Text></View>)}</View>
    </View>)}
  </View>;
}

function TraceBand({ task }: { task: Extract<ZambiaEcePack['learnerSheet']['tasks'][number], { kind: 'trace-number' }> }) {
  const branded = Boolean(React.useContext(PrintBrandingContext));
  return <View style={styles.band} wrap={false}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    <View style={[styles.traceRow, ...(branded ? [{ minHeight: 120, paddingVertical: 4 }] : [])]} wrap={false}>
      {task.numerals.map((numeral) => <View key={numeral} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={styles.numeralModel}>{numeral}</Text><TraceGlyph numeral={numeral} />
      </View>)}
    </View>
  </View>;
}

type LearnerTask = ZambiaEcePack['learnerSheet']['tasks'][number];
const OPERATION_ICON_SIZE = 62;

function Choices({ values }: { values: readonly number[] }) {
  return <View style={styles.choices}>{values.map((choice) => <View key={choice} style={styles.plainChoice}><Text style={styles.choiceText}>{choice}</Text></View>)}</View>;
}

/** A pictured object with a cross over it: one that is taken away. */
function CrossedIcon({ iconKey, size }: { iconKey: ZambiaEceObjectIconKey; size: number }) {
  return <View style={{ width: size, height: size, position: 'relative' }}><ObjectIcon iconKey={iconKey} size={size} /><Svg width={size} height={size} viewBox="0 0 64 64" style={{ position: 'absolute', left: 0, top: 0 }}>
    <Path d="M 8 8 L 56 56 M 56 8 L 8 56" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
  </Svg></View>;
}

function OperationBand({ task }: { task: Extract<LearnerTask, { kind: 'picture-operation' }> }) {
  const icons = (iconKey: ZambiaEceObjectIconKey, count: number) => Array.from({ length: count }, (_, index) => <ObjectIcon key={index} iconKey={iconKey} size={OPERATION_ICON_SIZE} />);
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    {task.rows.map((row) => <View key={row.id} style={styles.countRow} wrap={false}>
      <View style={[styles.pictureGroup, { alignItems: 'center' }]}>
        {row.operation === 'add'
          ? <>{icons(row.iconKey, row.startCount)}<Text style={styles.operator}>+</Text>{icons(row.iconKey, row.changeCount)}</>
          : <>{icons(row.iconKey, row.startCount - row.changeCount)}{Array.from({ length: row.changeCount }, (_, index) => <CrossedIcon key={index} iconKey={row.iconKey} size={OPERATION_ICON_SIZE} />)}</>}
      </View>
      <Choices values={row.choices} />
    </View>)}
  </View>;
}

function MatchBand({ task }: { task: Extract<LearnerTask, { kind: 'match-left-to-right' }> }) {
  const rightPairs = task.rightOrder.map((id) => task.pairs.find((pair) => pair.pairId === id)!);
  const dot = <Svg width={12} height={12} viewBox="0 0 12 12"><Circle cx={6} cy={6} r={4.5} fill={INK} /></Svg>;
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    <View style={{ borderTopWidth: 0.7, borderTopColor: BORDER, paddingTop: 6 }}>
      {task.pairs.map((pair, index) => {
        const right = rightPairs[index]!;
        return <View key={pair.pairId} style={styles.matchRow} wrap={false}>
          <View style={styles.matchSide}>{'iconKey' in pair.left ? <ObjectIcon iconKey={pair.left.iconKey} size={64} /> : <Text style={styles.choiceText}>{pair.left.numeral}</Text>}{dot}</View>
          <View style={{ flex: 1 }} />
          <View style={styles.matchSide}>{dot}<View style={{ flexDirection: 'row' }}>{Array.from({ length: right.right.shownCount }, (_, item) => <ObjectIcon key={item} iconKey={right.right.iconKey} size={right.right.shownCount > 3 ? 40 : 64} />)}</View></View>
        </View>;
      })}
    </View>
  </View>;
}

function TraceShapeBand({ task }: { task: Extract<LearnerTask, { kind: 'trace-shape' }> }) {
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    <View style={styles.traceRow} wrap={false}>
      {task.shapes.map((shape) => {
        const trace = ZAMBIA_ECE_SHAPE_TRACES[shape];
        return <View key={shape} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <ObjectIcon iconKey={trace.model} size={56} />
          <Svg width={TRACE_GLYPH_WIDTH} height={TRACE_GLYPH_HEIGHT} viewBox="0 0 64 72">
            <Rect x={1} y={1} width={62} height={70} rx={4} fill="none" stroke={BORDER} strokeWidth={1.5} />
            <Path d={trace.path} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="2 2" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={trace.start.x} cy={trace.start.y} r={3.2} fill={ACCENT} />
          </Svg>
        </View>;
      })}
    </View>
  </View>;
}

function TracePatternBand({ task }: { task: Extract<LearnerTask, { kind: 'trace-pattern' }> }) {
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    {task.rows.map((row, index) => {
      const trace = ZAMBIA_ECE_PATTERN_TRACES[row.pattern];
      const width = row.fromIcon || row.toIcon ? 330 : 450;
      const box = 'viewBox' in trace ? trace.viewBox : { y: 0, height: 64 };
      return <View key={index} style={[styles.patternRow, { minHeight: Math.max(70, width * box.height / 200 + 14) }]} wrap={false}>
        {row.fromIcon && <ObjectIcon iconKey={row.fromIcon} size={56} />}
        <Svg width={width} height={width * box.height / 200} viewBox={`0 ${box.y} 200 ${box.height}`}>
          <Path d={trace.path} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="2 2" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={trace.start.x} cy={trace.start.y} r={3.4} fill={ACCENT} />
        </Svg>
        {row.toIcon && <ObjectIcon iconKey={row.toIcon} size={56} />}
      </View>;
    })}
  </View>;
}

/** Numbered rows so the teacher can say each row's rule ("Row 1: circle the living things"). */
function CircleBand({ task }: { task: Extract<LearnerTask, { kind: 'circle-pictures' }> }) {
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    {task.rows.map((row, index) => {
      const sizes = row.pictures.map((picture) => picture.size === 'small' ? 44 : picture.size === 'big' ? 104 : 80);
      // Keep a clear gap between and around the pictures; scale them all alike so big still looks bigger than small.
      const needed = sizes.reduce((sum, size) => sum + size, 0) + (sizes.length + 1) * PICTURE_GAP;
      const scale = Math.min(1, CIRCLE_ROW_WIDTH / needed);
      return <View key={row.id} style={styles.countRow} wrap={false}>
        <View style={{ width: 56, alignItems: 'center' }}><Text style={styles.choiceText}>{index + 1}</Text></View>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', columnGap: PICTURE_GAP, paddingHorizontal: PICTURE_GAP / 2, borderLeftWidth: 1, borderLeftColor: BORDER }}>
          {row.pictures.map((picture, pictureIndex) => <ObjectIcon key={pictureIndex} iconKey={picture.iconKey} size={Math.floor((sizes[pictureIndex] ?? 80) * scale)} />)}
        </View>
      </View>;
    })}
  </View>;
}

/** What the teacher says for each circle-the-pictures row, in sheet order. */
export function circleRowInstructions(pack: ZambiaEcePack): string[] {
  return pack.learnerSheet.tasks.flatMap((task) => task.kind === 'circle-pictures'
    ? task.rows.map((row, index) => `Row ${index + 1}: ${ZAMBIA_ECE_CIRCLE_RULES[row.rule].say}`) : []);
}

function SoundBand({ task }: { task: Extract<LearnerTask, { kind: 'initial-sound' }> }) {
  return <View style={styles.band}>
    <Text style={styles.bandTitle}>{task.actionWords.join('  •  ')}</Text>
    {task.rows.map((row) => <View key={row.id} style={styles.countRow} wrap={false}>
      <View style={{ width: 90, alignItems: 'center' }}><Text style={styles.letter}>{row.letter}</Text></View>
      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around', borderLeftWidth: 1, borderLeftColor: BORDER }}>
        {row.pictures.map((key) => <ObjectIcon key={key} iconKey={key} size={80} />)}
      </View>
    </View>)}
  </View>;
}

/** What the adult says for a practice page's rows: the rule and the picture names, since the teacher card names only the main sheet. */
function practiceNames(task: ZambiaEceTask): string[] {
  const names = (keys: readonly ZambiaEceObjectIconKey[]) => keys.map((key) => ZAMBIA_ECE_OBJECT_ICONS[key].label).join(', ');
  switch (task.kind) {
    case 'initial-sound': return task.rows.map((row, index) => `Row ${index + 1}, sound ${row.letter}: ${names(row.pictures)}.`);
    case 'circle-pictures': return task.rows.map((row, index) => `Row ${index + 1}: ${ZAMBIA_ECE_CIRCLE_RULES[row.rule].say} (${names(row.pictures.map((picture) => picture.iconKey))})`);
    case 'trace-pattern': return task.rows.flatMap((row, index) => row.fromIcon && row.toIcon ? [`Row ${index + 1}: ${names([row.fromIcon])} to ${names([row.toIcon])}.`] : []);
    default: return [];
  }
}

function SheetTasks({ tasks }: { tasks: readonly ZambiaEceTask[] }) {
  return <>{tasks.map((task) => {
    if (task.kind === 'count-and-circle') return <CountBand key={task.id} task={task} />;
    if (task.kind === 'trace-number') return <TraceBand key={task.id} task={task} />;
    if (task.kind === 'picture-operation') return <OperationBand key={task.id} task={task} />;
    if (task.kind === 'match-left-to-right') return <MatchBand key={task.id} task={task} />;
    if (task.kind === 'trace-shape') return <TraceShapeBand key={task.id} task={task} />;
    if (task.kind === 'trace-pattern') return <TracePatternBand key={task.id} task={task} />;
    if (task.kind === 'circle-pictures') return <CircleBand key={task.id} task={task} />;
    return <SoundBand key={task.id} task={task} />;
  })}</>;
}

/** One practice page: the same bands as the picture sheet, and a small line for the adult with the rules and picture names. */
export function PracticeSheetPage({ pack, page, number }: { pack: ZambiaEcePack; page: ZambiaEcePracticePage; number: number }) {
  const lines = page.tasks.flatMap(practiceNames);
  return <Page size="A4" style={styles.learnerPage}><SheetPictures pack={pack}>
    <LearnerFooter pack={pack} label={page.use === 'home' ? `Take-home practice ${number}` : `Practice page ${number}`} /><PackSchoolHeading /><PackLearnerDetails />
    <SheetTasks tasks={page.tasks} />
    {lines.length > 0 && <View style={{ marginTop: 6 }} wrap={false}><Text style={{ fontSize: 8.5, color: MUTED }}>For the adult: say the rule and the picture names for each row. {lines.join(' ')}</Text></View>}
    <SheetPictureCredit tasks={page.tasks} />
  </SheetPictures></Page>;
}

/** One Muse credit for the page, covering drawn counting rows and individual pictures, plus the backup credit when icons are used. */
function SheetPictureCredit({ tasks, countingRows = false }: { tasks: readonly ZambiaEceTask[]; countingRows?: boolean }) {
  const pictures = React.useContext(SheetObjectPictures);
  const keys = sheetObjectKeys(tasks);
  const used = keys.filter((key) => pictures.some((picture) => picture.iconKey === key));
  return <>
    {(used.length > 0 || countingRows) && <Text style={{ fontSize: 7.5, color: MUTED, marginTop: 8 }}>Pictures on this page: Created by Muse Image (Meta) and checked with SAM 3.1. The app sets the counts, order and sizes; the teacher checks their appearance.</Text>}
    {keys.some((key) => !used.includes(key)) && <Text style={{ fontSize: 7.5, color: MUTED, marginTop: 4 }}>App backup pictures: SomaPath / OpenMoji, used where a Muse picture is unavailable for this print version.</Text>}
  </>;
}

export function ZambiaEceLearnerSheetPage({ pack }: Pick<ZambiaEcePdfInput, 'pack'>) {
  const colour = React.useContext(ColourPrint);
  const rowPictures = (pack.learnerSheet.rowPictures ?? []).filter((row) => (row.colour === true) === colour);
  const individualTasks = pack.learnerSheet.tasks.map((task) => task.kind === 'count-and-circle'
    ? { ...task, groups: task.groups.filter((group) => !rowPictures.some((picture) => picture.taskId === task.id && picture.groupId === group.sceneGroupId)) } : task);
  return <Page size="A4" style={styles.learnerPage}><SheetPictures pack={pack}>
    <LearnerFooter pack={pack} /><PackSchoolHeading /><PackLearnerDetails />
    {pack.learnerSheet.tasks.map((task) => {
      if (task.kind === 'count-and-circle') return <CountBand key={task.id} task={task} rowPictures={rowPictures} />;
      if (task.kind === 'trace-number') return <TraceBand key={task.id} task={task} />;
      if (task.kind === 'picture-operation') return <OperationBand key={task.id} task={task} />;
      if (task.kind === 'match-left-to-right') return <MatchBand key={task.id} task={task} />;
      if (task.kind === 'trace-shape') return <TraceShapeBand key={task.id} task={task} />;
      if (task.kind === 'trace-pattern') return <TracePatternBand key={task.id} task={task} />;
      if (task.kind === 'circle-pictures') return <CircleBand key={task.id} task={task} />;
      return <SoundBand key={task.id} task={task} />;
    })}
    <SheetPictureCredit tasks={individualTasks} countingRows={rowPictures.length > 0} />
  </SheetPictures></Page>;
}

export function ZambiaEceObservationChecklistPage({ pack }: Pick<ZambiaEcePdfInput, 'pack'>) {
  return <Page size="A4" orientation="landscape" style={styles.pageLandscape}>
    <QuietFooter pack={pack} label="Observation checklist" landscape /><PackSchoolHeading teacher />
    <Text style={styles.eyebrow}>Zambia ECE | Section {pack.context.section} | {pack.context.level}, {printable(pack.context.ageBand)}</Text>
    <Text style={[styles.title, { fontSize: 17 }]}>Observation checklist: {pack.context.exactCompetence}</Text>
    <Text><Text style={{ fontFamily: 'Helvetica-Bold' }}>Syllabus expected standard: </Text>{pack.observationChecklist.exactExpectedStandard}</Text>
    <Text style={{ marginTop: 3, color: MUTED }}>{printable(pack.observationChecklist.limitation)}</Text>
    <View style={[styles.box, { flexDirection: 'row', justifyContent: 'space-between' }]}>
      <Text><Text style={{ fontFamily: 'Helvetica-Bold' }}>SomaPath proposed observation levels (not syllabus wording): </Text>N = Not yet | H = With help | I = Independently</Text>
      <Text>Date: ____________________</Text>
    </View>
    <View style={styles.table}>
      <View style={styles.tableHead}>
        <Text style={styles.learnerCell}>Learner</Text>
        {pack.observationChecklist.indicators.map((indicator) => <Text key={indicator.key} style={styles.indicatorCell}>{printable(indicator.text)}</Text>)}
        <Text style={styles.notesCell}>Notes</Text>
      </View>
      {Array.from({ length: pack.observationChecklist.learnerRows }, (_, index) => <View key={index} style={styles.tableRow}>
        <Text style={styles.learnerCell}>{index + 1}. </Text>
        {pack.observationChecklist.indicators.map((indicator) => <Text key={indicator.key} style={styles.indicatorCell}><Text style={styles.checkLevel}>N   H   I</Text></Text>)}
        <Text style={styles.notesCell}> </Text>
      </View>)}
    </View>
    <Text style={{ marginTop: 5, fontSize: 7.5 }}>Source: {pack.context.sourceTitle} ({pack.context.sourceYear}), printed pages {pack.context.sourcePrintedPages.join('-')} | Competence {pack.context.printedCode}</Text>
  </Page>;
}

/** The pictures a learner-sheet task shows, in order. */
function taskPictures(task: ZambiaEcePack['learnerSheet']['tasks'][number]): ZambiaEceObjectIconKey[] {
  switch (task.kind) {
    case 'count-and-circle': return task.groups.map((group) => group.iconKey);
    case 'match-left-to-right': return task.pairs.flatMap((pair) => [...('iconKey' in pair.left ? [pair.left.iconKey] : []), pair.right.iconKey]);
    case 'picture-operation': return task.rows.map((row) => row.iconKey);
    case 'trace-pattern': return task.rows.flatMap((row) => [row.fromIcon, row.toIcon].filter((key): key is ZambiaEceObjectIconKey => key !== undefined));
    case 'initial-sound': return task.rows.flatMap((row) => row.pictures);
    case 'circle-pictures': return task.rows.flatMap((row) => row.pictures.map((picture) => picture.iconKey));
    default: return [];
  }
}

export function ZambiaEceParentTakeHomePage({ pack }: Pick<ZambiaEcePdfInput, 'pack'>) {
  const parent = pack.parentTakeHome;
  // The numeral strip belongs to packs that count; other packs do not print numerals for the child.
  const counting = pack.learnerSheet.tasks.some((task) => task.kind === 'count-and-circle' || task.kind === 'picture-operation' || task.kind === 'trace-number');
  const range = pack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle')?.writtenNumeralRange ?? { min: 1, max: 5 };
  const strip = counting ? Array.from({ length: range.max - range.min + 1 }, (_, index) => range.min + index) : [];
  // The stall scene suits counting packs only. Other packs take up to four pictures from the child's own sheet
  // (or the scene's objects when there is no sheet); shapes and money are not things to colour and name at home.
  const scene = counting ? parent.colouring : undefined;
  const homePictures = [...new Set([...pack.learnerSheet.tasks.flatMap(taskPictures), ...pack.scene.objects])]
    .filter((key) => !['shape', 'money'].includes(ZAMBIA_ECE_OBJECT_ICONS[key].category)).slice(0, 4);
  const sounds = pack.learnerSheet.tasks.some((task) => task.kind === 'initial-sound');
  return <Page size="A4" style={styles.page}>
    <QuietFooter pack={pack} label="Take-home assignment" notice={parent.picture?.origin === 'muse'
      ? 'Picture drawn by Muse Image (Meta) and counted by SAM 3.1'
      : parent.picture?.origin === 'prepared' ? parent.picture.reason : undefined} />
    <PackSchoolHeading /><PackLearnerDetails />
    <Text style={styles.eyebrow}>Take-home assignment · do it together with an adult</Text>
    <Text style={styles.title}>{printable(parent.title)}</Text>
    <Text style={[styles.subtitle, { fontSize: 11 }]}>{printable(parent.purpose)}</Text>
    <View style={[styles.box, { marginTop: 8 }]}><Text style={styles.heading}>You need</Text><BulletList items={parent.materials} /></View>
    <Text style={styles.heading}>Try this</Text><BulletList items={parent.steps} numbered />
    <View style={[styles.box, { backgroundColor: PALE }]}><Text style={styles.smallHeading}>Stay safe</Text><Text>{printable(parent.safetyNote)}</Text></View>
    {scene && <View style={{ alignItems: 'center', marginTop: 4 }} wrap={false}>
      <Text style={styles.heading}>Colour and count</Text>
      <Text style={{ marginBottom: 4 }}>Colour the picture together. Ask your child to touch and count the {ZAMBIA_ECE_OBJECT_ICONS[scene.iconKey].plural} on the table.</Text>
      {parent.picture?.origin === 'muse'
        ? <Image src={'data:image/png;base64,' + parent.picture.data} style={{ width: 330, height: 214.5, objectFit: 'contain' }} />
        : <MarketScene iconKey={scene.iconKey} count={scene.count} width={330} />}
    </View>}
    {/* Every take-home page has pictures: the stall scene for counting packs, otherwise the pack's own objects to colour and name. */}
    {!scene && homePictures.length > 0 && <View style={{ alignItems: 'center', marginTop: 4 }} wrap={false}>
      <Text style={styles.heading}>Colour and name</Text>
      <Text style={{ marginBottom: 6 }}>Colour each picture together. Point to each one and ask: What is this? Say the name together{sounds ? ', then its first sound' : ''}.</Text>
      <ColourPrint.Provider value={false}><View style={{ flexDirection: 'row', gap: 18 }}>{homePictures.map((key) => <View key={key} style={{ alignItems: 'center' }}>
        <ObjectIcon iconKey={key} size={homePictures.length > 3 ? 84 : 100} /><View style={{ width: 70, marginTop: 6, borderBottomWidth: 1, borderBottomColor: BORDER }} />
      </View>)}</View></ColourPrint.Provider>
    </View>}
    {strip.length > 0 && <View style={{ alignItems: 'center', marginVertical: scene ? 6 : 24 }}>
      <Text style={styles.smallHeading}>Numeral strip</Text>
      <View style={{ flexDirection: 'row', gap: strip.length > 5 ? 5 : 10 }}>{strip.map((numeral) => <View key={numeral} style={strip.length > 5 ? styles.smallChoice : styles.choice}><Text style={strip.length > 5 ? styles.smallTokenText : styles.tokenText}>{numeral}</Text></View>)}</View>
    </View>}
    <Text style={styles.heading}>Feedback</Text><Text>{printable(parent.feedbackPrompt)}</Text><View style={styles.feedbackLine} /><View style={styles.feedbackLine} />
    <View style={styles.paperFields}>{parent.paperFields.map((field) => <Text key={field} style={styles.paperField}>{field}: </Text>)}</View>
  </Page>;
}

function ZambiaEceDocument(input: ZambiaEcePdfInput): React.ReactElement<React.ComponentProps<typeof Document>> {
  const title = `${input.pack.teacherCard.title} - ${input.part}`;
  const shows = (part: ZambiaEceExportPart) => input.part === part || input.part === 'whole-pack';
  // Class practice pages print after the picture sheet; take-home ones after the take-home assignment. Each use is numbered from 1.
  const practice = (use: ZambiaEcePracticePage['use']) => (input.pack.learnerSheet.practicePages ?? []).filter((page) => page.use === use).map((page, index) => ({ page, number: index + 1 }));
  return <Document title={title} author="SomaPath"><ColourPrint.Provider value={input.colour ?? false}><PrintBrandingContext.Provider value={input.branding}>
    {shows('teacher-card') && <ZambiaEceTeacherCardPage pack={input.pack} reviewed={input.reviewed} />}
    {shows('learner-sheet') && hasPictureSheet(input.pack) && <ZambiaEceLearnerSheetPage pack={input.pack} />}
    {input.part === 'whole-pack' && practice('class').map(({ page, number }) => <PracticeSheetPage key={page.id} pack={input.pack} page={page} number={number} />)}
    {shows('observation-checklist') && <ZambiaEceObservationChecklistPage pack={input.pack} />}
    {shows('parent-take-home') && <ZambiaEceParentTakeHomePage pack={input.pack} />}
    {input.part === 'whole-pack' && practice('home').map(({ page, number }) => <PracticeSheetPage key={page.id} pack={input.pack} page={page} number={number} />)}
    {input.part.startsWith('practice-') && (input.pack.learnerSheet.practicePages ?? []).map((page, index) =>
      input.part === 'practice-' + (index + 1) ? <PracticeSheetPage key={page.id} pack={input.pack} page={page} number={(input.pack.learnerSheet.practicePages ?? []).slice(0, index + 1).filter((entry) => entry.use === page.use).length} /> : null)}
  </PrintBrandingContext.Provider></ColourPrint.Provider></Document>;
}

export function createZambiaEcePdfRenderer(): ZambiaEcePdfRenderer {
  return { render: async (input) => {
    void React.version; // tsx's standalone runtime needs React in scope for this TSX module.
    return renderToBuffer(ZambiaEceDocument(input));
  } };
}
