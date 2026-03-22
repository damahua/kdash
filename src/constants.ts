// src/constants.ts

import type { ResourceTabConfig, SubTabConfig } from './types.js';

const COMMON_SUB_TABS: SubTabConfig[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'events', label: 'Events' },
  { key: 'yaml', label: 'YAML' },
];

const WORKLOAD_SUB_TABS: SubTabConfig[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'pods', label: 'Pods' },
  { key: 'events', label: 'Events' },
  { key: 'yaml', label: 'YAML' },
];

export const RESOURCE_TABS: ResourceTabConfig[] = [
  // ── Workloads ─────────────────────────────────────
  {
    key: 'deployments',
    label: 'Deployments',
    shortLabel: 'Deploy',
    kind: 'Deployment',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'upToDate', label: 'UP-TO-DATE' },
      { key: 'available', label: 'AVAILABLE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: WORKLOAD_SUB_TABS,
  },
  {
    key: 'statefulsets',
    label: 'StatefulSets',
    shortLabel: 'STS',
    kind: 'StatefulSet',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: WORKLOAD_SUB_TABS,
  },
  {
    key: 'daemonsets',
    label: 'DaemonSets',
    shortLabel: 'DS',
    kind: 'DaemonSet',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'desired', label: 'DESIRED' },
      { key: 'current', label: 'CURRENT' },
      { key: 'ready', label: 'READY' },
      { key: 'available', label: 'AVAILABLE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: WORKLOAD_SUB_TABS,
  },
  {
    key: 'pods',
    label: 'Pods',
    shortLabel: 'Pods',
    kind: 'Pod',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'ready', label: 'READY' },
      { key: 'status', label: 'STATUS' },
      { key: 'restarts', label: 'RESTARTS' },
      { key: 'age', label: 'AGE' },
      { key: 'node', label: 'NODE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'containers', label: 'Containers' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
      { key: 'logs', label: 'Logs' },
    ],
  },
  // ── Batch ─────────────────────────────────────────
  {
    key: 'jobs',
    label: 'Jobs',
    shortLabel: 'Job',
    kind: 'Job',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'status', label: 'STATUS' },
      { key: 'completions', label: 'COMPLETIONS' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: WORKLOAD_SUB_TABS,
  },
  {
    key: 'cronjobs',
    label: 'CronJobs',
    shortLabel: 'CJ',
    kind: 'CronJob',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'schedule', label: 'SCHEDULE' },
      { key: 'suspend', label: 'SUSPEND' },
      { key: 'active', label: 'ACTIVE' },
      { key: 'lastSchedule', label: 'LAST SCHEDULE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  // ── Networking ────────────────────────────────────
  {
    key: 'services',
    label: 'Services',
    shortLabel: 'Svc',
    kind: 'Service',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'type', label: 'TYPE' },
      { key: 'clusterIP', label: 'CLUSTER-IP' },
      { key: 'ports', label: 'PORT(S)' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: [
      { key: 'overview', label: 'Overview' },
      { key: 'endpoints', label: 'Endpoints' },
      { key: 'events', label: 'Events' },
      { key: 'yaml', label: 'YAML' },
    ],
  },
  {
    key: 'ingresses',
    label: 'Ingresses',
    shortLabel: 'Ing',
    kind: 'Ingress',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'class', label: 'CLASS' },
      { key: 'hosts', label: 'HOSTS' },
      { key: 'address', label: 'ADDRESS' },
      { key: 'ports', label: 'PORTS' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  // ── Config ────────────────────────────────────────
  {
    key: 'configmaps',
    label: 'ConfigMaps',
    shortLabel: 'CM',
    kind: 'ConfigMap',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'dataCount', label: 'DATA' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'secrets',
    label: 'Secrets',
    shortLabel: 'Sec',
    kind: 'Secret',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'type', label: 'TYPE' },
      { key: 'dataCount', label: 'DATA' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  // ── Storage ───────────────────────────────────────
  {
    key: 'pvcs',
    label: 'PVCs',
    shortLabel: 'PVC',
    kind: 'PersistentVolumeClaim',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'status', label: 'STATUS' },
      { key: 'volume', label: 'VOLUME' },
      { key: 'capacity', label: 'CAPACITY' },
      { key: 'accessModes', label: 'ACCESS MODES' },
      { key: 'storageClass', label: 'STORAGECLASS' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'pvs',
    label: 'PVs',
    shortLabel: 'PV',
    kind: 'PersistentVolume',
    clusterScoped: true,
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'capacity', label: 'CAPACITY' },
      { key: 'accessModes', label: 'ACCESS MODES' },
      { key: 'reclaimPolicy', label: 'RECLAIM' },
      { key: 'status', label: 'STATUS' },
      { key: 'claim', label: 'CLAIM' },
      { key: 'storageClass', label: 'STORAGECLASS' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  // ── Cluster ───────────────────────────────────────
  {
    key: 'events',
    label: 'Events',
    shortLabel: 'Evt',
    kind: 'Event',
    columns: [
      { key: 'type', label: 'TYPE' },
      { key: 'reason', label: 'REASON' },
      { key: 'object', label: 'OBJECT' },
      { key: 'message', label: 'MESSAGE' },
      { key: 'age', label: 'AGE' },
    ],
    subTabs: COMMON_SUB_TABS,
  },
  {
    key: 'nodes',
    label: 'Nodes',
    shortLabel: 'Node',
    kind: 'Node',
    columns: [
      { key: 'name', label: 'NAME' },
      { key: 'status', label: 'STATUS' },
      { key: 'roles', label: 'ROLES' },
      { key: 'version', label: 'VERSION' },
      { key: 'age', label: 'AGE' },
    ],
    clusterScoped: true,
    subTabs: COMMON_SUB_TABS,
  },
];

export const POLL_INTERVAL_MS = 5000;
export const AI_MAX_DESCRIBE_SIZE = 8 * 1024;
export const AI_MAX_CONTEXT_SIZE = 16 * 1024;
export const AI_MAX_HISTORY = 5;
export const AI_TIMEOUT_MS = 60000;
export const MIN_TERMINAL_COLS = 80;
export const MIN_TERMINAL_ROWS = 24;
