import { Component, type ReactNode } from 'react';

/** Если анимация упала (WebGL, память), сразу показываем результат: исход от неё не зависит. */
export class SafeRoulette extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
