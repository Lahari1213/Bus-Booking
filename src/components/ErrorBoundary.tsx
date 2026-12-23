import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BusGo ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f5f0e6] dark:bg-[#081122] p-6">
          <div className="max-w-md w-full bg-[#fbf7ef] dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-2xl p-8 text-center shadow-lg">
            <h1 className="text-xl font-display font-bold text-[#0e1c36] dark:text-slate-100 mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5b687f] dark:text-slate-400 mb-6 break-words">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2.5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] text-[#0e1c36] dark:text-slate-200 text-sm font-semibold"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold transition-colors"
              >
                Reload BusGo
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
