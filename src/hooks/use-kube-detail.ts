import { useState, useEffect } from 'react';
import { spawn } from 'child_process';

interface UseKubeDetailResult {
  describeOutput: string;
  yamlOutput: string;
  loading: boolean;
  error: string | null;
}

export function useKubeDetail(
  kind: string,
  name: string,
  namespace: string,
): UseKubeDetailResult {
  const [describeOutput, setDescribe] = useState('');
  const [yamlOutput, setYaml] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!name) return;
    setLoading(true);
    const kindLower = kind.toLowerCase();

    // kubectl describe
    const descProc = spawn('kubectl', ['describe', kindLower, name, '-n', namespace], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let desc = '';
    descProc.stdout?.on('data', (d: Buffer) => { desc += d.toString(); });
    descProc.on('close', () => { setDescribe(desc); });

    // kubectl get -o yaml
    const yamlProc = spawn('kubectl', ['get', kindLower, name, '-o', 'yaml', '-n', namespace], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let yaml = '';
    yamlProc.stdout?.on('data', (d: Buffer) => { yaml += d.toString(); });
    yamlProc.stderr?.on('data', (d: Buffer) => { setError(d.toString().trim()); });
    yamlProc.on('close', () => {
      setYaml(yaml);
      setLoading(false);
    });

    return () => {
      if (!descProc.killed) descProc.kill();
      if (!yamlProc.killed) yamlProc.kill();
    };
  }, [kind, name, namespace]);

  return { describeOutput, yamlOutput, loading, error };
}
