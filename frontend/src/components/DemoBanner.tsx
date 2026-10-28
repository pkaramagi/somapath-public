/** The one demo-mode notice, shown in both studios while the content on screen is prepared, not from Muse. */
export function DemoBanner() {
  return <p className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-pill border border-sun bg-sun-tint px-4 py-2 text-sm max-md:rounded-control" role="status">
    <span className="rounded-pill bg-sun px-2 font-display font-extrabold">DEMO</span>
    <span>Demo mode: prepared content, checked by the studio. Switch to AI (Muse) at the top to have Muse write it.</span>
  </p>;
}
