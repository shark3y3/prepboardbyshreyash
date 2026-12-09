import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  AnimatePresence,
  animate,
  m,
  MotionConfig,
  useDragControls,
  useMotionValue,
  useTransform,
} from 'motion/react';
import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Command,
  FileText,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Search,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { usePrepStore } from '../store/usePrepStore';
import { Button, LoadingState } from './UI';
import {
  motionTokens,
  routeTransition,
  runViewTransition,
  useReducedMotionPreference,
} from '../lib/motion';
import { companies } from '../data/companies';
import { BootRouteSignal } from './BootScreen';
import { SmoothScroll } from './SmoothScroll';
import { preloadRoute } from '../lib/routePreload';

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/dsa', label: 'DSA Sheet', icon: CheckSquare },
  { to: '/constellation', label: 'Skill Constellation', icon: Network },
  { to: '/simulator', label: 'Readiness Simulator', icon: Target },
  { to: '/companies', label: 'Companies', icon: BriefcaseBusiness },
  { to: '/mock-tests', label: 'Mock Tests', icon: BookOpen },
  { to: '/analytics', label: 'Analytics', icon: Activity },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/experiences', label: 'Experiences', icon: Users },
  { to: '/resume', label: 'Resume', icon: FileText },
];

function ThemeControl() {
  const theme = usePrepStore((state) => state.theme);
  const setTheme = usePrepStore((state) => state.setTheme);
  const reduceMotion = useReducedMotionPreference();
  const [systemDark, setSystemDark] = useState(
    () =>
      typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const resolvedDark = theme === 'dark' || (theme === 'system' && systemDark);
  const toggleTheme = () => {
    const next = resolvedDark ? 'light' : 'dark';
    runViewTransition(() => setTheme(next), reduceMotion);
  };
  return (
    <Tooltip.Provider delayDuration={350}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            className="icon-button"
            aria-label={`Switch theme (current: ${theme})`}
            onClick={toggleTheme}
          >
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={resolvedDark ? 'sun' : 'moon'}
                className="theme-icon"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: -35, scale: 0.9 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: 35, scale: 0.9 }}
                transition={{
                  duration: reduceMotion ? motionTokens.duration.micro : motionTokens.duration.ui,
                  ease: motionTokens.easing,
                }}
              >
                {resolvedDark ? <Sun size={18} /> : <Moon size={18} />}
              </m.span>
            </AnimatePresence>
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="tooltip-content" sideOffset={6}>
            Switch theme
            <Tooltip.Arrow className="tooltip-arrow" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const reduceMotion = useReducedMotionPreference();
  const items = useMemo(
    () =>
      [
        ...navigation,
        ...companies.map((company) => ({
          to: `/companies/${company.id}`,
          label: `${company.name} company prep`,
          icon: BriefcaseBusiness,
        })),
      ].filter((item) => item.label.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    const openFromEvent = (event: Event) => {
      setOpen(true);
      const query =
        event instanceof CustomEvent &&
        typeof event.detail === 'object' &&
        event.detail !== null &&
        'query' in event.detail &&
        typeof event.detail.query === 'string'
          ? event.detail.query
          : '';
      setQuery(query);
    };
    window.addEventListener('keydown', handler);
    window.addEventListener('prepboard:open-command-palette', openFromEvent);
    return () => {
      window.removeEventListener('keydown', handler);
      window.removeEventListener('prepboard:open-command-palette', openFromEvent);
    };
  }, []);

  const go = (to: string) => {
    navigate(to);
    setOpen(false);
    setQuery('');
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="command-trigger" aria-label="Open command palette">
          <Search size={16} />
          <span>Search pages and companies</span>
          <kbd>
            <Command size={11} /> K
          </kbd>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content asChild>
          <m.div
            className="command-dialog"
            data-lenis-prevent
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
            transition={
              reduceMotion
                ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                : motionTokens.spring.soft
            }
          >
            <Dialog.Title className="sr-only">Navigate Prepboard</Dialog.Title>
            <div className="command-input-wrap">
              <Search size={18} />
              <input
                autoFocus
                aria-label="Search navigation"
                placeholder="Search pages and companies..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <kbd>ESC</kbd>
            </div>
            <div className="command-results" role="listbox" aria-label="Navigation results">
              {items.length ? (
                items.slice(0, 12).map((item) => (
                  <button key={item.to} className="command-result" onClick={() => go(item.to)}>
                    <item.icon size={17} />
                    <span>{item.label}</span>
                    <span className="result-enter">↵</span>
                  </button>
                ))
              ) : (
                <p className="command-empty">No matching pages or companies.</p>
              )}
            </div>
          </m.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ProfileMenu() {
  const profile = usePrepStore((state) => state.profile);
  const [open, setOpen] = useState(false);
  return (
    <div className="profile-menu-wrap">
      <button
        className="profile-button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="avatar">
          {profile.name ? profile.name.trim().charAt(0).toUpperCase() : 'P'}
        </span>
        <span className="profile-name">{profile.name || 'Your profile'}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="profile-popover">
          <Link to="/settings" onClick={() => setOpen(false)}>
            Profile &amp; settings
          </Link>
          <Link to="/design-system" onClick={() => setOpen(false)}>
            Design system
          </Link>
        </div>
      )}
    </div>
  );
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduceMotion = useReducedMotionPreference();
  const drawerY = useMotionValue(0);
  const dragControls = useDragControls();
  const backdropOpacity = useTransform(drawerY, [0, 180], [1, 0.3]);
  useEffect(() => {
    if (open) drawerY.set(0);
  }, [drawerY, open]);
  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <m.div className="dialog-overlay mobile-overlay" style={{ opacity: backdropOpacity }} />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <m.div
            className="mobile-drawer"
            data-lenis-prevent
            style={{ y: drawerY }}
            drag={reduceMotion ? false : 'y'}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: window.innerHeight }}
            dragElastic={0.12}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 600) onClose();
              else animate(drawerY, 0, motionTokens.spring.soft);
            }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduceMotion
                ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                : motionTokens.spring.soft
            }
          >
            <div
              className="drawer-heading"
              onPointerDown={(event) => {
                if (
                  !reduceMotion &&
                  !(event.target instanceof Element && event.target.closest('button'))
                ) {
                  dragControls.start(event);
                }
              }}
            >
              <Dialog.Title>Menu</Dialog.Title>
              <Dialog.Close asChild>
                <button className="icon-button" aria-label="Close menu">
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>
            <nav aria-label="Mobile menu">
              {navigation.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  end={to === '/'}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <Link className="drawer-settings" to="/settings" onClick={onClose}>
              Settings
            </Link>
          </m.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AppShell() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const scrollProgress = useMotionValue(0);
  const profile = usePrepStore((state) => state.profile);
  const onboardingComplete = usePrepStore((state) => state.onboardingComplete);
  const setProfile = usePrepStore((state) => state.setProfile);
  const theme = usePrepStore((state) => state.theme);
  const reduceMotionOverride = usePrepStore((state) => state.reduceMotionOverride);
  const reduceMotion = useReducedMotionPreference();
  const [hydrated, setHydrated] = useState(usePrepStore.persist.hasHydrated());
  const [name, setName] = useState(profile.name);
  const [branch, setBranch] = useState(profile.branch);
  const [company, setCompany] = useState('');
  const [driveDate, setDriveDate] = useState(profile.driveDate);

  useEffect(() => usePrepStore.persist.onFinishHydration(() => setHydrated(true)), []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      const lightMeta = document.getElementById('theme-color-light') as HTMLMetaElement | null;
      const darkMeta = document.getElementById('theme-color-dark') as HTMLMetaElement | null;
      if (lightMeta && darkMeta) {
        lightMeta.media = dark ? 'not all' : 'all';
        darkMeta.media = dark ? 'all' : 'not all';
      }
    };
    applyTheme();
    if (theme !== 'system') return;
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [theme]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyPreference = () => {
      document.documentElement.dataset.reduceMotion = String(reduceMotionOverride ?? media.matches);
    };
    applyPreference();
    if (reduceMotionOverride !== null) return;
    media.addEventListener('change', applyPreference);
    return () => media.removeEventListener('change', applyPreference);
  }, [reduceMotionOverride]);
  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > 8);
      const longPage =
        location.pathname.startsWith('/companies/') ||
        location.pathname === '/experiences' ||
        location.pathname === '/resume';
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.set(longPage && scrollable > 0 ? window.scrollY / scrollable : 0);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [location.pathname, scrollProgress]);
  useEffect(() => {
    const preloadFromEvent = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank') return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin === window.location.origin) preloadRoute(url.pathname);
    };
    document.addEventListener('pointerover', preloadFromEvent, true);
    document.addEventListener('focusin', preloadFromEvent, true);
    return () => {
      document.removeEventListener('pointerover', preloadFromEvent, true);
      document.removeEventListener('focusin', preloadFromEvent, true);
    };
  }, []);
  useEffect(() => {
    const handler = () => setDrawerOpen(false);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  if (!hydrated) return <LoadingState label="Restoring your progress" />;

  const saveOnboarding = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !branch || !driveDate) return;
    setProfile({ name: name.trim(), branch, targetCompanies: company ? [company] : [], driveDate });
  };

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
      <Tooltip.Provider>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SmoothScroll />
        <div className="app-shell">
          <aside className="sidebar">
            <Link to="/" className="brand">
              <span className="brand-mark">P</span>
              <span>prepboard</span>
            </Link>
            <p className="nav-section-label">Workspace</p>
            <nav className="sidebar-nav" aria-label="Main navigation">
              {navigation.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <m.span
                          className="nav-active-indicator"
                          layoutId={reduceMotion ? undefined : 'sidebar-active-indicator'}
                          transition={{
                            duration: reduceMotion
                              ? motionTokens.duration.micro
                              : motionTokens.duration.ui,
                            ease: motionTokens.easing,
                          }}
                        />
                      )}
                      <Icon size={18} strokeWidth={1.8} />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <Link to="/settings" className="nav-link">
                <Target size={18} />
                <span>Settings</span>
              </Link>
              <p>
                Prepboard <span>v1.0</span>
              </p>
            </div>
          </aside>
          <div className="app-main">
            <header className={`topbar ${isScrolled ? 'is-scrolled' : ''}`}>
              <div className="topbar-inner">
                <Button
                  className="mobile-menu-button"
                  variant="ghost"
                  aria-label="Open navigation menu"
                  onClick={() => setDrawerOpen(true)}
                  icon={<Menu size={19} />}
                />
                <CommandPalette />
                <div className="topbar-actions">
                  <ThemeControl />
                  <ProfileMenu />
                </div>
              </div>
              <m.span
                className="scroll-progress-line"
                aria-hidden="true"
                style={{ scaleX: scrollProgress }}
              />
            </header>
            <main
              id="main-content"
              className="main-container"
              key={location.pathname}
              tabIndex={-1}
            >
              <AnimatePresence mode="wait">
                <m.div
                  key={location.pathname}
                  {...(reduceMotion
                    ? {
                        initial: { opacity: 0 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0 },
                        transition: {
                          duration: motionTokens.duration.micro,
                          ease: motionTokens.easing,
                        },
                      }
                    : routeTransition)}
                >
                  <BootRouteSignal>
                    <Outlet />
                  </BootRouteSignal>
                </m.div>
              </AnimatePresence>
            </main>
            <footer className="app-footer">
              <span>
                Prepboard <span>·</span> Your placement preparation workspace
              </span>
              <Link to="/design-system">Design system</Link>
            </footer>
          </div>
          <nav className="mobile-tabs" aria-label="Primary navigation">
            {navigation.slice(0, 4).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                aria-label={label}
                className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <m.span
                        className="mobile-tab-indicator"
                        layoutId={reduceMotion ? undefined : 'mobile-tab-indicator'}
                        transition={{
                          duration: reduceMotion
                            ? motionTokens.duration.micro
                            : motionTokens.duration.ui,
                          ease: motionTokens.easing,
                        }}
                      />
                    )}
                    <Icon size={19} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
            <button
              className="mobile-tab"
              onClick={() => setDrawerOpen(true)}
              aria-label="More navigation"
            >
              <Menu size={19} />
              <span>More</span>
            </button>
          </nav>
          <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </div>
        <Dialog.Root open={!onboardingComplete} onOpenChange={() => undefined}>
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay onboarding-overlay" />
            <Dialog.Content asChild>
              <m.div
                className="onboarding-dialog"
                data-lenis-prevent
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  reduceMotion
                    ? { duration: motionTokens.duration.micro, ease: motionTokens.easing }
                    : motionTokens.spring.soft
                }
              >
                <Dialog.Title className="dialog-title">Set up your prep profile</Dialog.Title>
                <Dialog.Description className="dialog-description">
                  Add a few details to personalize your placement dashboard. You can edit these any
                  time.
                </Dialog.Description>
                <form onSubmit={saveOnboarding} className="form-stack">
                  <label>
                    Your name
                    <input
                      autoFocus
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    Branch
                    <select
                      required
                      value={branch}
                      onChange={(event) => setBranch(event.target.value)}
                    >
                      <option value="">Choose your branch</option>
                      {[
                        'Computer Science',
                        'Information Technology',
                        'Electronics and Communication',
                        'Electrical',
                        'Mechanical',
                        'Civil',
                        'Other',
                      ].map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    First target company
                    <select value={company} onChange={(event) => setCompany(event.target.value)}>
                      <option value="">Choose a company (optional)</option>
                      {companies.map((item) => (
                        <option key={item.id} value={item.name}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Expected drive date
                    <input
                      required
                      type="date"
                      value={driveDate}
                      onChange={(event) => setDriveDate(event.target.value)}
                    />
                  </label>
                  <Button variant="primary" type="submit">
                    Open my dashboard
                  </Button>
                </form>
              </m.div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </Tooltip.Provider>
    </MotionConfig>
  );
}
