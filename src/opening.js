import {openingStyles} from './opening-styles.js';

const styles = ['typewriter', 'drop', 'rush', 'aurora', 'curtain', 'gilded', 'moon', 'ripple'];
const active = new WeakMap();

/**
 * Play a title over one container, or in a modal for a full-page opening.
 * @param {string|HTMLElement|null} selector - A container, its selector or null for the viewport
 * @param {import('./effects.js').OpeningOptions} [options]
 * @returns {import('./effects.js').EffectControl|null}
 */
export function opening(selector, options = {}) {
  const full = selector === null;
  const target = full ? document.body : typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!(target instanceof HTMLElement)) return null;
  const text = String(options.text ?? (full ? document.title : target.textContent)).trim();
  if (!text && !options.logo) return null;
  const style = styles.includes(options.style) ? options.style : 'rush';
  const speed = Number.isFinite(options.speed) ? Math.min(4, Math.max(.25, options.speed)) : 1;
  const motion = options.respectMotionPreference === false ? null : window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const letters = options.logo ? [''] : typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(text), part => part.segment)
    : Array.from(text);
  // Keep the original rhythm for short titles and bound the wait for long ones.
  const rush = style === 'rush';
  const stagger = Math.min(rush ? 20 : 78, (rush ? 240 : 1400) / Math.max(1, letters.length - 1));
  const delay = i => ((rush ? 520 : 0) + stagger * i) / speed;
  const last = delay(letters.length - 1);

  let shell, stage, restorePosition, timer, started, remaining;
  let paused = false, destroyed = false;

  function stop() {
    if (!shell) return;
    clearTimeout(timer);
    motion?.removeEventListener('change', finish);
    active.delete(target);
    if (full && shell.open) shell.close();
    shell.remove();
    if (restorePosition !== undefined && target.style.position === 'relative') target.style.position = restorePosition;
    shell = stage = restorePosition = undefined;
    paused = false;
  }

  function finish() {
    if (!shell) return;
    stop();
    options.onComplete?.();
  }

  function arm() {
    started = performance.now();
    timer = setTimeout(finish, remaining);
  }

  function restart() {
    if (destroyed) return;
    active.get(target)?.stop();
    if (motion?.matches) {
      options.onComplete?.();
      return;
    }
    active.set(target, control);
    shell = document.createElement(full ? 'dialog' : 'div');
    shell.dataset.dommaOpening = style;
    shell.setAttribute('aria-label', text || 'Opening');
    if (full) {
      shell.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden';
      shell.oncancel = event => { event.preventDefault(); finish(); };
    } else {
      if (getComputedStyle(target).position === 'static') {
        restorePosition = target.style.position;
        target.style.position = 'relative';
      }
      shell.setAttribute('role', 'group');
      shell.style.cssText = 'position:absolute;inset:0;z-index:10;overflow:hidden;border-radius:inherit';
    }
    const host = document.createElement('div');
    const shadow = host.attachShadow({mode: 'open'});
    const sheet = document.createElement('style');
    sheet.textContent = openingStyles;
    stage = document.createElement('div');
    stage.className = 'stage ' + style;
    stage.classList.toggle('no-star', options.star === false);
    stage.style.setProperty('--last-letter', last + 'ms');
    stage.style.setProperty('--speed', String(speed));
    const title = document.createElement('div');
    title.setAttribute('aria-hidden', 'true');
    if (options.fontFamily) title.style.fontFamily = options.fontFamily;
    for (const [i, letter] of letters.entries()) {
      const glyph = document.createElement('span');
      glyph.textContent = letter;
      glyph.style.animationDelay = delay(i) + 'ms';
      if (options.logo) {
        const image = document.createElement('img');
        image.alt = text;
        image.src = options.logo;
        glyph.append(image);
      }
      title.append(glyph);
    }
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = options.skipLabel || 'Skip intro';
    stage.append(title, skip);
    stage.onclick = finish;
    stage.onanimationend = event => {
      if (event.target === stage && event.animationName === 'opening-fade') finish();
    };
    shadow.append(sheet, stage);
    shell.append(host);
    target.append(shell);
    if (full) {
      if (shell.showModal) shell.showModal();
      else shell.setAttribute('open', '');
    }
    if (!options.logo && title.offsetWidth > host.clientWidth * .86) {
      const size = parseFloat(getComputedStyle(title).fontSize);
      if (size) title.style.setProperty('--fit', (86 * size / title.offsetWidth) + 'cqw');
    }
    motion?.addEventListener('change', finish);
    // Fallback when animations are suppressed or the target leaves the document.
    remaining = last + 2500 / speed;
    arm();
    options.onStart?.();
  }

  const control = {
    pause() {
      if (!stage || paused) return;
      clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - started));
      stage.classList.add('paused');
      paused = true;
    },
    resume() {
      if (!stage || !paused) return;
      stage.classList.remove('paused');
      paused = false;
      arm();
    },
    stop,
    restart,
    destroy() { destroyed = true; stop(); },
    isRunning: () => !!stage && !paused,
    isPaused: () => paused
  };
  if (options.autoStart !== false) restart();
  return control;
}
