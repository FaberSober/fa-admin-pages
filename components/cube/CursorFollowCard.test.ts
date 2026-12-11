import type { FocusEvent, PointerEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCursorFollowCard } from './CursorFollowCard';

const hooks = vi.hoisted(() => ({
  refs: [] as { current: unknown }[],
  index: 0,
  value: undefined as unknown,
  layout: () => {},
}));

vi.mock('react', async (importOriginal) => ({
  ...await importOriginal<typeof import('react')>(),
  useRef: (initial: unknown) => hooks.refs[hooks.index++] ?? (hooks.refs[hooks.index - 1] = { current: initial }),
  useState: () => [hooks.value, (value: unknown) => { hooks.value = value; }],
  useLayoutEffect: (effect: () => void) => { hooks.layout = effect; },
}));

function render(card: HTMLDivElement) {
  hooks.index = 0;
  const result = useCursorFollowCard<string>();
  Object.assign(result.cardRef, { current: card });
  card.hidden = result.active === undefined;
  hooks.layout();
  return result;
}

function button(x: number): HTMLButtonElement {
  return { matches: () => true, getBoundingClientRect: () => ({ right: x, bottom: 100 }) } as unknown as HTMLButtonElement;
}

function pointer(currentTarget: HTMLButtonElement, clientX: number) {
  return { currentTarget, clientX, clientY: 100, pointerType: 'mouse' } as PointerEvent<HTMLButtonElement>;
}

function card() {
  return {
    offsetWidth: 160, offsetHeight: 100, getBoundingClientRect: vi.fn(),
    style: { transform: '', transition: '', removeProperty: vi.fn() },
  } as unknown as HTMLDivElement;
}

beforeEach(() => {
  hooks.refs = [];
  hooks.value = undefined;
  vi.stubGlobal('window', { innerWidth: 1200, innerHeight: 800 });
});
afterEach(() => vi.unstubAllGlobals());

describe('跟随鼠标的提示卡', () => {
  it('只在触发元素通过溢出判断后展示提示', () => {
    const element = card();
    const cell = Object.assign(button(240), { scrollWidth: 120, clientWidth: 120 });
    const canShow = (target: HTMLButtonElement) => target.scrollWidth > target.clientWidth;
    const hint = render(element);
    hint.bindTrigger('完整文本', canShow).onPointerEnter?.(pointer(cell, 240));
    expect(render(element).active).toBeUndefined();

    cell.clientWidth = 80;
    hint.bindTrigger('被截断文本', canShow).onPointerEnter?.(pointer(cell, 240));
    expect(render(element).active).toBe('被截断文本');
  });

  it('打开时先定位，后续移动才启用过渡，隐藏后再打开仍直接定位', () => {
    const element = card();
    const cell = button(240);
    let hint = render(element);
    hint.bindTrigger('第一格').onPointerEnter?.(pointer(cell, 240));
    hint = render(element);
    expect(element.style.transform).toBe('translate(252px, 112px)');
    expect(element.style.transition).toBe('none');

    hint.bindTrigger('第一格').onPointerMove?.(pointer(cell, 260));
    expect(element.style.removeProperty).toHaveBeenCalledWith('transition');
    expect(element.style.transform).toBe('translate(272px, 112px)');

    hint.hide();
    hint = render(element);
    expect(element.hidden).toBe(true);
    hint.bindTrigger('第二格').onPointerEnter?.(pointer(button(500), 500));
    render(element);
    expect(element.style.transform).toBe('translate(512px, 112px)');
    expect(element.style.transition).toBe('none');
  });

  it('点击换格造成旧格失焦时，保留当前鼠标提示', () => {
    const element = card();
    const previous = button(240);
    const current = button(500);
    let hint = render(element);
    hint.bindTrigger('第一格').onFocus?.({ currentTarget: previous } as FocusEvent<HTMLButtonElement>);
    hint = render(element);
    hint.bindTrigger('第二格').onPointerEnter?.(pointer(current, 500));
    hint.bindTrigger('第一格').onBlur?.({ currentTarget: previous } as FocusEvent<HTMLButtonElement>);
    hint.bindTrigger('第二格').onFocus?.({ currentTarget: current } as FocusEvent<HTMLButtonElement>);
    hint = render(element);
    expect(hint.active).toBe('第二格');
    expect(element.hidden).toBe(false);
    expect(element.style.transform).toBe('translate(512px, 112px)');
  });
});
