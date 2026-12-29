// The curling sheet in metres. The tee is the origin, stones travel towards +y, x is across the
// sheet (right is +x as the thrower sees it) and z is up. Lines sit where the sport puts them.

export const SHEET = {
  halfWidth: 2.375,
  hackY: -38.4,
  releaseHogY: -28.35, // the hog line the thrower must let go by
  hogY: -6.4, // the far hog line a stone must cross to stay in play
  teeY: 0,
  backY: 1.829,
  boardY: 3.3, // the bumper behind the house
};

export const STONE_RADIUS = 0.19;

export const HOUSE = {
  button: 0.17,
  fourFoot: 0.61,
  eightFoot: 1.219,
  twelveFoot: 1.829,
};

export const distanceToButton = (stone) => Math.hypot(stone.x, stone.y);

export const inHouse = (stone) => distanceToButton(stone) <= HOUSE.twelveFoot + STONE_RADIUS;

/** In front of the tee, over the hog line and not biting the house: where guards are protected. */
export const inGuardZone = (stone) => stone.y < SHEET.teeY && stone.y > SHEET.hogY && !inHouse(stone);

export const overSideLine = (stone) => Math.abs(stone.x) + STONE_RADIUS > SHEET.halfWidth;

export const overBackLine = (stone) => stone.y - STONE_RADIUS > SHEET.backY;

export const shortOfHog = (stone) => stone.y - STONE_RADIUS < SHEET.hogY;

/** Plain words for a resting place, the way a skip would call it. */
export function describeSpot(stone) {
  const d = distanceToButton(stone);
  if (stone.y < SHEET.hogY) return 'hogged';
  if (overBackLine(stone)) return 'through the house';
  if (d <= HOUSE.button + STONE_RADIUS * 0.6) return 'on the button';
  const ring = d <= HOUSE.fourFoot + STONE_RADIUS ? '4-foot' : d <= HOUSE.eightFoot + STONE_RADIUS ? '8-foot' : d <= HOUSE.twelveFoot + STONE_RADIUS ? '12-foot' : '';
  if (ring) return `${stone.y < -0.25 ? 'top' : stone.y > 0.25 ? 'back' : 'side'} ${ring}`;
  if (stone.y > 0) return 'behind the house';
  return stone.y < -4.3 ? 'high guard' : Math.abs(stone.x) < 0.75 ? 'centre guard' : 'corner guard';
}
