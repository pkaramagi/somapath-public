import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEceObjectIconKey } from '@somapath/shared';

/** The same checked outline drawing the picture sheet prints, so the screen matches the paper. */
export function ObjectPicture({ iconKey, size = 48 }: { iconKey: ZambiaEceObjectIconKey; size?: number }) {
  const icon = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  // OpenMoji drawings use a 72 box; the line weight is scaled so every picture looks equally heavy.
  const box = 'box' in icon ? icon.box : 64;
  return <svg className="object-picture" width={size} height={size} viewBox={`0 0 ${box} ${box}`} aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth={2.4 * box / 64} strokeLinecap="round" strokeLinejoin="round">
    {icon.shapes.map((shape, index) => {
      const fill = 'fill' in shape && shape.fill === 'ink' ? 'currentColor' : undefined;
      if (shape.kind === 'path') return <path key={index} d={shape.d} fill={fill} />;
      if (shape.kind === 'circle') return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />;
      if (shape.kind === 'ellipse') return <ellipse key={index} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={fill} />;
      return <text key={index} x={shape.x} y={shape.y} fontSize={shape.size} textAnchor="middle" fill="currentColor" stroke="none" fontWeight={700}>{shape.value}</text>;
    })}
  </svg>;
}
