import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEceObjectIconKey } from '@somapath/shared';

/** The same checked drawing the picture sheet prints, so the screen matches the paper; `colour` adds OpenMoji's colour layer. */
export function ObjectPicture({ iconKey, size = 48, colour = false }: { iconKey: ZambiaEceObjectIconKey; size?: number; colour?: boolean }) {
  const icon = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  // OpenMoji drawings use a 72 box; the line weight is scaled so every picture looks equally heavy.
  const box = 'box' in icon ? icon.box : 64;
  return <svg className="object-picture" width={size} height={size} viewBox={`0 0 ${box} ${box}`} aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth={2.4 * box / 64} strokeLinecap="round" strokeLinejoin="round">
    {colour && 'colourFills' in icon && icon.colourFills.map((shape, index) => {
      if (shape.kind === 'path') return <path key={`fill-${index}`} d={shape.d} fill={shape.colour} stroke="none" />;
      if (shape.kind === 'circle') return <circle key={`fill-${index}`} cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.colour} stroke="none" />;
      return <ellipse key={`fill-${index}`} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={shape.colour} stroke="none" />;
    })}
    {icon.shapes.map((shape, index) => {
      const fill = 'fill' in shape && shape.fill === 'ink' ? 'currentColor' : undefined;
      if (shape.kind === 'path') return <path key={index} d={shape.d} fill={fill} />;
      if (shape.kind === 'circle') return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />;
      if (shape.kind === 'ellipse') return <ellipse key={index} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={fill} />;
      return <text key={index} x={shape.x} y={shape.y} fontSize={shape.size} textAnchor="middle" fill="currentColor" stroke="none" fontWeight={700}>{shape.value}</text>;
    })}
  </svg>;
}
