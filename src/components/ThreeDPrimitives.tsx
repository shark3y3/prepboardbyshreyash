import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { m, useSpring } from 'motion/react';
import { motionTokens, useReducedMotionPreference } from '../lib/motion';

export function TiltCard({
  children,
  className = '',
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotionPreference();
  const [active, setActive] = useState(false);
  const rotateX = useSpring(0, motionTokens.spring.soft);
  const rotateY = useSpring(0, motionTokens.spring.soft);
  const depthX = useSpring(0, motionTokens.spring.soft);
  const depthY = useSpring(0, motionTokens.spring.soft);
  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || reduced || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    rotateX.set(-y * 6);
    rotateY.set(x * 6);
    depthX.set(x * 8);
    depthY.set(y * 8);
    setActive(true);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
    depthX.set(0);
    depthY.set(0);
    setActive(false);
  };
  return (
    <m.div
      className={`tilt-card ${active ? 'is-tilting' : ''} ${className}`}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, perspective: 900 }}
    >
      <m.div className="tilt-card-inner" style={{ x: depthX, y: depthY }}>
        {children}
      </m.div>
    </m.div>
  );
}

export function FlipCard({
  front,
  back,
  label,
  flipped: controlledFlipped,
  onFlip,
}: {
  front: ReactNode;
  back: ReactNode;
  label: string;
  flipped?: boolean;
  onFlip?: () => void;
}) {
  const reduced = useReducedMotionPreference();
  const [flipped, setFlipped] = useState(false);
  const isFlipped = controlledFlipped ?? flipped;
  const toggle = () => {
    if (onFlip) onFlip();
    else setFlipped((value) => !value);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    toggle();
  };
  return (
    <div
      className={`flip-card ${isFlipped ? 'is-flipped' : ''}`}
      tabIndex={0}
      role="button"
      aria-label={`${label}. ${isFlipped ? 'Show question' : 'Show answer'}`}
      onClick={toggle}
      onKeyDown={onKeyDown}
    >
      <m.div
        className="flip-card-track"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: reduced ? 0 : 0.45, ease: motionTokens.easing }}
      >
        <div className="flip-card-face flip-card-front">{front}</div>
        <div className="flip-card-face flip-card-back">{back}</div>
      </m.div>
    </div>
  );
}
