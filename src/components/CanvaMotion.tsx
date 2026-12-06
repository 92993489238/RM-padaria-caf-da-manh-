import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { initCanvaMotionEngine } from '../utils/canvaMotionEngine';

export type CanvaTextVariant =
  | 'teclado'
  | 'subir'
  | 'deslocar'
  | 'mesclar'
  | 'bloco'
  | 'explosao';

export type CanvaAnimMode = 'entrando' | 'saindo' | 'ambos';
export type CanvaAnimTrigger = 'mount' | 'scroll';

interface CanvaTextProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  text: string;
  variant: CanvaTextVariant;
  mode?: CanvaAnimMode;
  trigger?: CanvaAnimTrigger;
  repeat?: boolean;
  granularity?: 'char' | 'word';
  delayMs?: number;
  staggerMs?: number;
  replayKey?: number;
  className?: string;
  style?: React.CSSProperties;
}

function getBurstVector(index: number) {
  const angle = ((index * 137.5) % 360) * (Math.PI / 180);
  const radius = 20 + ((index * 13) % 24);
  const x = Math.round(Math.cos(angle) * radius);
  const y = Math.round(Math.sin(angle) * radius);
  const rot = ((index % 5) - 2) * 8;
  const scale = index % 2 === 0 ? 1.32 : 0.72;
  return { x, y, rot, scale };
}

export const CanvaText: React.FC<CanvaTextProps> = ({
  as = 'span',
  text,
  variant,
  mode = 'entrando',
  trigger = 'scroll',
  repeat = false,
  granularity,
  delayMs = 0,
  staggerMs,
  replayKey = 0,
  className,
  style,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const [animState, setAnimState] = useState<'idle' | 'in' | 'out'>(
    prefersReducedMotion ? 'in' : 'idle',
  );
  const [showCursor, setShowCursor] = useState(false);

  const resolvedGranularity: 'char' | 'word' =
    granularity ??
    (variant === 'teclado' || variant === 'explosao'
      ? text.length > 100
        ? 'word'
        : 'char'
      : text.length > 85
        ? 'word'
        : 'char');

  const resolvedStagger =
    staggerMs ??
    (resolvedGranularity === 'word'
      ? 55
      : variant === 'teclado'
        ? 40
        : variant === 'subir'
          ? 24
          : variant === 'explosao'
            ? 20
            : 22);

  const tokens = useMemo(() => {
    const words = text.split(' ');
    let runningIndex = 0;

    return words.map((word, wordIdx) => {
      const chars =
        resolvedGranularity === 'word' ? [word] : Array.from(word);
      const items = chars.map((ch) => {
        const idx = runningIndex;
        runningIndex += 1;
        return { ch, idx };
      });
      return { word, wordIdx, items, totalWords: words.length };
    });
  }, [text, resolvedGranularity]);

  const totalUnits = useMemo(
    () => tokens.reduce((acc, w) => acc + w.items.length, 0),
    [tokens],
  );

  // Trigger mount or IntersectionObserver scroll lifecycle
  useEffect(() => {
    if (prefersReducedMotion) {
      setAnimState('in');
      return;
    }

    setAnimState('idle');

    if (trigger === 'mount') {
      let cancelled = false;
      let timer: number | undefined;
      const start = () => {
        if (cancelled) return;
        // Brief paint delay so mount animations play visibly after initial render
        timer = window.setTimeout(() => {
          if (!cancelled) {
            requestAnimationFrame(() => {
              if (!cancelled) setAnimState('in');
            });
          }
        }, 180);
      };

      start();
      return () => {
        cancelled = true;
        if (timer !== undefined) window.clearTimeout(timer);
      };
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setAnimState((prev) => {
            if (mode === 'entrando') {
              if (entry.isIntersecting) return 'in';
              return repeat && prev === 'in' ? 'idle' : prev;
            }
            if (mode === 'saindo') {
              if (entry.isIntersecting) return 'in';
              return prev === 'in' ? 'out' : prev;
            }
            // ambos
            if (entry.isIntersecting) return 'in';
            return prev === 'in' ? 'out' : prev;
          });
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mode, prefersReducedMotion, repeat, trigger, replayKey]);

  // Show temporary Canva-style typing cursor while "teclado" is typing
  useEffect(() => {
    if (variant !== 'teclado' || prefersReducedMotion) {
      setShowCursor(false);
      return;
    }
    if (animState === 'in') {
      setShowCursor(true);
      const maxInDelay = Math.min(totalUnits * resolvedStagger, 1200);
      const totalDuration = delayMs + maxInDelay + 550;
      const timer = window.setTimeout(() => {
        setShowCursor(false);
      }, totalDuration);
      return () => window.clearTimeout(timer);
    }
    setShowCursor(false);
  }, [animState, delayMs, prefersReducedMotion, resolvedStagger, totalUnits, variant]);

  const Tag = as as React.ElementType;

  if (prefersReducedMotion) {
    return (
      <Tag className={className} style={style}>
        {text}
      </Tag>
    );
  }

  if (variant === 'bloco') {
    return (
      <Tag
        ref={ref}
        data-canva-text="bloco"
        data-anim-mode={mode}
        data-anim-state={animState}
        className={className}
        style={{
          ...style,
          ['--canva-block-delay' as string]: `${delayMs}ms`,
        }}
      >
        <span className="canva-block-wipe">
          <span className="canva-block-content">{text}</span>
          <span className="canva-block-bar" aria-hidden="true" />
        </span>
      </Tag>
    );
  }

  return (
    <Tag
      ref={ref}
      aria-label={text}
      data-canva-text={variant}
      data-anim-mode={mode}
      data-anim-state={animState}
      className={className}
      style={style}
    >
      {tokens.map(({ wordIdx, items, totalWords }) => (
        <React.Fragment key={`${replayKey}-${wordIdx}`}>
          <span className="canva-word" aria-hidden="true">
            {items.map(({ ch, idx }) => {
              const maxCap = variant === 'teclado' ? 1200 : 900;
              const inDelay = delayMs + Math.min(idx * resolvedStagger, maxCap);
              const outDelay = Math.min(
                (totalUnits - idx - 1) * Math.min(resolvedStagger, 16),
                260,
              );
              const burst =
                variant === 'explosao' ? getBurstVector(idx) : undefined;

              const charSpan = (
                <span
                  key={idx}
                  className="canva-char"
                  data-parity={idx % 2 === 0 ? 'even' : 'odd'}
                  style={{
                    ['--canva-delay' as string]: `${inDelay}ms`,
                    ['--canva-out-delay' as string]: `${outDelay}ms`,
                    ...(burst
                      ? {
                          ['--burst-x' as string]: `${burst.x}px`,
                          ['--burst-y' as string]: `${burst.y}px`,
                          ['--burst-rot' as string]: `${burst.rot}deg`,
                          ['--burst-scale' as string]: `${burst.scale}`,
                        }
                      : {}),
                  }}
                >
                  {ch}
                </span>
              );

              return variant === 'subir' ? (
                <span key={idx} className="canva-mask">
                  {charSpan}
                </span>
              ) : (
                charSpan
              );
            })}
          </span>
          {wordIdx < totalWords - 1 ? ' ' : null}
        </React.Fragment>
      ))}
      {showCursor && <span className="canva-type-cursor" aria-hidden="true" />}
    </Tag>
  );
};

export const CanvaMotionInitializer: React.FC = () => {
  useEffect(() => {
    const cleanup = initCanvaMotionEngine();
    return cleanup;
  }, []);

  return null;
};
