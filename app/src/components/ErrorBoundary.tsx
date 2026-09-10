import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * 沒有這層的話，任何一個元件拋錯就是整頁空白——家人在旅途中看到白畫面，
 * 既不知道發生什麼事，也不知道能做什麼。至少要給一句人話和一個重試。
 */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[songsong] 未預期的錯誤', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="page page-narrow">
        <h1>這一頁出了點問題</h1>
        <p className="error-state">
          畫面載入到一半卡住了。重新整理通常就好；如果一直這樣，把下面這行告訴 SS。
        </p>
        <p className="row-meta trip-code">{this.state.error.message}</p>
        <div className="dialog-actions">
          <button className="primary-button" type="button" onClick={() => window.location.reload()}>
            重新整理
          </button>
          <a className="ghost-button" href="/">回首頁</a>
        </div>
      </main>
    );
  }
}
