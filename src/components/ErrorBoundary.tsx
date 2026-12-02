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
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#FAF8F4] px-4 py-12">
          <div className="w-full max-w-lg rounded-xl border border-[#E3DFD6] bg-white p-8">
            <h1 className="font-serif text-xl font-bold text-[#172822]">
              ስህተት ተፈጥሯል · Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#5B6B65]">
              እባክዎ ገጹን እንደገና ይጫኑ ወይም መግባትዎን ያረጋግጡ። Please reload the page or verify your session.
            </p>
            <pre className="mt-4 max-h-40 overflow-auto rounded-lg border border-[#E3DFD6] bg-[#FAF8F4] p-3 font-mono text-xs text-[#5B6B65]">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#1E5643] px-4 py-2 text-sm font-medium text-white hover:bg-[#174334]"
            >
              እንደገና ጫን · Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
