export default function Loading() {
  return (
    <main className="app-bg page-loading" role="status" aria-live="polite">
      <span className="loading-mark" aria-hidden="true" />
      <span className="loading-track" aria-hidden="true"><span /></span>
      <span>Loading BAJIGAR 007…</span>
    </main>
  );
}
