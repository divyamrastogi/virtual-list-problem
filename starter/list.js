// Stages 2 to 4. The rules are in README.md.
const { offsets, visibleRange } = require('./layout');

function createList({ estimate = 50, viewport }) {
  return {
    setItems(ids) {
      throw new Error('not implemented');
    },
    measure(id, height) {
      throw new Error('not implemented');
    },
    scrollTo(y) {
      throw new Error('not implemented');
    },
    getState() {
      throw new Error('not implemented');
    },
    getVisible(overscan = 0) {
      throw new Error('not implemented');
    },
    prepend(ids) {
      throw new Error('not implemented');
    },
    remove(id) {
      throw new Error('not implemented');
    },
  };
}

module.exports = { createList };
