export const searchableRoutes = [
  '/',
  '/analytics',
  '/companies',
  '/companies/amazon',
  '/companies/infosys',
  '/companies/tcs',
  '/companies/wipro',
  '/constellation',
  '/design-system',
  '/dsa',
  '/experiences',
  '/mock-tests',
  '/mock-tests/dbms',
  '/planner',
  '/resume',
  '/settings',
] as const;

export type SearchAlgorithm = 'binary' | 'linear';

export type NotFoundSearchStep = {
  algorithm: SearchAlgorithm;
  low: number;
  high: number;
  mid: number;
  midValue: string;
  comparison: -1 | 0 | 1;
  nextLow: number;
  nextHigh: number;
  ruledOut: number[];
};

export type NotFoundSearchResult = {
  routes: string[];
  steps: NotFoundSearchStep[];
  foundIndex: number | null;
};

function sortedRoutes(routeList: readonly string[]): string[] {
  return [...routeList].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function createBinarySearchSteps(
  requestedPath: string,
  routeList: readonly string[] = searchableRoutes,
): NotFoundSearchResult {
  const routes = sortedRoutes(routeList);
  const steps: NotFoundSearchStep[] = [];
  let low = 0;
  let high = routes.length - 1;

  while (low <= high && steps.length < 5) {
    const mid = Math.floor((low + high) / 2);
    const midValue = routes[mid];
    const comparison: -1 | 0 | 1 =
      requestedPath === midValue ? 0 : requestedPath < midValue ? -1 : 1;
    const previousLow = low;
    const previousHigh = high;

    if (comparison < 0) high = mid - 1;
    else if (comparison > 0) low = mid + 1;

    const ruledOut =
      comparison < 0
        ? Array.from({ length: previousHigh - mid + 1 }, (_, index) => mid + index)
        : comparison > 0
          ? Array.from({ length: mid - previousLow + 1 }, (_, index) => previousLow + index)
          : [];

    steps.push({
      algorithm: 'binary',
      low: previousLow,
      high: previousHigh,
      mid,
      midValue,
      comparison,
      nextLow: low,
      nextHigh: high,
      ruledOut,
    });

    if (comparison === 0) return { routes, steps, foundIndex: mid };
  }

  return { routes, steps, foundIndex: null };
}

export function createLinearSearchSteps(
  requestedPath: string,
  routeList: readonly string[] = searchableRoutes,
): NotFoundSearchResult {
  const routes = sortedRoutes(routeList);
  const steps: NotFoundSearchStep[] = [];
  for (let index = 0; index < routes.length; index += 1) {
    const comparison: -1 | 0 | 1 =
      requestedPath === routes[index] ? 0 : requestedPath < routes[index] ? -1 : 1;
    steps.push({
      algorithm: 'linear',
      low: 0,
      high: routes.length - 1,
      mid: index,
      midValue: routes[index],
      comparison,
      nextLow: index + 1,
      nextHigh: routes.length - 1,
      ruledOut: comparison === 0 ? [] : Array.from({ length: index }, (_, item) => item),
    });
    if (comparison === 0) return { routes, steps, foundIndex: index };
  }
  return { routes, steps, foundIndex: null };
}

export function createSearchSteps(
  requestedPath: string,
  algorithm: SearchAlgorithm,
  routeList: readonly string[] = searchableRoutes,
): NotFoundSearchResult {
  return algorithm === 'linear'
    ? createLinearSearchSteps(requestedPath, routeList)
    : createBinarySearchSteps(requestedPath, routeList);
}

export function editDistance(first: string, second: string): number {
  const previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= second.length; column += 1) {
      const above = previous[column];
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (first[row - 1] === second[column - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[second.length];
}

export function closestRoute(
  requestedPath: string,
  routeList: readonly string[] = searchableRoutes,
): string | null {
  let closest: string | null = null;
  let closestDistance = 3;
  for (const route of routeList) {
    const distance = editDistance(requestedPath, route);
    if (distance < closestDistance) {
      closest = route;
      closestDistance = distance;
    }
  }
  return closest;
}

export function formatSearchStep(step: NotFoundSearchStep, requestedPath: string): string {
  const operator = step.comparison < 0 ? '<' : step.comparison > 0 ? '>' : '=';
  return `low=${step.low} high=${step.high} mid=${step.mid} -> "${step.midValue}" ${operator} "${requestedPath}"`;
}

export function formatSearchLog(
  steps: readonly NotFoundSearchStep[],
  requestedPath: string,
): string {
  return steps.map((step) => formatSearchStep(step, requestedPath)).join('\n');
}
