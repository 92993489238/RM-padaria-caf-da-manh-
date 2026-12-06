/**
 * Motor leve para animações declarativas [data-canva-text] e [data-canva-btn]:
 * - IntersectionObserver para modos: "entrando" | "saindo" | "ambos"
 * - Suporte a repetição (data-anim-repeat="true")
 * - Efeito magnético sutil no cursor (desktop)
 * - Expansão + partículas ao clicar em botões
 * - Respeito total a prefers-reduced-motion
 */

let particleLayer: HTMLDivElement | null = null;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getParticleLayer(): HTMLDivElement {
  if (particleLayer && document.body.contains(particleLayer)) {
    return particleLayer;
  }
  const layer = document.createElement('div');
  layer.className = 'canva-particle-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  particleLayer = layer;
  return layer;
}

export function spawnCanvaParticles(
  clientX: number,
  clientY: number,
  accentColor?: string,
): void {
  if (prefersReducedMotion()) return;
  const layer = getParticleLayer();
  const baseColor =
    accentColor ||
    getComputedStyle(document.documentElement)
      .getPropertyValue('--brand-accent')
      .trim() ||
    '#D99B38';

  const count = 10;
  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'canva-particle';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const distance = 22 + Math.random() * 26;
    const dx = Math.round(Math.cos(angle) * distance);
    const dy = Math.round(Math.sin(angle) * distance);
    const size = 4 + Math.round(Math.random() * 3);

    dot.style.left = `${clientX - size / 2}px`;
    dot.style.top = `${clientY - size / 2}px`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.backgroundColor = i % 3 === 0 ? '#FFF7E2' : baseColor;
    dot.style.setProperty('--p-dx', `${dx}px`);
    dot.style.setProperty('--p-dy', `${dy}px`);

    layer.appendChild(dot);
    window.setTimeout(() => {
      dot.remove();
    }, 660);
  }
}

export function triggerButtonPop(btn: HTMLElement): void {
  if (prefersReducedMotion()) return;
  btn.classList.remove('canva-btn-popped');
  // Force reflow to restart pop cleanly on rapid clicks
  void btn.offsetWidth;
  btn.classList.add('canva-btn-popped');
  window.setTimeout(() => {
    btn.classList.remove('canva-btn-popped');
  }, 360);
}

export function initCanvaMotionEngine(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const reduced = prefersReducedMotion();
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const markEntered = (el: HTMLElement) => {
    el.setAttribute('data-anim-state', 'in');
    window.setTimeout(() => {
      if (el.getAttribute('data-anim-state') === 'in') {
        el.setAttribute('data-anim-entered', 'true');
      }
    }, 520);
  };

  const updateElementState = (el: HTMLElement, isIntersecting: boolean) => {
    if (reduced) {
      el.setAttribute('data-anim-state', 'in');
      el.setAttribute('data-anim-entered', 'true');
      return;
    }

    const mode = el.getAttribute('data-anim-mode') || 'entrando';
    const repeat = el.getAttribute('data-anim-repeat') === 'true';
    const current = el.getAttribute('data-anim-state') || 'idle';

    if (mode === 'entrando') {
      if (isIntersecting) {
        if (current !== 'in') markEntered(el);
      } else if (repeat && current === 'in') {
        el.removeAttribute('data-anim-entered');
        el.setAttribute('data-anim-state', 'idle');
      }
      return;
    }

    if (mode === 'saindo') {
      if (isIntersecting) {
        if (current !== 'in') markEntered(el);
      } else if (current === 'in') {
        el.removeAttribute('data-anim-entered');
        el.setAttribute('data-anim-state', 'out');
      }
      return;
    }

    // mode === 'ambos'
    if (isIntersecting) {
      if (current !== 'in') markEntered(el);
    } else if (current === 'in') {
      el.removeAttribute('data-anim-entered');
      el.setAttribute('data-anim-state', 'out');
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target as HTMLElement;
        updateElementState(el, entry.isIntersecting);
      });
    },
    {
      threshold: 0.05,
      rootMargin: '0px 0px -16px 0px',
    },
  );

  const observed = new WeakSet<Element>();

  const scanTargets = () => {
    const targets = document.querySelectorAll<HTMLElement>(
      '[data-canva-btn], [data-canva-observe="true"]',
    );
    targets.forEach((el) => {
      if (observed.has(el)) return;
      observed.add(el);

      if (reduced) {
        el.setAttribute('data-anim-state', 'in');
        el.setAttribute('data-anim-entered', 'true');
        return;
      }

      const trigger = el.getAttribute('data-anim-trigger') || 'scroll';
      if (trigger === 'mount') {
        if (!el.hasAttribute('data-anim-state')) {
          el.setAttribute('data-anim-state', 'idle');
        }
        window.setTimeout(() => {
          requestAnimationFrame(() => {
            markEntered(el);
          });
        }, 160);
      } else {
        if (!el.hasAttribute('data-anim-state')) {
          el.setAttribute('data-anim-state', 'idle');
        }
        observer.observe(el);
      }
    });
  };

  scanTargets();

  const mutationObserver = new MutationObserver(() => {
    scanTargets();
  });
  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Delegated click handler for pop & particles on any [data-canva-btn]
  const handleClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>('[data-canva-btn]');
    if (!btn) return;

    const effects = (btn.getAttribute('data-canva-btn') || '').split(/\s+/);
    if (effects.includes('pop')) {
      triggerButtonPop(btn);
    }
    if (effects.includes('particles')) {
      const rect = btn.getBoundingClientRect();
      const x = event.clientX || rect.left + rect.width / 2;
      const y = event.clientY || rect.top + rect.height / 2;
      const accent = btn.style.backgroundColor || undefined;
      spawnCanvaParticles(x, y, accent);
    }
  };

  // Delegated magnetic hover tracking on desktop
  let activeMagneticBtn: HTMLElement | null = null;

  const handlePointerMove = (event: PointerEvent) => {
    if (reduced || !finePointer) return;
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>('[data-canva-btn~="magnetic"]');

    if (activeMagneticBtn && activeMagneticBtn !== btn) {
      activeMagneticBtn.style.setProperty('--canva-mag-x', '0px');
      activeMagneticBtn.style.setProperty('--canva-mag-y', '0px');
      activeMagneticBtn = null;
    }

    if (!btn) return;
    activeMagneticBtn = btn;
    const rect = btn.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const maxOffset = 4;
    const magX = Math.max(-maxOffset, Math.min(maxOffset, relX * maxOffset));
    const magY = Math.max(-maxOffset, Math.min(maxOffset, relY * maxOffset));

    btn.style.setProperty('--canva-mag-x', `${magX.toFixed(2)}px`);
    btn.style.setProperty('--canva-mag-y', `${magY.toFixed(2)}px`);
  };

  const handlePointerLeaveWindow = () => {
    if (activeMagneticBtn) {
      activeMagneticBtn.style.setProperty('--canva-mag-x', '0px');
      activeMagneticBtn.style.setProperty('--canva-mag-y', '0px');
      activeMagneticBtn = null;
    }
  };

  document.addEventListener('click', handleClick, { passive: true });
  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('blur', handlePointerLeaveWindow);

  return () => {
    observer.disconnect();
    mutationObserver.disconnect();
    document.removeEventListener('click', handleClick);
    document.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('blur', handlePointerLeaveWindow);
    if (particleLayer) {
      particleLayer.remove();
      particleLayer = null;
    }
  };
}
