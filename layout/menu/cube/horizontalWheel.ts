export function handleHorizontalWheel(event: WheelEvent) {
  const scroll = event.currentTarget;
  if (!(scroll instanceof HTMLElement) || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? scroll.clientWidth : 1;
  const maxOffset = scroll.scrollWidth - scroll.clientWidth;
  const nextOffset = Math.max(0, Math.min(maxOffset, scroll.scrollLeft + event.deltaY * step));
  if (Math.abs(scroll.scrollLeft - nextOffset) < 1) return;
  event.preventDefault();
  scroll.scrollLeft = nextOffset;
}
