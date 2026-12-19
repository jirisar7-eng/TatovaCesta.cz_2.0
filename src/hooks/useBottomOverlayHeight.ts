import { useEffect, useRef } from 'react';

/**
 * Publikuje skutečnou výšku pevného prvku u spodního okraje (cookie banner,
 * PWA výzva) do CSS proměnné na <html>. Plovoucí tlačítko „Zeptat se Sofie“
 * se podle ní posune výš, aby nikdy nezakrývalo obsah, který nejde posunout
 * (tlačítka cookie banneru apod.). Po skrytí prvku se proměnná odstraní.
 */
export function useBottomOverlayHeight(cssVar: string, active: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!active || !el) {
      root.style.removeProperty(cssVar);
      return;
    }
    const update = () => {
      root.style.setProperty(cssVar, `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty(cssVar);
    };
  }, [cssVar, active]);

  return ref;
}

export const COOKIE_BANNER_HEIGHT_VAR = '--tatovacesta-cookie-banner-height';
export const PWA_PROMPT_HEIGHT_VAR = '--tatovacesta-pwa-prompt-height';
