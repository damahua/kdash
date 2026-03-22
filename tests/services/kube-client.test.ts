// tests/services/kube-client.test.ts
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// ── Mock @kubernetes/client-node ──────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyMock = jest.Mock<any>;

const mockListNamespacedDeployment: AnyMock = jest.fn();
const mockListNamespacedStatefulSet: AnyMock = jest.fn();
const mockListNamespacedPod: AnyMock = jest.fn();
const mockListNamespacedService: AnyMock = jest.fn();
const mockListNamespacedConfigMap: AnyMock = jest.fn();
const mockListNamespacedSecret: AnyMock = jest.fn();
const mockListNamespacedEvent: AnyMock = jest.fn();
const mockListNode: AnyMock = jest.fn();
const mockListNamespace: AnyMock = jest.fn();

const mockCoreV1Api = {
  listNamespacedPod: mockListNamespacedPod,
  listNamespacedService: mockListNamespacedService,
  listNamespacedConfigMap: mockListNamespacedConfigMap,
  listNamespacedSecret: mockListNamespacedSecret,
  listNamespacedEvent: mockListNamespacedEvent,
  listNode: mockListNode,
  listNamespace: mockListNamespace,
};

const mockAppsV1Api = {
  listNamespacedDeployment: mockListNamespacedDeployment,
  listNamespacedStatefulSet: mockListNamespacedStatefulSet,
};

const mockGetContexts = jest.fn();
const mockGetCurrentContext = jest.fn();
const mockLoadFromDefault = jest.fn();
const mockSetCurrentContext = jest.fn();
const mockMakeApiClient = jest.fn();

// Sentinel constructor functions used for identity comparison in makeApiClient
const MockCoreV1Api = jest.fn();
const MockAppsV1Api = jest.fn();

jest.unstable_mockModule('@kubernetes/client-node', () => ({
  KubeConfig: jest.fn().mockImplementation(() => ({
    loadFromDefault: mockLoadFromDefault,
    getContexts: mockGetContexts,
    getCurrentContext: mockGetCurrentContext,
    setCurrentContext: mockSetCurrentContext,
    makeApiClient: mockMakeApiClient,
  })),
  CoreV1Api: MockCoreV1Api,
  AppsV1Api: MockAppsV1Api,
}));

// Dynamic import AFTER mock registration
const { KubeClient } = await import('../../src/services/kube-client.js');

// ── Helpers ───────────────────────────────────────────────────────────────────

function minsAgo(n: number): Date {
  return new Date(Date.now() - n * 60 * 1000);
}

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

// ── Test Suite ────────────────────────────────────────────────────────────────

describe('KubeClient', () => {
  let client: InstanceType<typeof KubeClient>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockGetContexts.mockReturnValue([
      { name: 'minikube', cluster: 'minikube', user: 'minikube' },
      { name: 'prod', cluster: 'prod-cluster', user: 'prod-user' },
    ]);
    mockGetCurrentContext.mockReturnValue('minikube');
    mockMakeApiClient.mockImplementation((ApiClass: unknown) => {
      if (ApiClass === MockCoreV1Api) return mockCoreV1Api;
      if (ApiClass === MockAppsV1Api) return mockAppsV1Api;
      return {};
    });

    client = new KubeClient();
  });

  // ── getContexts ─────────────────────────────────────────────────────────────
  describe('getContexts', () => {
    it('returns all contexts with isCurrent flag', () => {
      const contexts = client.getContexts();
      expect(contexts).toHaveLength(2);
      expect(contexts[0]).toEqual({
        name: 'minikube',
        cluster: 'minikube',
        user: 'minikube',
        isCurrent: true,
      });
      expect(contexts[1]).toEqual({
        name: 'prod',
        cluster: 'prod-cluster',
        user: 'prod-user',
        isCurrent: false,
      });
    });

    it('marks only the current context as isCurrent', () => {
      mockGetCurrentContext.mockReturnValue('prod');
      client = new KubeClient();
      const contexts = client.getContexts();
      expect(contexts.find((c) => c.name === 'prod')?.isCurrent).toBe(true);
      expect(contexts.find((c) => c.name === 'minikube')?.isCurrent).toBe(false);
    });
  });

  // ── listResources – pods ─────────────────────────────────────────────────
  describe('listResources – pods', () => {
    it('returns formatted rows with name and status cells', async () => {
      const ts = minsAgo(45);
      mockListNamespacedPod.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-pod', namespace: 'default', creationTimestamp: ts },
            status: {
              phase: 'Running',
              containerStatuses: [{ ready: true, restartCount: 0 }],
            },
            spec: { nodeName: 'minikube', containers: [{ name: 'app' }] },
          },
        ],
      });

      const rows = await client.listResources('pods', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-pod');
      expect(row.namespace).toBe('default');
      expect(row.cells['status']).toBe('Running');
      expect(row.cells['node']).toBe('minikube');
      expect(row.cells['ready']).toBe('1/1');
      expect(row.cells['restarts']).toBe('0');
      expect(row.cells['age']).toBe('45m0s');
    });
  });

  // ── listResources – deployments ──────────────────────────────────────────
  describe('listResources – deployments', () => {
    it('returns rows with ready in X/Y format', async () => {
      const ts = daysAgo(5);
      mockListNamespacedDeployment.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-deploy', namespace: 'default', creationTimestamp: ts },
            spec: { replicas: 3 },
            status: {
              readyReplicas: 3,
              updatedReplicas: 3,
              availableReplicas: 3,
            },
          },
        ],
      });

      const rows = await client.listResources('deployments', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-deploy');
      expect(row.cells['ready']).toBe('3/3');
      expect(row.cells['upToDate']).toBe('3');
      expect(row.cells['available']).toBe('3');
    });
  });

  // ── listResources – configmaps ───────────────────────────────────────────
  describe('listResources – configmaps', () => {
    it('returns rows with data count', async () => {
      const ts = daysAgo(2);
      mockListNamespacedConfigMap.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-cm', namespace: 'default', creationTimestamp: ts },
            data: { key1: 'val1', key2: 'val2', key3: 'val3' },
          },
        ],
      });

      const rows = await client.listResources('configmaps', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-cm');
      expect(row.cells['dataCount']).toBe('3');
    });
  });

  // ── listResources – statefulsets ─────────────────────────────────────────
  describe('listResources – statefulsets', () => {
    it('returns rows with ready in X/Y format', async () => {
      const ts = daysAgo(10);
      mockListNamespacedStatefulSet.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-sts', namespace: 'default', creationTimestamp: ts },
            spec: { replicas: 2 },
            status: { readyReplicas: 2 },
          },
        ],
      });

      const rows = await client.listResources('statefulsets', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-sts');
      expect(row.cells['ready']).toBe('2/2');
    });
  });

  // ── listResources – services ─────────────────────────────────────────────
  describe('listResources – services', () => {
    it('returns rows with type and clusterIP', async () => {
      const ts = daysAgo(1);
      mockListNamespacedService.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-svc', namespace: 'default', creationTimestamp: ts },
            spec: {
              type: 'ClusterIP',
              clusterIP: '10.0.0.1',
              ports: [{ port: 80, protocol: 'TCP' }],
            },
          },
        ],
      });

      const rows = await client.listResources('services', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-svc');
      expect(row.cells['type']).toBe('ClusterIP');
      expect(row.cells['clusterIP']).toBe('10.0.0.1');
      expect(row.cells['ports']).toContain('80');
    });
  });

  // ── listResources – secrets ──────────────────────────────────────────────
  describe('listResources – secrets', () => {
    it('returns rows with type and data count', async () => {
      const ts = minsAgo(90);
      mockListNamespacedSecret.mockResolvedValue({
        items: [
          {
            metadata: { name: 'my-secret', namespace: 'default', creationTimestamp: ts },
            type: 'Opaque',
            data: { username: 'dXNlcg==', password: 'cGFzcw==' },
          },
        ],
      });

      const rows = await client.listResources('secrets', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('my-secret');
      expect(row.cells['type']).toBe('Opaque');
      expect(row.cells['dataCount']).toBe('2');
    });
  });

  // ── listResources – nodes ────────────────────────────────────────────────
  describe('listResources – nodes', () => {
    it('returns rows with status, roles, and version', async () => {
      const ts = daysAgo(30);
      mockListNode.mockResolvedValue({
        items: [
          {
            metadata: {
              name: 'minikube',
              creationTimestamp: ts,
              labels: { 'node-role.kubernetes.io/control-plane': '' },
            },
            status: {
              conditions: [{ type: 'Ready', status: 'True' }],
              nodeInfo: { kubeletVersion: 'v1.30.0' },
            },
          },
        ],
      });

      const rows = await client.listResources('nodes', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.name).toBe('minikube');
      expect(row.cells['status']).toBe('Ready');
      expect(row.cells['roles']).toContain('control-plane');
      expect(row.cells['version']).toBe('v1.30.0');
    });
  });

  // ── listResources – events ───────────────────────────────────────────────
  describe('listResources – events', () => {
    it('returns rows with type, reason, object, and message', async () => {
      const ts = minsAgo(5);
      mockListNamespacedEvent.mockResolvedValue({
        items: [
          {
            metadata: { name: 'evt-1', namespace: 'default', creationTimestamp: ts },
            type: 'Warning',
            reason: 'BackOff',
            involvedObject: { kind: 'Pod', name: 'crasher' },
            message: 'Back-off restarting failed container',
          },
        ],
      });

      const rows = await client.listResources('events', 'default');
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.cells['type']).toBe('Warning');
      expect(row.cells['reason']).toBe('BackOff');
      expect(row.cells['object']).toContain('crasher');
      expect(row.cells['message']).toBe('Back-off restarting failed container');
    });
  });

  // ── getNamespaces ────────────────────────────────────────────────────────
  describe('getNamespaces', () => {
    it('returns list of namespace names', async () => {
      mockListNamespace.mockResolvedValue({
        items: [
          { metadata: { name: 'default' } },
          { metadata: { name: 'kube-system' } },
          { metadata: { name: 'monitoring' } },
        ],
      });

      const namespaces = await client.getNamespaces();
      expect(namespaces).toEqual(['default', 'kube-system', 'monitoring']);
    });
  });

  // ── setContext ───────────────────────────────────────────────────────────
  describe('setContext', () => {
    it('calls setCurrentContext and reinitializes API clients', () => {
      client.setContext('prod');
      expect(mockSetCurrentContext).toHaveBeenCalledWith('prod');
      expect(mockMakeApiClient).toHaveBeenCalledTimes(4); // 2 from constructor + 2 from setContext
    });
  });

  // ── formatAge ────────────────────────────────────────────────────────────
  describe('formatAge (via pod rows)', () => {
    it('shows seconds for very recent timestamps', async () => {
      const ts = new Date(Date.now() - 30 * 1000);
      mockListNamespacedPod.mockResolvedValue({
        items: [
          {
            metadata: { name: 'p', namespace: 'default', creationTimestamp: ts },
            status: { phase: 'Running', containerStatuses: [] },
            spec: { nodeName: '', containers: [] },
          },
        ],
      });
      const rows = await client.listResources('pods', 'default');
      expect(rows[0].cells['age']).toMatch(/^\d+s$/);
    });

    it('shows minutes+seconds for sub-hour timestamps', async () => {
      const ts = new Date(Date.now() - 45 * 60 * 1000);
      mockListNamespacedPod.mockResolvedValue({
        items: [
          {
            metadata: { name: 'p', namespace: 'default', creationTimestamp: ts },
            status: { phase: 'Running', containerStatuses: [] },
            spec: { nodeName: '', containers: [] },
          },
        ],
      });
      const rows = await client.listResources('pods', 'default');
      expect(rows[0].cells['age']).toMatch(/^\d+m\d+s$/);
    });

    it('shows hours+minutes for sub-day timestamps', async () => {
      const ts = new Date(Date.now() - 5 * 60 * 60 * 1000 - 30 * 60 * 1000); // 5h30m
      mockListNamespacedPod.mockResolvedValue({
        items: [
          {
            metadata: { name: 'p', namespace: 'default', creationTimestamp: ts },
            status: { phase: 'Running', containerStatuses: [] },
            spec: { nodeName: '', containers: [] },
          },
        ],
      });
      const rows = await client.listResources('pods', 'default');
      expect(rows[0].cells['age']).toMatch(/^\d+h\d+m$/);
    });

    it('shows days+hours for multi-day timestamps', async () => {
      const ts = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 - 6 * 60 * 60 * 1000); // 3d6h
      mockListNamespacedPod.mockResolvedValue({
        items: [
          {
            metadata: { name: 'p', namespace: 'default', creationTimestamp: ts },
            status: { phase: 'Running', containerStatuses: [] },
            spec: { nodeName: '', containers: [] },
          },
        ],
      });
      const rows = await client.listResources('pods', 'default');
      expect(rows[0].cells['age']).toMatch(/^\d+d\d+h$/);
    });
  });
});
