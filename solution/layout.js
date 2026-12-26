// Pure layout maths. `tops` has one entry per item plus the total height.
function offsets(heights) {
  const tops = [0];
  for (const height of heights) tops.push(tops[tops.length - 1] + height);
  return tops;
}

function indexAt(tops, y) {
  if (tops.length < 2) return -1;
  let lo = 0;
  let hi = tops.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tops[mid + 1] <= y) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function visibleRange(tops, scrollTop, viewport, overscan = 0) {
  const count = tops.length - 1;
  if (count === 0) return { start: 0, end: 0 };
  const first = indexAt(tops, scrollTop);
  const last = indexAt(tops, scrollTop + viewport - 1);
  return { start: Math.max(0, first - overscan), end: Math.min(count, last + 1 + overscan) };
}

module.exports = { offsets, indexAt, visibleRange };
