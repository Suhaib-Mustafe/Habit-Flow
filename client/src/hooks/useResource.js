import { useCallback, useEffect, useState } from 'react';

export function useResource(loader, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  const retry = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loader().then((result) => {
      if (active) setData(result);
    }).catch((failure) => {
      if (active) setError(failure.message || 'Something went wrong');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  // Loader identity is deliberately controlled by explicit dependencies.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, revision]);

  return { data, setData, loading, error, retry };
}
