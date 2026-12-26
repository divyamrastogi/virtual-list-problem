// Stage 1: these three functions have bugs. The rules are in README.md.

function offsets(heights) {
  const tops = [];
  let top = 0;
  for (const height of heights) {
    tops.push(top);
    top += height;
  }
  return tops;
}

function indexAt(tops, y) {
  let lo = 0;
  let hi = tops.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tops[mid + 1] < y) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function visibleRange(tops, scrollTop, viewport, overscan = 0) {
  const start = indexAt(tops, scrollTop) - overscan;
  const end = indexAt(tops, scrollTop + viewport) + overscan;
  return { start, end };
}

module.exports = { offsets, indexAt, visibleRange };
