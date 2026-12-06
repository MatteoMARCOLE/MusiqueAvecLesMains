const PINCH_THRESHOLD = 0.35;
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];

export function isPinching(hand, aspectRatio) {
  function distance(first, second) {
    const dx = (hand[first].x - hand[second].x) * aspectRatio;
    const dy = hand[first].y - hand[second].y;
    return Math.hypot(dx, dy);
  }

  const palmSize = distance(0, 9);
  if (palmSize === 0) return false;

  const pinchRatio = distance(4, 8) / palmSize;
  const hasExtendedFinger = FINGERS.some(([tip, joint]) => (
    distance(0, tip) > 1.1 * distance(0, joint)
  ));

  return pinchRatio < PINCH_THRESHOLD && hasExtendedFinger;
}
