export function cancelNativeTouchMove(element: HTMLElement, isDragging: () => boolean) {
  // Chromium can suppress the next tap if it handles an in-game drag as a touch gesture.
  function cancelTouchMove(event: TouchEvent) {
    if (event.cancelable && isDragging()) event.preventDefault();
  }

  element.addEventListener("touchmove", cancelTouchMove, { passive: false });
  return () => element.removeEventListener("touchmove", cancelTouchMove);
}
