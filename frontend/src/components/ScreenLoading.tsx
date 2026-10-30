export function ScreenLoading({ label }: { label: string }) {
  return <p role="status" className="generating min-h-24 py-6"><span className="spinner" aria-hidden="true" />{label}</p>;
}
