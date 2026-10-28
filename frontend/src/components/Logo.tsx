/** The SomaPath mark (sun over an open book) and name, in the logo's navy and green. `size` is the mark's height. */
export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <span className={`inline-flex items-center gap-2 font-display font-extrabold tracking-[-0.02em] text-ink ${className}`}>
    <img src="/logo-mark.png" alt="" height={size} width={Math.round(size * 1.6)} style={{ height: size, width: 'auto' }} />
    <span>Soma<span className="text-brand-logo">Path</span></span>
  </span>;
}
