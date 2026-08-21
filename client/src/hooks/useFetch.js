import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";

/** Data-fetching hook with loading / error states and manual refetch. */
export default function useFetch(path) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  const pathRef = useRef(path);
  pathRef.current = path;

  const load = useCallback(async () => {
    setState({ data: null, loading: true, error: null });
    try {
      const data = await api(pathRef.current);
      setState({ data, loading: false, error: null });
    } catch (err) {
      setState({ data: null, loading: false, error: err.message });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, path]);

  return { ...state, refetch: load };
}
