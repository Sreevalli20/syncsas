import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api.js';

/** Simple data-fetching hook with refresh support. */
export function useResource(url, { immediate = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url);
      setData(res);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  useEffect(() => {
    if (immediate) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  return { data, loading, error, refresh, setData };
}

export function useCategories() {
  const { data, loading, refresh } = useResource('/categories');
  return { categories: data?.categories || [], loading, refresh };
}
