import { useCallback, useEffect, useState } from 'react';
import { useDemoConnection } from './DemoConnection';
// Small async read hook for this mock phase; replace with query hooks at HTTP integration.
export function useResource<T>(load: () => Promise<T>) {
  const { mode } = useDemoConnection();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: typeof load;
    data: T | undefined;
    error: string;
    loading: boolean;
  }>({ key: load, data: undefined, error: '', loading: true });
  useEffect(() => {
    let live = true;
    async function read() {
      // Begin through the async boundary; never publish results from a removed scope.
      await Promise.resolve();
      if (!live) return;
      setResult((previous) => ({
        key: load,
        data: previous.key === load ? previous.data : undefined,
        loading: mode === 'normal',
        error:
          mode === 'offline'
            ? 'Offline preview: no new data can be loaded.'
            : mode === 'error'
              ? 'Mock service request failed.'
              : '',
      }));
      if (mode !== 'normal') return;
      try {
        const value = await load();
        if (live)
          setResult({ key: load, data: value, loading: false, error: '' });
      } catch (e) {
        if (live)
          setResult((previous) => ({
            ...previous,
            loading: false,
            error: e instanceof Error ? e.message : 'Unable to load.',
          }));
      }
    }
    void read();
    return () => {
      live = false;
    };
  }, [load, attempt, mode]);
  return {
    data: result.key === load ? result.data : undefined,
    error: result.key === load ? result.error : '',
    loading: result.key !== load || result.loading,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
