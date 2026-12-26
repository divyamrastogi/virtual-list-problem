// A Fenwick tree over the heights: updating one height, finding an item's top and finding the item
// at a pixel are all O(log n). prepend and remove rebuild the tree once, O(n).
function createTree(heights) {
  const n = heights.length;
  const tree = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    tree[i] += heights[i - 1];
    const parent = i + (i & -i);
    if (parent <= n) tree[parent] += tree[i];
  }
  let topBit = 1;
  while (topBit * 2 <= n) topBit *= 2;

  return {
    add(index, delta) {
      for (let i = index + 1; i <= n; i += i & -i) tree[i] += delta;
    },
    // Sum of the first `index` heights, which is the top of item `index`.
    top(index) {
      let sum = 0;
      for (let i = index; i > 0; i -= i & -i) sum += tree[i];
      return sum;
    },
    // The item covering pixel y (heights are at least 1), clamped to the list.
    indexAt(y) {
      let index = 0;
      let rest = y;
      for (let bit = topBit; bit > 0; bit >>= 1) {
        if (index + bit <= n && tree[index + bit] <= rest) {
          index += bit;
          rest -= tree[index];
        }
      }
      return Math.min(index, n - 1);
    },
  };
}

function createList({ estimate = 50, viewport }) {
  let ids = [];
  let heights = [];
  let position = new Map(); // id -> index
  let tree = createTree(heights);
  let scrollTop = 0;

  const total = () => tree.top(ids.length);
  const clamp = (y) => Math.max(0, Math.min(y, total() - viewport));

  function rebuild(nextIds, nextHeights) {
    ids = nextIds;
    heights = nextHeights;
    position = new Map(ids.map((id, i) => [id, i]));
    tree = createTree(heights);
  }

  // The first item at least partly visible, and how far into it the screen starts.
  function anchor() {
    if (!ids.length) return null;
    const index = tree.indexAt(scrollTop);
    return { id: ids[index], index, offset: scrollTop - tree.top(index) };
  }

  function restore(held, index = position.get(held.id)) {
    scrollTop = clamp(tree.top(index) + held.offset);
  }

  return {
    setItems(next) {
      rebuild([...next], next.map(() => estimate));
      scrollTop = 0;
    },
    measure(id, height) {
      const index = position.get(id);
      if (index === undefined) return false;
      const held = anchor();
      tree.add(index, height - heights[index]);
      heights[index] = height;
      restore(held);
      return true;
    },
    scrollTo(y) {
      scrollTop = clamp(y);
    },
    getState() {
      return { scrollTop, total: total(), count: ids.length };
    },
    getVisible(overscan = 0) {
      if (!ids.length) return [];
      const first = tree.indexAt(scrollTop);
      const last = tree.indexAt(scrollTop + viewport - 1);
      const start = Math.max(0, first - overscan);
      const end = Math.min(ids.length, last + 1 + overscan);
      const items = [];
      let top = tree.top(start);
      for (let index = start; index < end; index++) {
        items.push({ id: ids[index], index, top, height: heights[index] });
        top += heights[index];
      }
      return items;
    },
    prepend(older) {
      const held = anchor();
      rebuild([...older, ...ids], [...older.map(() => estimate), ...heights]);
      if (held) restore(held);
    },
    remove(id) {
      const index = position.get(id);
      if (index === undefined) return false;
      const held = anchor();
      rebuild(ids.filter((_, i) => i !== index), heights.filter((_, i) => i !== index));
      if (!ids.length) scrollTop = 0;
      // If the anchor itself went, the item now at its index takes its place.
      else if (held.id === id) restore(held, Math.min(index, ids.length - 1));
      else restore(held);
      return true;
    },
  };
}

module.exports = { createList };
