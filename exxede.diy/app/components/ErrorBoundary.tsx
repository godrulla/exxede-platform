import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex items-center justify-center min-h-screen p-4">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
              <p className="text-gray-600 mb-4">{this.state.error?.message || 'An unexpected error occurred'}</p>
              <button
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                onClick={() => this.setState({ hasError: false, error: undefined })}
              >
                Try again
              </button>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}

export function AgentErrorFallback({ error }: { error: Error }) {
  return (
    <div className="agent-error p-4 border border-red-200 rounded bg-red-50">
      <h3 className="text-lg font-semibold text-red-800 mb-2">Agent Communication Error</h3>
      <p className="text-red-700 mb-2">There was an error communicating with the agents.</p>
      <pre className="text-sm text-red-600 bg-red-100 p-2 rounded overflow-x-auto">{error.message}</pre>
    </div>
  );
}
