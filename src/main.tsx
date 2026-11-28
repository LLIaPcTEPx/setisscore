import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: '#060919',
            color: '#f1f5ff',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '480px',
              padding: '24px',
              borderRadius: '20px',
              background: '#101734',
              border: '1px solid rgba(99,102,241,0.4)',
            }}
          >
            <h2 style={{ margin: '0 0 8px', fontSize: '20px' }}>
              Ошибка запуска Setiss Core Incremental
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '13px', opacity: 0.8 }}>
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('setiss_core_incremental_save_v1');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              style={{
                padding: '10px 16px',
                borderRadius: '12px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                color: '#fff',
                background: 'linear-gradient(135deg, #0ea5e9, #6366f1, #8b5cf6)',
              }}
            >
              Сбросить кэш и перезапустить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
