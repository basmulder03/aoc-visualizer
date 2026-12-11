/** A binary min-heap: `pop` returns the item with the least `key`. */
export class MinHeap<T> {
  private items: { key: number; item: T }[] = [];

  get size() {
    return this.items.length;
  }

  push(key: number, item: T) {
    const a = this.items;
    let i = a.push({ key, item }) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent].key <= key) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }

  pop(): T | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (!top || !last) return top?.item;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        let small = i;
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < a.length && a[child].key < a[small].key) small = child;
        if (small === i) break;
        [a[i], a[small]] = [a[small], a[i]];
        i = small;
      }
    }
    return top.item;
  }
}
