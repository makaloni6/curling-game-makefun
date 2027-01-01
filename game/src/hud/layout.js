// Where every sign hangs. The ice runs across the window from left to right, so the signs keep to a
// strip above it and a strip below it and nothing stands on the sheet.

const EDGE = 12;
const GAP = 10;
const FOOT = 128;

export function layoutOf(vw, vh) {
  const y = vh - FOOT - 40;
  const shot = { x: EDGE, y, w: 500, h: FOOT };
  const house = { x: vw - EDGE - 272, y, w: 272, h: FOOT };
  const room = house.x - GAP - (shot.x + shot.w + GAP);
  const hand = { x: shot.x + shot.w + GAP + (room - 464) / 2, y, w: 464, h: FOOT };
  return {
    board: { x: EDGE, y: 8, w: 610, h: 112 },
    map: { x: EDGE + 610 + GAP, y: 8, w: vw - 610 - GAP - EDGE * 2, h: 112 },
    shot, hand, house,
    words: { x: vw / 2 - 290, y: 184 }, // big words sit over the lane, left of the rings
    banner: { x: EDGE, y: 128 },
    card: { x: EDGE, y, w: house.x - GAP - EDGE, h: FOOT }, // between ends the two left signs make room for one
    small: { y: vh - 33, h: 26 }, // pause, sound and view, in line with the rule
    edge: EDGE,
  };
}
