type Handler = (payload: unknown) => void;

/** WebSocket /ws с переподключением (пауза растёт до 15 с). События: balance.updated, withdrawal.updated, task.updated, feed.drop. */
export class Realtime {
  private ws: WebSocket | null = null;
  private handlers = new Map<string, Set<Handler>>();
  private attempt = 0;
  private closed = false;
  private onReconnect?: () => void;

  constructor(private url: string, private getToken: () => string | null) {}

  connect(onReconnect?: () => void) {
    this.onReconnect = onReconnect;
    this.closed = false;
    this.open();
    document.addEventListener('visibilitychange', this.onVisible);
  }

  private open() {
    const t = this.getToken();
    if (!t || this.closed) return;
    this.ws = new WebSocket(`${this.url}?token=${encodeURIComponent(t)}`);
    this.ws.onopen = () => { if (this.attempt > 0) this.onReconnect?.(); this.attempt = 0; };
    this.ws.onmessage = (m) => {
      try {
        const { event, data } = JSON.parse(m.data as string) as { event: string; data: unknown };
        this.handlers.get(event)?.forEach((h) => h(data));
      } catch { /* битое сообщение игнорируем */ }
    };
    this.ws.onclose = () => {
      if (this.closed) return;
      const delay = Math.min(15_000, 500 * 2 ** this.attempt++);
      setTimeout(() => this.open(), delay);
    };
  }

  private onVisible = () => {
    if (document.visibilityState === 'visible' && this.ws?.readyState !== WebSocket.OPEN) this.open();
  };

  on(event: string, h: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(h);
    return () => this.handlers.get(event)?.delete(h);
  }

  close() {
    this.closed = true;
    document.removeEventListener('visibilitychange', this.onVisible);
    this.ws?.close();
  }
}
