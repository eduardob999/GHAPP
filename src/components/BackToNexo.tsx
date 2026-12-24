const KEY = 'ghapp:from';

/** True when the app was opened from Nexo (`?from=nexo`), for as long as the tab lives. */
function cameFromNexo(): boolean {
  const now = new URLSearchParams(window.location.search).get('from') === 'nexo';
  try {
    if (now) sessionStorage.setItem(KEY, 'nexo');
    return now || sessionStorage.getItem(KEY) === 'nexo';
  } catch {
    return now;
  }
}

/** The way back, in the top bar. Nothing when the app was opened by itself. */
export function BackToNexo() {
  if (!cameFromNexo()) return null;
  return (
    <a className="eco-back" href="https://eduardob999.github.io/nexo-app/" aria-label="Back to Nexo">
      <span aria-hidden="true">←</span> Nexo
    </a>
  );
}
