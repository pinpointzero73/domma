import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import effects, {opening} from './effects.js';

describe('Domma.effects.opening', () => {
  let target, motion;
  const overlay = () => document.querySelector('[data-domma-opening]');
  const scene = () => overlay().firstChild.shadowRoot.querySelector('.stage');

  beforeEach(() => {
    vi.useFakeTimers();
    motion = Object.assign(new EventTarget(), {matches: false});
    vi.stubGlobal('matchMedia', () => motion);
    target = document.createElement('section');
    target.id = 'stage';
    target.style.position = 'static';
    target.textContent = 'Original title';
    document.body.append(target);
  });

  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each(['rush', 'drop', 'typewriter', 'aurora', 'curtain', 'gilded', 'moon', 'ripple'])(
    'plays %s without replacing existing content', style => {
      const first = target.firstChild;
      const done = vi.fn();
      const effect = effects.opening('#stage', {style, onComplete: done});
      expect(scene().classList.contains(style)).toBe(true);
      expect(scene().querySelector('div').textContent).toBe('Original title');
      expect(target.style.position).toBe('relative');
      scene().querySelector('button').click();
      expect(effect.isRunning()).toBe(false);
      expect(target.firstChild).toBe(first);
      expect(target.style.position).toBe('static');
      expect(overlay()).toBeNull();
      vi.runAllTimers();
      expect(done).toHaveBeenCalledTimes(1);
    }
  );

  it('uses plain text and keeps complex letters together', () => {
    const text = '<b>e\u0301🧑‍🚀</b>';
    const effect = opening(target, {text, star:false});
    expect(scene().querySelector('b')).toBeNull();
    expect(scene().querySelector('div').textContent).toBe(text);
    expect(scene().querySelectorAll('span')).toHaveLength(9);
    expect(scene().classList.contains('no-star')).toBe(true);
    effect.destroy();
    effect.restart();
    expect(overlay()).toBeNull();
  });

  it('can wait, pause across the fallback and resume without double completion', () => {
    const done = vi.fn();
    const effect = opening(target, {autoStart:false, onComplete:done});
    expect(overlay()).toBeNull();
    effect.restart();
    effect.pause();
    vi.advanceTimersByTime(9000);
    expect(effect.isPaused()).toBe(true);
    expect(done).not.toHaveBeenCalled();
    effect.resume();
    vi.advanceTimersByTime(5000);
    expect(done).toHaveBeenCalledTimes(1);
    expect(overlay()).toBeNull();
  });

  it('replaces only the current target and cleans up on motion preference changes', () => {
    const done = vi.fn();
    const old = opening(target, {onComplete:done});
    const next = opening(target, {text:'Logo', logo:'/logo.svg'});
    expect(old.isRunning()).toBe(false);
    expect(scene().querySelector('img').alt).toBe('Logo');
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
    expect(next.isRunning()).toBe(false);
    expect(done).not.toHaveBeenCalled();
    old.restart();
    expect(done).toHaveBeenCalledTimes(1);
    expect(overlay()).toBeNull();
    vi.advanceTimersByTime(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('skips missing targets and empty titles', () => {
    expect(opening('#missing')).toBeNull();
    expect(opening(target, {text:'  '})).toBeNull();
  });
});
