import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';

// A render crash used to blank the whole app with nothing but a console trace.
// This catches it, keeps the shell alive, and shows the message plus the
// component stack so a bug report carries the failing component's name.
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, stack: '' };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.setState({ stack: info?.componentStack || '' });
    // Keep the native trace in the console for source-mapped line numbers.
    console.error('Render error:', error, info?.componentStack);
  }

  // Remounting on navigation stops one bad page from wedging the rest of the app.
  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null, stack: '' });
    }
  }

  render() {
    const { error, stack } = this.state;
    if (!error) return this.props.children;

    // The first frame of the component stack is the component that threw.
    const culprit = (stack.trim().split('\n')[0] || '').trim().replace(/^at\s+/, '');

    return (
      <div className="m-6 border border-t-[3px] border-border border-t-critical bg-card p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="mt-0.5 flex-none text-critical" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-base font-semibold text-critical">This page failed to render</div>
            <div className="mt-1 text-sm text-foreground">{String(error?.message || error)}</div>
            {culprit && (
              <div className="mt-1 text-xs text-muted-foreground">
                Thrown in <span className="font-mono">{culprit}</span>
              </div>
            )}
            <Button variant="outline" className="mt-3" onClick={() => this.setState({ error: null, stack: '' })}>
              Try again
            </Button>
            {stack && (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-muted-foreground">Component stack</summary>
                <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap border border-border bg-muted p-3 font-mono text-xs leading-relaxed">{stack.trim()}</pre>
              </details>
            )}
          </div>
        </div>
      </div>
    );
  }
}
