import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

const serializeError = (error: any) => {
  if (error instanceof Error) {
    return error.message + '\n' + error.stack;
  }
  return JSON.stringify(error, null, 2);
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: any; errorCount: number }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null, errorCount: 0 };
  }

  static getDerivedStateFromError(error: any) {
    return (prevState: any) => ({
      hasError: true,
      error,
      errorCount: prevState.errorCount + 1
    });
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    // Optionally reload the page
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-red-400 font-mono flex items-center justify-center p-4">
          <div className="border border-red-500/50 rounded p-6 max-w-2xl bg-red-500/5">
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-1" />
              <div>
                <h1 className="text-xl font-bold text-red-500 mb-2">System Error</h1>
                <p className="text-red-400/80 text-sm mb-4">An unexpected error occurred. Please try again or contact support if the problem persists.</p>
              </div>
            </div>

            {process.env.NODE_ENV === 'development' && (
              <details className="mb-4 text-xs">
                <summary className="cursor-pointer text-red-400/60 hover:text-red-400 mb-2">Error Details</summary>
                <pre className="bg-black/50 p-3 rounded overflow-auto max-h-64 text-red-400/60 border border-red-500/20">
                  {serializeError(this.state.error)}
                </pre>
              </details>
            )}

            <button
              onClick={this.handleReset}
              className="w-full mt-4 py-2 px-4 border border-red-500/30 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
