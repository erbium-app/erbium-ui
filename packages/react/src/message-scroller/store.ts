type Listener = () => void;

/** A value that components read with `useSyncExternalStore`. */
class Store<T> {
  #value: T;
  readonly #listeners = new Set<Listener>();
  readonly #same: (a: T, b: T) => boolean;

  constructor(value: T, same: (a: T, b: T) => boolean) {
    this.#value = value;
    this.#same = same;
  }

  readonly get = () => this.#value;

  readonly subscribe = (listener: Listener) => {
    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  };

  get observed() {
    return this.#listeners.size > 0;
  }

  set(value: T) {
    if (this.#same(this.#value, value)) {
      return;
    }

    this.#value = value;

    for (const listener of this.#listeners) {
      listener();
    }
  }
}

export { Store };
