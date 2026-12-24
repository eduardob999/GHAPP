import { Component, type ErrorInfo, type ReactNode } from 'react';
import { noteFault } from './faults';

/** A screen that fails says so and offers a reload, instead of a blank page. What failed is noted (faults.ts). */
export class Crash extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch(error: Error, _info: ErrorInfo) { noteFault(error, 'crash'); }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
        <p role="alert" style={{ margin: 0, maxWidth: '32ch', fontSize: 18, lineHeight: 1.45 }}>This screen did not open. What you did before is saved.</p>
        <button type="button" onClick={() => { window.location.hash = ''; window.location.reload(); }}
          style={{ minHeight: 48, padding: '0 28px', border: 0, borderRadius: 24, font: 'inherit', fontWeight: 600, color: 'var(--bg, var(--eco-bg))', background: 'var(--text, var(--eco-ink))' }}>Reload</button>
      </main>
    );
  }
}
