/** The SomaPath mark and name. `size` sets the mark's height in pixels. */
export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <span className={`inline-flex items-center gap-2 font-display font-extrabold tracking-[-0.02em] ${className}`}>
    <img src="/favicon-64.png" alt="" width={size} height={size} className="rounded-md" />
    <span>Soma<span className="text-action">Path</span></span>
  </span>;
}
