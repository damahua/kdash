import { useState, useEffect, useRef, useCallback } from 'react';
import type { ResourceRow } from '../types.js';
import { KubeClient } from '../services/kube-client.js';
import { POLL_INTERVAL_MS } from '../constants.js';

interface UseKubeResourcesResult {
  rows: ResourceRow[];
  loading: boolean;
  error: string | null;
  lastRefresh: number | null;
}

export function useKubeResources(
  client: KubeClient,
  resourceType: string,
  namespace: string,
  isClusterScoped: boolean,
): UseKubeResourcesResult {
  const [rows, setRows] = useState<ResourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const data = await client.listResources(resourceType, namespace);
      setRows(data);
      setError(null);
      setLastRefresh(Date.now());
    } catch (err: any) {
      if (err?.statusCode === 403) {
        setError('No access (RBAC 403)');
      } else {
        setError(err?.message ?? 'Failed to fetch resources');
      }
    } finally {
      setLoading(false);
    }
  }, [client, resourceType, namespace]);

  useEffect(() => {
    setLoading(true);
    fetchData();
    intervalRef.current = setInterval(fetchData, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  return { rows, loading, error, lastRefresh };
}
