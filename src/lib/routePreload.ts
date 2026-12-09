const routeLoaders: Array<{
  matches: (pathname: string) => boolean;
  load: () => Promise<unknown>;
}> = [
  { matches: (path) => path === '/', load: () => import('../pages/Dashboard') },
  { matches: (path) => path.startsWith('/dsa'), load: () => import('../pages/DSA') },
  {
    matches: (path) => path === '/companies',
    load: () => import('../pages/Companies'),
  },
  {
    matches: (path) => path.startsWith('/companies/'),
    load: () => import('../pages/CompanyDetail'),
  },
  {
    matches: (path) => path === '/mock-tests',
    load: () => import('../pages/MockTests'),
  },
  {
    matches: (path) => path.includes('/results/'),
    load: () => import('../pages/QuizResult'),
  },
  {
    matches: (path) => path.startsWith('/mock-tests/'),
    load: () => import('../pages/QuizRunner'),
  },
  { matches: (path) => path === '/analytics', load: () => import('../pages/Analytics') },
  { matches: (path) => path === '/planner', load: () => import('../pages/Planner') },
  { matches: (path) => path === '/experiences', load: () => import('../pages/Experiences') },
  { matches: (path) => path === '/resume', load: () => import('../pages/Resume') },
  { matches: (path) => path === '/settings', load: () => import('../pages/Settings') },
  {
    matches: (path) => path === '/constellation',
    load: () => import('../pages/Constellation'),
  },
  {
    matches: (path) => path === '/design-system',
    load: () => import('../pages/DesignSystem'),
  },
];

const pendingRoutes = new Map<string, Promise<unknown>>();

export function preloadRoute(pathname: string): void {
  const route = routeLoaders.find((item) => item.matches(pathname));
  if (!route || pendingRoutes.has(pathname)) return;
  const promise = route.load().catch((error: unknown) => {
    pendingRoutes.delete(pathname);
    console.error(`Prepboard could not preload route "${pathname}".`, error);
  });
  pendingRoutes.set(pathname, promise);
}
