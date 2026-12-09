export interface DsaFilters {
  q: string;
  topic: string;
  difficulty: string;
  status: string;
  tag: string;
  bookmarked: boolean;
}

export function readDsaFilters(params: URLSearchParams): DsaFilters {
  return {
    q: params.get('q') ?? '',
    topic: params.get('topic') ?? '',
    difficulty: params.get('difficulty') ?? '',
    status: params.get('status') ?? '',
    tag: params.get('tag') ?? '',
    bookmarked: params.get('bookmarked') === 'true',
  };
}

export function updateDsaFilter(
  params: URLSearchParams,
  key: keyof DsaFilters,
  value: string | boolean,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const serialized = typeof value === 'boolean' ? (value ? 'true' : '') : value;
  if (serialized) next.set(key, serialized);
  else next.delete(key);
  return next;
}
