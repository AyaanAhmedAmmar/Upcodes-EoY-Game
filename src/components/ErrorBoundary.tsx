import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      let displayMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
        }
      } catch {
        // Not a JSON-encoded FirestoreErrorInfo
      }

      return (
        <div className="min-h-screen bg-party-blue-grid flex items-center justify-center p-6">
          <div className="max-w-lg w-full party-card p-8">
            <div className="flex items-center gap-3 text-[#E0473B] mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-2xl font-bold font-display text-[#0F1E3D]">
                Connection Interrupted
              </h2>
            </div>
            <p className="text-base text-[#4A5670] leading-relaxed mb-5">
              Something went wrong while syncing with the live party room. Reload to reconnect cleanly.
            </p>
            <div className="bg-[#0F1E3D] rounded-2xl p-4 text-xs text-[#B9C6E4] break-words mb-6">
              {displayMessage}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="party-btn-primary inline-flex items-center gap-2 px-6 min-h-[48px] text-base cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Party Portal</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
