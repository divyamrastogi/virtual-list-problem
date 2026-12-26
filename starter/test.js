// Run: node starter/test.js <stage>   (1 to 4; earlier stages run too)
const assert = require('node:assert');
const { offsets, indexAt, visibleRange } = require('./layout');
const { createList } = require('./list');

const ids = (n, prefix = 'm') => Array.from({ length: n }, (_, i) => prefix + i);
const make = (n, options = {}) => {
  const list = createList({ estimate: 50, viewport: 200, ...options });
  list.setItems(ids(n));
  return list;
};
const visibleIds = (list, overscan) => list.getVisible(overscan).map((item) => item.id);

// A small deterministic random generator so every run does the same work.
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const stages = {
  1: {
    'offsets gives every top and the total height': () => {
      assert.deepStrictEqual(offsets([10, 20, 30]), [0, 10, 30, 60]);
      assert.deepStrictEqual(offsets([]), [0]);
    },
    'a pixel on a boundary belongs to the item that starts there': () => {
      const tops = [0, 10, 30, 60];
      assert.strictEqual(indexAt(tops, 0), 0);
      assert.strictEqual(indexAt(tops, 9), 0);
      assert.strictEqual(indexAt(tops, 10), 1);
      assert.strictEqual(indexAt(tops, 30), 2);
    },
    'indexAt clamps, and returns -1 for an empty list': () => {
      assert.strictEqual(indexAt([0, 10, 30, 60], 500), 2);
      assert.strictEqual(indexAt([0, 10, 30, 60], -5), 0);
      assert.strictEqual(indexAt([0], 0), -1);
    },
    'visibleRange is exactly the items that show (end is exclusive)': () => {
      const tops = [0, 50, 100, 150, 200, 250];
      assert.deepStrictEqual(visibleRange(tops, 0, 100), { start: 0, end: 2 });
      assert.deepStrictEqual(visibleRange(tops, 25, 100), { start: 0, end: 3 });
    },
    'overscan never leaves the list': () => {
      const tops = [0, 50, 100, 150, 200, 250];
      assert.deepStrictEqual(visibleRange(tops, 0, 100, 3), { start: 0, end: 5 });
      assert.deepStrictEqual(visibleRange(tops, 150, 100, 3), { start: 0, end: 5 });
      assert.deepStrictEqual(visibleRange([0], 0, 100, 3), { start: 0, end: 0 });
    },
  },
  2: {
    'estimated heights until measured': () => {
      const list = make(100);
      assert.deepStrictEqual(list.getState(), { scrollTop: 0, total: 5000, count: 100 });
      assert.deepStrictEqual(list.getVisible()[1], { id: 'm1', index: 1, top: 50, height: 50 });
      assert.deepStrictEqual(visibleIds(list), ['m0', 'm1', 'm2', 'm3']);
      assert.deepStrictEqual(visibleIds(list, 2), ['m0', 'm1', 'm2', 'm3', 'm4', 'm5']);
    },
    'scrollTo is clamped': () => {
      const list = make(10);
      list.scrollTo(-20);
      assert.strictEqual(list.getState().scrollTop, 0);
      list.scrollTo(9999);
      assert.strictEqual(list.getState().scrollTop, 300);
    },
    'a measured height moves the items below it': () => {
      const list = make(10);
      assert.strictEqual(list.measure('m1', 120), true);
      assert.strictEqual(list.getState().total, 570);
      assert.deepStrictEqual(list.getVisible().map((i) => i.top), [0, 50, 170]);
    },
    'measuring above the screen does not move what you are reading': () => {
      const list = make(100);
      list.scrollTo(525);
      list.measure('m2', 90);
      assert.strictEqual(list.getState().scrollTop, 565);
      assert.deepStrictEqual(list.getVisible()[0], { id: 'm10', index: 10, top: 540, height: 50 });
      list.measure('m3', 10);
      assert.strictEqual(list.getState().scrollTop, 525);
    },
    'measuring the first visible item or one below it does not scroll': () => {
      const list = make(100);
      list.scrollTo(525);
      list.measure('m10', 200);
      list.measure('m40', 200);
      assert.strictEqual(list.getState().scrollTop, 525);
    },
    'unknown ids and empty lists are safe': () => {
      const list = make(0);
      assert.strictEqual(list.measure('nope', 10), false);
      list.scrollTo(100);
      assert.deepStrictEqual(list.getState(), { scrollTop: 0, total: 0, count: 0 });
      assert.deepStrictEqual(list.getVisible(5), []);
    },
  },
  3: {
    '100,000 items and 180,000 mixed calls within 2 seconds': () => {
      const n = 100000;
      const list = make(n, { viewport: 800 });
      const next = random(7);
      const started = Date.now();
      for (let i = 0; i < 60000; i++) {
        list.scrollTo(Math.floor(next() * n * 60));
        list.measure('m' + Math.floor(next() * n), 20 + Math.floor(next() * 100));
        list.getVisible(5);
        if (i % 200 === 0) assert(Date.now() - started < 2000, `too slow: ${i * 3} calls in 2 s`);
      }
      assert(Date.now() - started < 2000, 'too slow');
    },
    'answers stay right after many updates': () => {
      const n = 500;
      const heights = new Array(n).fill(50);
      const list = make(n);
      const next = random(11);
      for (let i = 0; i < 2000; i++) {
        const index = Math.floor(next() * n);
        heights[index] = 1 + Math.floor(next() * 150);
        list.measure('m' + index, heights[index]);
        list.scrollTo(Math.floor(next() * 30000));
        const { scrollTop, total } = list.getState();
        const tops = offsets(heights);
        assert.strictEqual(total, tops[n]);
        const { start, end } = visibleRange(tops, scrollTop, 200);
        assert.deepStrictEqual(visibleIds(list), ids(n).slice(start, end));
        assert.strictEqual(list.getVisible()[0].top, tops[start]);
      }
    },
  },
  4: {
    'older items loaded on top keep your place': () => {
      const list = make(100);
      list.scrollTo(525);
      list.prepend(ids(20, 'old'));
      assert.strictEqual(list.getState().scrollTop, 1525);
      assert.strictEqual(list.getState().count, 120);
      assert.deepStrictEqual(list.getVisible()[0], { id: 'm10', index: 30, top: 1500, height: 50 });
    },
    'removing above the screen keeps your place': () => {
      const list = make(100);
      list.scrollTo(525);
      assert.strictEqual(list.remove('m0'), true);
      assert.strictEqual(list.remove('m0'), false);
      assert.strictEqual(list.getState().scrollTop, 475);
      assert.strictEqual(list.getVisible()[0].id, 'm10');
    },
    'removing the first visible item puts the next one in its place': () => {
      const list = make(100);
      list.scrollTo(525);
      list.remove('m10');
      assert.strictEqual(list.getState().scrollTop, 525);
      assert.strictEqual(list.getVisible()[0].id, 'm11');
    },
    'measured heights survive prepend and remove': () => {
      const list = make(10);
      list.measure('m5', 200);
      list.prepend(['a', 'b']);
      list.remove('m0');
      assert.strictEqual(list.getState().total, 11 * 50 + 150);
    },
    '100 pages of older items on a long list within 2 seconds': () => {
      const list = make(20000, { viewport: 800 });
      list.scrollTo(5000);
      const first = list.getVisible()[0].id;
      const started = Date.now();
      for (let page = 0; page < 100; page++) {
        list.prepend(ids(50, `p${page}-`));
        list.measure(`p${page}-0`, 80);
        assert.strictEqual(list.getVisible()[0].id, first);
      }
      assert(Date.now() - started < 2000, 'too slow');
    },
  },
};

const wanted = Number(process.argv[2] || 1);
let failed = 0;
for (let stage = 1; stage <= wanted; stage++) {
  for (const [name, run] of Object.entries(stages[stage] || {})) {
    try {
      run();
      console.log(`PASS  stage ${stage}: ${name}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  stage ${stage}: ${name}\n      ${String(error.message).split('\n')[0]}`);
    }
  }
}
console.log(failed ? `${failed} failing` : 'all passing');
process.exitCode = failed ? 1 : 0;
