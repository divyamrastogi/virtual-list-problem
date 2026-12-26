# Message list

A chat app shows very long conversations. Only the messages on screen are rendered, so the app needs to
know where every message is without drawing it. Message heights differ, and a height is only known after
the message has been drawn once. Until then an estimate is used.

```
starter/    layout.js, list.js, test.js
```

Node 18 or newer, no install. Run `node starter/test.js <stage>` (earlier stages run too).

Heights and positions are whole pixels. Heights are at least 1.

## Stage 1: fix `layout.js`

- `offsets(heights)` returns the top of every item **and** the total height: one more number than items.
- `indexAt(tops, y)` returns the item covering pixel `y`. An item covers its top pixel and stops before the
  next item's top. Positions outside the list give the first or last item; an empty list gives `-1`.
- `visibleRange(tops, scrollTop, viewport, overscan)` returns `{ start, end }`, `end` exclusive: the items
  showing in `[scrollTop, scrollTop + viewport)`, plus `overscan` items on each side, kept inside the list.

## Stage 2: build the list in `list.js`

- `createList({ estimate, viewport })`, then `setItems(ids)` (ids are unique; scroll returns to 0).
- `getState()` returns `{ scrollTop, total, count }`.
- `scrollTo(y)` keeps `scrollTop` between 0 and `total - viewport` (0 when everything fits).
- `getVisible(overscan)` returns `{ id, index, top, height }` for each item in range.
- `measure(id, height)` records a real height. Returns `false` for an unknown id.
- The reader must not see the screen jump: after a change, the first item that was at least partly visible
  keeps the same position on screen.

## Stage 3: long conversations

Conversations have 100,000 messages and heights arrive while the user scrolls. Make every call fast.

## Stage 4: history and deletes

- `prepend(ids)` adds older messages above the first one. The reader keeps their place.
- `remove(id)` deletes a message and returns `false` for an unknown id. If it was the first visible one, the
  next message takes its place on screen.
