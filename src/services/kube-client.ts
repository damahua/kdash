// src/services/kube-client.ts

import { KubeConfig, CoreV1Api, AppsV1Api, BatchV1Api, NetworkingV1Api } from '@kubernetes/client-node';
import type { KubeContext, ResourceRow } from '../types.js';

export class KubeClient {
  private kc: KubeConfig;
  private coreApi: CoreV1Api;
  private appsApi: AppsV1Api;
  private batchApi: BatchV1Api;
  private networkingApi: NetworkingV1Api;

  constructor() {
    this.kc = new KubeConfig();
    this.kc.loadFromDefault();
    this.coreApi = this.kc.makeApiClient(CoreV1Api);
    this.appsApi = this.kc.makeApiClient(AppsV1Api);
    this.batchApi = this.kc.makeApiClient(BatchV1Api);
    this.networkingApi = this.kc.makeApiClient(NetworkingV1Api);
  }

  // ── Context management ──────────────────────────────────────────────────────

  getContexts(): KubeContext[] {
    const current = this.kc.getCurrentContext();
    return this.kc.getContexts().map((ctx) => ({
      name: ctx.name,
      cluster: ctx.cluster,
      user: ctx.user,
      isCurrent: ctx.name === current,
    }));
  }

  setContext(name: string): void {
    this.kc.setCurrentContext(name);
    this.coreApi = this.kc.makeApiClient(CoreV1Api);
    this.appsApi = this.kc.makeApiClient(AppsV1Api);
    this.batchApi = this.kc.makeApiClient(BatchV1Api);
    this.networkingApi = this.kc.makeApiClient(NetworkingV1Api);
  }

  // ── Namespace listing ───────────────────────────────────────────────────────

  async getNamespaces(): Promise<string[]> {
    const res = await this.coreApi.listNamespace();
    return res.items.map((ns) => ns.metadata?.name ?? '');
  }

  // ── Resource listing dispatch ───────────────────────────────────────────────

  async listResources(resourceType: string, namespace: string): Promise<ResourceRow[]> {
    switch (resourceType) {
      case 'deployments':
        return this.listDeployments(namespace);
      case 'statefulsets':
        return this.listStatefulSets(namespace);
      case 'pods':
        return this.listPods(namespace);
      case 'services':
        return this.listServices(namespace);
      case 'configmaps':
        return this.listConfigMaps(namespace);
      case 'secrets':
        return this.listSecrets(namespace);
      case 'daemonsets':
        return this.listDaemonSets(namespace);
      case 'jobs':
        return this.listJobs(namespace);
      case 'cronjobs':
        return this.listCronJobs(namespace);
      case 'ingresses':
        return this.listIngresses(namespace);
      case 'pvcs':
        return this.listPVCs(namespace);
      case 'pvs':
        return this.listPVs();
      case 'events':
        return this.listEvents(namespace);
      case 'nodes':
        return this.listNodes();
      default:
        return [];
    }
  }

  // ── Scoped queries ─────────────────────────────────────────────────────────

  async listPodsByLabel(namespace: string, labelSelector: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedPod({ namespace, labelSelector });
    return res.items.map((p) => {
      const containerStatuses = p.status?.containerStatuses ?? [];
      const containers = p.spec?.containers ?? [];
      const totalContainers = containers.length;
      const readyContainers = containerStatuses.filter((cs) => cs.ready).length;
      const restarts = containerStatuses.reduce((sum, cs) => sum + (cs.restartCount ?? 0), 0);
      return {
        name: p.metadata?.name ?? '',
        namespace: p.metadata?.namespace,
        raw: p,
        cells: {
          name: p.metadata?.name ?? '',
          ready: `${readyContainers}/${totalContainers}`,
          status: p.status?.phase ?? 'Unknown',
          restarts: String(restarts),
          age: this.formatAge(p.metadata?.creationTimestamp),
          node: p.spec?.nodeName ?? '',
        },
      };
    });
  }

  async getResourceLabelSelector(kind: string, name: string, namespace: string): Promise<string | null> {
    try {
      if (kind === 'Deployment') {
        const res = await this.appsApi.readNamespacedDeployment({ name, namespace });
        const labels = res.spec?.selector?.matchLabels;
        if (!labels) return null;
        return Object.entries(labels).map(([k, v]) => `${k}=${v}`).join(',');
      }
      if (kind === 'StatefulSet') {
        const res = await this.appsApi.readNamespacedStatefulSet({ name, namespace });
        const labels = res.spec?.selector?.matchLabels;
        if (!labels) return null;
        return Object.entries(labels).map(([k, v]) => `${k}=${v}`).join(',');
      }
      if (kind === 'DaemonSet') {
        const res = await this.appsApi.readNamespacedDaemonSet({ name, namespace });
        const labels = res.spec?.selector?.matchLabels;
        if (!labels) return null;
        return Object.entries(labels).map(([k, v]) => `${k}=${v}`).join(',');
      }
      if (kind === 'Job') {
        const res = await this.batchApi.readNamespacedJob({ name, namespace });
        const labels = res.spec?.selector?.matchLabels;
        if (!labels) return null;
        return Object.entries(labels).map(([k, v]) => `${k}=${v}`).join(',');
      }
    } catch {
      return null;
    }
    return null;
  }

  // ── Private list methods ────────────────────────────────────────────────────

  private async listDeployments(namespace: string): Promise<ResourceRow[]> {
    const res = await this.appsApi.listNamespacedDeployment({ namespace });
    return res.items.map((d) => {
      const desired = d.spec?.replicas ?? 0;
      const ready = d.status?.readyReplicas ?? 0;
      const upToDate = d.status?.updatedReplicas ?? 0;
      const available = d.status?.availableReplicas ?? 0;
      return {
        name: d.metadata?.name ?? '',
        namespace: d.metadata?.namespace,
        raw: d,
        cells: {
          name: d.metadata?.name ?? '',
          ready: `${ready}/${desired}`,
          upToDate: String(upToDate),
          available: String(available),
          age: this.formatAge(d.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listStatefulSets(namespace: string): Promise<ResourceRow[]> {
    const res = await this.appsApi.listNamespacedStatefulSet({ namespace });
    return res.items.map((s) => {
      const desired = s.spec?.replicas ?? 0;
      const ready = s.status?.readyReplicas ?? 0;
      return {
        name: s.metadata?.name ?? '',
        namespace: s.metadata?.namespace,
        raw: s,
        cells: {
          name: s.metadata?.name ?? '',
          ready: `${ready}/${desired}`,
          age: this.formatAge(s.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listPods(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedPod({ namespace });
    return res.items.map((p) => {
      const containerStatuses = p.status?.containerStatuses ?? [];
      const containers = p.spec?.containers ?? [];
      const totalContainers = containers.length;
      const readyContainers = containerStatuses.filter((cs) => cs.ready).length;
      const restarts = containerStatuses.reduce((sum, cs) => sum + (cs.restartCount ?? 0), 0);
      return {
        name: p.metadata?.name ?? '',
        namespace: p.metadata?.namespace,
        raw: p,
        cells: {
          name: p.metadata?.name ?? '',
          ready: `${readyContainers}/${totalContainers}`,
          status: p.status?.phase ?? 'Unknown',
          restarts: String(restarts),
          age: this.formatAge(p.metadata?.creationTimestamp),
          node: p.spec?.nodeName ?? '',
        },
      };
    });
  }

  private async listServices(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedService({ namespace });
    return res.items.map((svc) => {
      const ports = (svc.spec?.ports ?? [])
        .map((p) => `${p.port}/${p.protocol ?? 'TCP'}`)
        .join(', ');
      return {
        name: svc.metadata?.name ?? '',
        namespace: svc.metadata?.namespace,
        raw: svc,
        cells: {
          name: svc.metadata?.name ?? '',
          type: svc.spec?.type ?? '',
          clusterIP: svc.spec?.clusterIP ?? '',
          ports,
          age: this.formatAge(svc.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listConfigMaps(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedConfigMap({ namespace });
    return res.items.map((cm) => {
      const dataCount = Object.keys(cm.data ?? {}).length;
      return {
        name: cm.metadata?.name ?? '',
        namespace: cm.metadata?.namespace,
        raw: cm,
        cells: {
          name: cm.metadata?.name ?? '',
          dataCount: String(dataCount),
          age: this.formatAge(cm.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listSecrets(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedSecret({ namespace });
    return res.items.map((sec) => {
      const dataCount = Object.keys(sec.data ?? {}).length;
      return {
        name: sec.metadata?.name ?? '',
        namespace: sec.metadata?.namespace,
        raw: sec,
        cells: {
          name: sec.metadata?.name ?? '',
          type: sec.type ?? 'Opaque',
          dataCount: String(dataCount),
          age: this.formatAge(sec.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listDaemonSets(namespace: string): Promise<ResourceRow[]> {
    const res = await this.appsApi.listNamespacedDaemonSet({ namespace });
    return res.items.map((ds) => ({
      name: ds.metadata?.name ?? '',
      namespace: ds.metadata?.namespace,
      raw: ds,
      cells: {
        name: ds.metadata?.name ?? '',
        desired: String(ds.status?.desiredNumberScheduled ?? 0),
        current: String(ds.status?.currentNumberScheduled ?? 0),
        ready: String(ds.status?.numberReady ?? 0),
        available: String(ds.status?.numberAvailable ?? 0),
        age: this.formatAge(ds.metadata?.creationTimestamp),
      },
    }));
  }

  private async listJobs(namespace: string): Promise<ResourceRow[]> {
    const res = await this.batchApi.listNamespacedJob({ namespace });
    return res.items.map((j) => {
      const succeeded = j.status?.succeeded ?? 0;
      const failed = j.status?.failed ?? 0;
      const active = j.status?.active ?? 0;
      const completions = j.spec?.completions ?? 1;
      let status = 'Running';
      if (succeeded >= completions) status = 'Complete';
      else if (failed > 0 && active === 0) status = 'Failed';
      return {
        name: j.metadata?.name ?? '',
        namespace: j.metadata?.namespace,
        raw: j,
        cells: {
          name: j.metadata?.name ?? '',
          status,
          completions: `${succeeded}/${completions}`,
          age: this.formatAge(j.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listCronJobs(namespace: string): Promise<ResourceRow[]> {
    const res = await this.batchApi.listNamespacedCronJob({ namespace });
    return res.items.map((cj) => ({
      name: cj.metadata?.name ?? '',
      namespace: cj.metadata?.namespace,
      raw: cj,
      cells: {
        name: cj.metadata?.name ?? '',
        schedule: cj.spec?.schedule ?? '',
        suspend: String(cj.spec?.suspend ?? false),
        active: String(cj.status?.active?.length ?? 0),
        lastSchedule: cj.status?.lastScheduleTime
          ? this.formatAge(cj.status.lastScheduleTime)
          : 'N/A',
        age: this.formatAge(cj.metadata?.creationTimestamp),
      },
    }));
  }

  private async listIngresses(namespace: string): Promise<ResourceRow[]> {
    const res = await this.networkingApi.listNamespacedIngress({ namespace });
    return res.items.map((ing) => {
      const hosts = (ing.spec?.rules ?? []).map(r => r.host ?? '*').join(', ');
      const addresses = (ing.status?.loadBalancer?.ingress ?? [])
        .map(i => i.ip ?? i.hostname ?? '')
        .filter(Boolean)
        .join(', ') || '<pending>';
      const ports = (ing.spec?.tls?.length ?? 0) > 0 ? '80, 443' : '80';
      return {
        name: ing.metadata?.name ?? '',
        namespace: ing.metadata?.namespace,
        raw: ing,
        cells: {
          name: ing.metadata?.name ?? '',
          class: ing.spec?.ingressClassName ?? '<none>',
          hosts,
          address: addresses,
          ports,
          age: this.formatAge(ing.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listPVCs(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedPersistentVolumeClaim({ namespace });
    return res.items.map((pvc) => ({
      name: pvc.metadata?.name ?? '',
      namespace: pvc.metadata?.namespace,
      raw: pvc,
      cells: {
        name: pvc.metadata?.name ?? '',
        status: pvc.status?.phase ?? 'Unknown',
        volume: pvc.spec?.volumeName ?? '',
        capacity: pvc.status?.capacity?.['storage'] ?? '',
        accessModes: (pvc.status?.accessModes ?? []).join(', '),
        storageClass: pvc.spec?.storageClassName ?? '',
        age: this.formatAge(pvc.metadata?.creationTimestamp),
      },
    }));
  }

  private async listPVs(): Promise<ResourceRow[]> {
    const res = await this.coreApi.listPersistentVolume();
    return res.items.map((pv) => ({
      name: pv.metadata?.name ?? '',
      raw: pv,
      cells: {
        name: pv.metadata?.name ?? '',
        capacity: pv.spec?.capacity?.['storage'] ?? '',
        accessModes: (pv.spec?.accessModes ?? []).join(', '),
        reclaimPolicy: pv.spec?.persistentVolumeReclaimPolicy ?? '',
        status: pv.status?.phase ?? 'Unknown',
        claim: pv.spec?.claimRef
          ? `${pv.spec.claimRef.namespace}/${pv.spec.claimRef.name}`
          : '',
        storageClass: pv.spec?.storageClassName ?? '',
        age: this.formatAge(pv.metadata?.creationTimestamp),
      },
    }));
  }

  private async listEvents(namespace: string): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNamespacedEvent({ namespace });
    return res.items.map((evt) => {
      const obj = evt.involvedObject;
      const objectStr = obj ? `${obj.kind}/${obj.name}` : '';
      return {
        name: evt.metadata?.name ?? '',
        namespace: evt.metadata?.namespace,
        raw: evt,
        cells: {
          type: evt.type ?? '',
          reason: evt.reason ?? '',
          object: objectStr,
          message: evt.message ?? '',
          age: this.formatAge(evt.metadata?.creationTimestamp),
        },
      };
    });
  }

  private async listNodes(): Promise<ResourceRow[]> {
    const res = await this.coreApi.listNode();
    return res.items.map((node) => {
      const labels = node.metadata?.labels ?? {};
      const roles = Object.keys(labels)
        .filter((k) => k.startsWith('node-role.kubernetes.io/'))
        .map((k) => k.replace('node-role.kubernetes.io/', ''))
        .join(',') || 'none';

      const conditions = node.status?.conditions ?? [];
      const readyCond = conditions.find((c) => c.type === 'Ready');
      const statusStr = readyCond?.status === 'True' ? 'Ready' : 'NotReady';

      const version = node.status?.nodeInfo?.kubeletVersion ?? '';

      return {
        name: node.metadata?.name ?? '',
        raw: node,
        cells: {
          name: node.metadata?.name ?? '',
          status: statusStr,
          roles,
          version,
          age: this.formatAge(node.metadata?.creationTimestamp),
        },
      };
    });
  }

  // ── Age formatting ──────────────────────────────────────────────────────────

  formatAge(timestamp?: Date | string | null): string {
    if (!timestamp) return 'unknown';
    const ts = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    const diffMs = Date.now() - ts.getTime();
    if (diffMs < 0) return '0s';

    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return `${diffSec}s`;
    if (diffHour < 1) return `${diffMin}m${diffSec % 60}s`;
    if (diffDay < 1) return `${diffHour}h${diffMin % 60}m`;
    return `${diffDay}d${diffHour % 24}h`;
  }
}
