import { useEffect, useState } from 'react';
import { request } from './api';

/** Loads data from the backend: { data, error, setData }. Both data and error are null while loading. */
export function useLoaded(path) {
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let isCurrent = true;
    request('GET', path)
      .then((data) => isCurrent && setState({ data, error: null }))
      .catch((err) => isCurrent && setState({ data: null, error: err.message }));
    return () => {
      isCurrent = false;
    };
  }, [path]);

  return { ...state, setData: (data) => setState({ data, error: null }) };
}
