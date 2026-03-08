// Browser polyfill for node:async_hooks
// LangSmith uses AsyncLocalStorage for context propagation – we provide a no-op implementation

export class AsyncLocalStorage<T> {
  private store: T | undefined;

  run<R>(store: T, callback: (...args: unknown[]) => R): R {
    const prev = this.store;
    this.store = store;
    try {
      return callback();
    } finally {
      this.store = prev;
    }
  }

  getStore(): T | undefined {
    return this.store;
  }

  enterWith(store: T): void {
    this.store = store;
  }
}

export class AsyncResource {
  bind<T extends (...args: unknown[]) => unknown>(fn: T): T {
    return fn;
  }
}
