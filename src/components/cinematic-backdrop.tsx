/** Static gradients keep the brand backdrop without pointer or particle work. */
export function CinematicBackdrop() {
  return <div className="cx-backdrop" aria-hidden="true">
    <span className="cx-blob cx-blob-1" /><span className="cx-blob cx-blob-2" /><span className="cx-blob cx-blob-3" />
    <span className="cx-grid" />
  </div>;
}
