import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (this.state.failed) return <main className="mx-auto max-w-content px-4 pt-12 text-center"><h1>The studio could not open</h1><p>Your saved draft stays in this browser. Reload to try again.</p><button className="button primary" onClick={() => window.location.reload()}>Reload studio</button></main>;
    return this.props.children;
  }
}
