import { useEffect, useState } from 'react';

// Starts at 0 and moves to `target` on the next frame, so a CSS transition
// animates the bar/ring when the page first opens (not only on later changes).
// The global prefers-reduced-motion rule in index.css turns the transition off.
export function useAnimatedValue(target) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setValue(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
