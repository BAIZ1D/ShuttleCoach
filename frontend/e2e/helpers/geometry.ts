import { expect, type Page } from '@playwright/test';

export interface LayoutGeometryOptions {
  safeTop: number;
  safeBottom: number;
  surfaceName: string;
  scopeSelector?: string;
}

interface GeometryReport {
  violations: string[];
  checkedControls: number;
  scrollWidth: number;
  innerWidth: number;
  innerHeight: number;
}

/**
 * Mathematically asserts layout geometry invariants for the active UI surface:
 * 1. Zero horizontal overflow (`scrollWidth <= innerWidth + 1`)
 * 2. Zero viewport & safe-area clipping (handling scrollable panels cleanly)
 * 3. Zero sibling bounding-box overlap (> 1px on both axes)
 * 4. Tiered minimum touch-target heights:
 *    - >= 32px (`31.5px` tolerance) for compact header playstyle pills
 *    - >= 44px (`43.5px` tolerance) for primary, dock, drawer, and modal controls
 */
export async function assertLayoutGeometry(
  page: Page,
  options: LayoutGeometryOptions
): Promise<void> {
  const report = await page.evaluate((opts: LayoutGeometryOptions): GeometryReport => {
    const violations: string[] = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;

    if (scrollWidth > vw + 1) {
      violations.push(
        `[overflow] documentElement.scrollWidth (${scrollWidth}) > window.innerWidth (${vw})`
      );
    }

    const describeEl = (el: Element): string => {
      const tag = el.tagName.toLowerCase();
      const testId = el.getAttribute('data-testid');
      if (testId) return `${tag}[data-testid="${testId}"]`;
      const aria = el.getAttribute('aria-label');
      if (aria) return `${tag}[aria-label="${aria.slice(0, 32)}"]`;
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 28);
      return text ? `${tag}("${text}")` : tag;
    };

    const isElementVisible = (el: HTMLElement): boolean => {
      if (el.closest('[aria-hidden="true"]') || el.closest('[inert]')) {
        return false;
      }
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        Number.parseFloat(style.opacity) === 0
      ) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width >= 1 && rect.height >= 1;
    };

    // Resolve the active surface root
    let root: Element | null = null;
    if (opts.scopeSelector) {
      root = document.querySelector(opts.scopeSelector);
    } else {
      const settingsPanel = document.querySelector('[data-testid="settings-drawer-panel"]');
      const strokePanel = document.querySelector('[data-testid="stroke-sheet-panel"]');
      const dialog = document.querySelector('[role="dialog"]');
      const coachingDrawerContent = document.querySelector('[data-testid="coaching-drawer-content"]');

      if (settingsPanel) {
        root = settingsPanel;
      } else if (strokePanel) {
        root = strokePanel;
      } else if (dialog) {
        root = dialog;
      } else if (coachingDrawerContent) {
        root = coachingDrawerContent.closest('section') ?? coachingDrawerContent;
      } else {
        root = document.querySelector('main') ?? document.body;
      }
    }

    if (!root) {
      violations.push(`[scope] Could not locate root element for ${opts.surfaceName}`);
      return {
        violations,
        checkedControls: 0,
        scrollWidth,
        innerWidth: vw,
        innerHeight: vh,
      };
    }

    const findScrollContainer = (
      el: HTMLElement
    ): { el: HTMLElement; axis: 'x' | 'y' } | null => {
      let cur: HTMLElement | null = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const style = window.getComputedStyle(cur);
        const canScrollX =
          style.overflowX === 'auto' || style.overflowX === 'scroll';
        const canScrollY =
          style.overflowY === 'auto' || style.overflowY === 'scroll';
        if (canScrollX && canScrollY) {
          const isHorizontalStrip =
            cur.scrollWidth > cur.clientWidth + 1 &&
            cur.scrollHeight <= cur.clientHeight + 1 &&
            style.display.includes('flex') &&
            style.flexDirection === 'row' &&
            style.flexWrap === 'nowrap';
          return { el: cur, axis: isHorizontalStrip ? 'x' : 'y' };
        }
        if (canScrollX) {
          return { el: cur, axis: 'x' };
        }
        if (canScrollY) {
          return { el: cur, axis: 'y' };
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const rawControls = Array.from(
      root.querySelectorAll('button, select, a[href], [role="button"]')
    );
    const visibleControls = rawControls.filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && isElementVisible(node)
    );

    const checkedScrollContainers = new Set<HTMLElement>();
    const byParent = new Map<HTMLElement, Array<{ el: HTMLElement; rect: DOMRect }>>();

    for (const el of visibleControls) {
      const rect = el.getBoundingClientRect();
      const label = describeEl(el);
      const scrollParent = findScrollContainer(el);

      if (scrollParent) {
        const containerEl = scrollParent.el;
        const containerRect = containerEl.getBoundingClientRect();

        if (!checkedScrollContainers.has(containerEl)) {
          checkedScrollContainers.add(containerEl);
          if (containerRect.left < -1 || containerRect.right > vw + 1) {
            violations.push(
              `[scroll-container-clip-x] ${describeEl(containerEl)} rect=[${containerRect.left.toFixed(1)}, ${containerRect.right.toFixed(1)}] outside [0, ${vw}]`
            );
          }
          const containerStyle = window.getComputedStyle(containerEl);
          const padTop = Number.parseFloat(containerStyle.paddingTop) || 0;
          const padBottom = Number.parseFloat(containerStyle.paddingBottom) || 0;
          const effectiveTop = containerRect.top + padTop;
          const effectiveBottom = containerRect.bottom - padBottom;

          if (opts.safeTop > 0 && effectiveTop < opts.safeTop - 1) {
            violations.push(
              `[scroll-container-safe-top] ${describeEl(containerEl)} effectiveTop=${effectiveTop.toFixed(1)} < safeTop=${opts.safeTop}`
            );
          }
          if (opts.safeBottom > 0 && effectiveBottom > vh - opts.safeBottom + 1) {
            violations.push(
              `[scroll-container-safe-bottom] ${describeEl(containerEl)} effectiveBottom=${effectiveBottom.toFixed(1)} > vh-safeBottom=${vh - opts.safeBottom}`
            );
          }
        }

        if (scrollParent.axis === 'x') {
          // Horizontal scroll strip (e.g. inline-shot-strip): enforce vertical safe-area bounds;
          // page-level scrollWidth <= vw + 1 enforces zero global horizontal overflow.
          if (opts.safeTop > 0 && rect.top < opts.safeTop - 1) {
            violations.push(
              `[scroll-x-child-safe-top] ${label} top=${rect.top.toFixed(1)} < safeTop=${opts.safeTop}`
            );
          }
          if (opts.safeBottom > 0 && rect.bottom > vh - opts.safeBottom + 1) {
            violations.push(
              `[scroll-x-child-safe-bottom] ${label} bottom=${rect.bottom.toFixed(1)} > vh-safeBottom=${vh - opts.safeBottom}`
            );
          }
        } else {
          // Vertical scroll panel: zero horizontal clipping inside scrollable panel
          if (
            rect.left < Math.max(-1, containerRect.left - 1) ||
            rect.right > Math.min(vw + 1, containerRect.right + 1)
          ) {
            violations.push(
              `[scroll-child-clip-x] ${label} rect=[${rect.left.toFixed(1)}, ${rect.right.toFixed(1)}] outside container=[${containerRect.left.toFixed(1)}, ${containerRect.right.toFixed(1)}]`
            );
          }

          // Top-of-scroll safe-area clearance when scrolled to top and visible in scrollport
          const inScrollport =
            rect.bottom > containerRect.top + 1 && rect.top < containerRect.bottom - 1;
          if (
            inScrollport &&
            containerEl.scrollTop <= 1 &&
            opts.safeTop > 0 &&
            rect.top < opts.safeTop - 1
          ) {
            violations.push(
              `[scroll-child-safe-top] ${label} top=${rect.top.toFixed(1)} < safeTop=${opts.safeTop}`
            );
          }
        }
      } else {
        // Non-scrollable shell / modal control: strict viewport + safe-area bounds
        if (rect.left < -1) {
          violations.push(
            `[clip-left] ${label} left=${rect.left.toFixed(1)} < 0`
          );
        }
        if (rect.right > vw + 1) {
          violations.push(
            `[clip-right] ${label} right=${rect.right.toFixed(1)} > vw=${vw}`
          );
        }
        if (rect.top < opts.safeTop - 1) {
          violations.push(
            `[clip-safe-top] ${label} top=${rect.top.toFixed(1)} < safeTop=${opts.safeTop}`
          );
        }
        if (rect.bottom > vh - opts.safeBottom + 1) {
          violations.push(
            `[clip-safe-bottom] ${label} bottom=${rect.bottom.toFixed(1)} > vh-safeBottom=${vh - opts.safeBottom}`
          );
        }
      }

      // Tiered minimum touch-target heights
      const testId = el.getAttribute('data-testid') ?? '';
      const isCompactPlaystylePill = testId.startsWith('persona-pill-');
      const minHeight = isCompactPlaystylePill ? 31.5 : 43.5;
      if (rect.height < minHeight) {
        violations.push(
          `[touch-target] ${label} height=${rect.height.toFixed(1)}px < ${isCompactPlaystylePill ? 32 : 44}px`
        );
      }

      // Group siblings by immediate parent for overlap checks
      if (el.parentElement) {
        const list = byParent.get(el.parentElement) ?? [];
        list.push({ el, rect });
        byParent.set(el.parentElement, list);
      }
    }

    // Sibling bounding-box overlap check (> 1px on both X and Y)
    for (const [, siblings] of byParent) {
      for (let i = 0; i < siblings.length; i += 1) {
        for (let j = i + 1; j < siblings.length; j += 1) {
          const a = siblings[i];
          const b = siblings[j];
          const overlapX =
            Math.min(a.rect.right, b.rect.right) -
            Math.max(a.rect.left, b.rect.left);
          const overlapY =
            Math.min(a.rect.bottom, b.rect.bottom) -
            Math.max(a.rect.top, b.rect.top);
          if (overlapX > 1 && overlapY > 1) {
            violations.push(
              `[overlap] ${describeEl(a.el)} overlaps ${describeEl(b.el)} by ${overlapX.toFixed(1)}x${overlapY.toFixed(1)}px`
            );
          }
        }
      }
    }

    return {
      violations,
      checkedControls: visibleControls.length,
      scrollWidth,
      innerWidth: vw,
      innerHeight: vh,
    };
  }, options);

  expect(
    report.violations,
    `Layout geometry violations on ${options.surfaceName} (viewport ${report.innerWidth}x${report.innerHeight}, safeTop=${options.safeTop}, safeBottom=${options.safeBottom}, checked=${report.checkedControls} controls):\n${report.violations.join('\n')}`
  ).toEqual([]);
}
