import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  Children,
  useRef,
  useState,
  useLayoutEffect,
} from 'react';
import { animate, m } from 'motion/react';
import { useEffect } from 'react';
import { motionTokens, reducedMotion, useReducedMotionPreference } from '../lib/motion';
import { usePrepStore } from '../store/usePrepStore';
import { TiltCard } from './ThreeDPrimitives';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: ReactNode;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', icon, loading = false, className = '', children, ...props },
  ref,
) {
  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion() || !window.matchMedia('(pointer: fine) and (hover: hover)').matches) {
      clearMagnetic(event);
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-4, Math.min(4, (event.clientX - bounds.left - bounds.width / 2) * 0.06));
    const y = Math.max(-4, Math.min(4, (event.clientY - bounds.top - bounds.height / 2) * 0.06));
    event.currentTarget.style.setProperty('--magnetic-x', `${x}px`);
    event.currentTarget.style.setProperty('--magnetic-y', `${y}px`);
  };
  const clearMagnetic = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.removeProperty('--magnetic-x');
    event.currentTarget.style.removeProperty('--magnetic-y');
  };
  return (
    <button
      ref={ref}
      className={`button button-${variant} ${variant === 'primary' ? 'button-magnetic' : ''} ${className}`}
      aria-busy={loading || undefined}
      disabled={loading || props.disabled}
      onPointerMove={handlePointerMove}
      onPointerLeave={clearMagnetic}
      {...props}
    >
      <span className="button-icon-slot" aria-hidden="true">
        {loading ? <span className="button-spinner" /> : icon}
      </span>
      {children}
    </button>
  );
});

export function PageHeading({
  title,
  description,
  eyebrow,
  action,
  titleStyle,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  action?: ReactNode;
  titleStyle?: React.CSSProperties;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 style={titleStyle}>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

export function Card({
  children,
  className = '',
  interactive = false,
  ...props
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  [key: string]: unknown;
}) {
  return (
    <section className={`card ${interactive ? 'card-interactive' : ''} ${className}`} {...props}>
      {children}
    </section>
  );
}

export function ProgressBar({
  value,
  label,
  className = '',
  delay = 0,
}: {
  value: number;
  label?: string;
  className?: string;
  delay?: number;
}) {
  const safeValue = Math.max(0, Math.min(100, value));
  const reduceMotion = useReducedMotionPreference();
  return (
    <div
      className={`progress-track ${className}`}
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
    >
      <m.div
        className="progress-fill"
        initial={reduceMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: safeValue / 100 }}
        transition={{
          duration: reduceMotion ? 0 : motionTokens.duration.ui,
          delay: reduceMotion ? 0 : delay,
          ease: motionTokens.easing,
        }}
      />
    </div>
  );
}

export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`badge ${className}`}>{children}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function LoadingState({ label = 'Loading content' }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="loading-skeleton" aria-hidden="true">
        <span className="skeleton loading-heading" />
        <span className="skeleton loading-description" />
        <div className="loading-stats">
          {Array.from({ length: 4 }, (_, index) => (
            <span className="skeleton loading-stat" key={index} />
          ))}
        </div>
        <span className="skeleton loading-section-heading" />
        <span className="skeleton loading-card" />
      </div>
    </div>
  );
}

export function ErrorState({
  message = 'This section could not be loaded. Try refreshing the page.',
}: {
  message?: string;
}) {
  return (
    <div className="error-state" role="alert">
      <strong>Something went wrong</strong>
      <p>{message}</p>
      <Button onClick={() => window.location.reload()}>Reload page</Button>
    </div>
  );
}

export function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  const threeDEffects = usePrepStore((state) => state.threeDEffects);
  return (
    <TiltCard disabled={threeDEffects === 'off'} className="stat-tilt">
      <div className="stat">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {detail && <span className="stat-detail">{detail}</span>}
      </div>
    </TiltCard>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action}
    </div>
  );
}

export function RevealOnce({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ ready: false, entered: false });
  const reduceMotion = useReducedMotionPreference();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reduceMotion) {
      setState({ ready: true, entered: true });
      return;
    }
    const bounds = element.getBoundingClientRect();
    if (bounds.top < window.innerHeight && bounds.bottom > 0) {
      setState({ ready: true, entered: true });
      return;
    }
    if (!('IntersectionObserver' in window)) {
      setState({ ready: true, entered: true });
      return;
    }
    setState({ ready: true, entered: false });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState({ ready: true, entered: true });
        observer.disconnect();
      },
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [reduceMotion]);

  return (
    <m.div
      ref={ref}
      className={className}
      initial={false}
      animate={
        state.ready && !state.entered
          ? { opacity: 0, y: motionTokens.distance }
          : { opacity: 1, y: 0 }
      }
      transition={{
        duration: reduceMotion ? 0 : motionTokens.duration.page,
        ease: motionTokens.easing,
      }}
    >
      {children}
    </m.div>
  );
}

export function AnimatedNumber({
  value,
  suffix = '',
  announce = true,
}: {
  value: number;
  suffix?: string;
  announce?: boolean;
}) {
  const [count, setCount] = useState(() => (reducedMotion() ? value : 0));
  const displayedValue = useRef(count);
  const reduceMotion = useReducedMotionPreference();
  useEffect(() => {
    if (reduceMotion) {
      displayedValue.current = value;
      setCount(value);
      return;
    }
    const controls = animate(displayedValue.current, value, {
      duration: motionTokens.duration.page,
      ease: motionTokens.easing,
      onUpdate: (current) => {
        displayedValue.current = current;
        setCount(Math.round(current));
      },
    });
    return () => controls.stop();
  }, [value, reduceMotion]);
  return (
    <>
      <m.span
        className="animated-number"
        key={value}
        initial={reduceMotion ? false : { y: 4, opacity: 0.75 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{
          duration: motionTokens.duration.micro,
          ease: motionTokens.easing,
        }}
        aria-hidden="true"
      >
        {count}
        <span>{suffix}</span>
      </m.span>
      <span className="sr-only" aria-live={announce ? 'polite' : undefined} aria-atomic="true">
        {value}
        {suffix}
      </span>
    </>
  );
}

export function StaggeredGrid({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const shouldReduce = useReducedMotionPreference();
  return (
    <m.div
      className={`grid ${className}`}
      style={style}
      initial={shouldReduce ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: motionTokens.stagger } },
      }}
    >
      {Children.map(children, (child, index) => (
        <m.div
          initial={shouldReduce || index >= 12 ? false : undefined}
          variants={{ hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }}
          transition={{
            duration: shouldReduce ? motionTokens.duration.micro : motionTokens.duration.ui,
            ease: motionTokens.easing,
          }}
        >
          {child}
        </m.div>
      ))}
    </m.div>
  );
}

export const CountUp = AnimatedNumber;

export function UndoToast({
  message,
  onUndo,
  onDismiss,
}: {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotionPreference();
  const remaining = useRef(5000);
  const deadline = useRef(0);
  const latest = useRef({ onUndo, onDismiss });
  latest.current = { onUndo, onDismiss };

  useEffect(() => {
    if (paused) return;
    deadline.current = Date.now() + remaining.current;
    const timer = window.setTimeout(() => latest.current.onDismiss(), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, deadline.current - Date.now());
    };
  }, [paused]);

  const dismiss = () => latest.current.onDismiss();

  return (
    <m.div
      className={`undo-toast ${paused ? 'is-paused' : ''}`}
      role="status"
      aria-live="polite"
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduceMotion
          ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
          : motionTokens.spring.soft
      }
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <span>{message}</span>
      <button
        type="button"
        className="undo-toast-action"
        onClick={() => {
          latest.current.onUndo();
          dismiss();
        }}
      >
        Undo
      </button>
      <button type="button" className="undo-toast-dismiss" onClick={dismiss} aria-label="Dismiss">
        ×
      </button>
      <span className="undo-toast-progress" aria-hidden="true">
        <span
          style={{
            animationDuration: `${remaining.current}ms`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      </span>
    </m.div>
  );
}
