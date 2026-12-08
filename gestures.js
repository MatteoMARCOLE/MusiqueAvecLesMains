const PINCH_START_THRESHOLD = 0.25;
const PINCH_RELEASE_THRESHOLD = 0.35;
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];

function distance(hand, aspectRatio, first, second) {
  const dx = (hand[first].x - hand[second].x) * aspectRatio;
  const dy = hand[first].y - hand[second].y;
  return Math.hypot(dx, dy);
}

export function getPinchRatio(hand, aspectRatio) {
  const palmSize = distance(hand, aspectRatio, 0, 9);
  return palmSize === 0 ? undefined : distance(hand, aspectRatio, 4, 8) / palmSize;
}

export function isPinching(hand, aspectRatio, wasPinching = false) {
  const pinchRatio = getPinchRatio(hand, aspectRatio);
  if (pinchRatio === undefined) return false;
  const hasExtendedFinger = FINGERS.some(([tip, joint]) => (
    distance(hand, aspectRatio, 0, tip) > 1.1 * distance(hand, aspectRatio, 0, joint)
  ));

  const threshold = wasPinching ? PINCH_RELEASE_THRESHOLD : PINCH_START_THRESHOLD;
  return pinchRatio < threshold && hasExtendedFinger;
}
