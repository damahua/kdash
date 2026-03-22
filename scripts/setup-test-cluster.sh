#!/usr/bin/env bash
# scripts/setup-test-cluster.sh
set -euo pipefail

echo "=== kdash Test Cluster Setup ==="

# Start minikube if not running
if ! minikube status 2>/dev/null | grep -q "Running"; then
  echo "Starting minikube..."
  if [[ "$(uname -m)" == "arm64" ]]; then
    minikube start --driver=docker
  else
    minikube start
  fi
else
  echo "Minikube already running"
fi

echo ""
echo "Creating namespaces..."
kubectl create namespace staging --dry-run=client -o yaml | kubectl apply -f -
kubectl create namespace production --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Deploying workloads to staging..."
kubectl create deployment nginx --image=nginx -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl scale deployment nginx --replicas=3 -n staging
kubectl create deployment redis --image=redis -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl expose deployment nginx --port=80 -n staging --dry-run=client -o yaml | kubectl apply -f -
kubectl create configmap app-config --from-literal=ENV=dev --from-literal=LOG_LEVEL=info -n staging --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Deploying workloads to production..."
kubectl create deployment api --image=nginx -n production --dry-run=client -o yaml | kubectl apply -f -
kubectl scale deployment api --replicas=5 -n production

# StatefulSet with headless service
kubectl apply -n production -f - <<'EOF'
apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 5432
    targetPort: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 2
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: postgres
        image: postgres:16
        env:
        - name: POSTGRES_PASSWORD
          value: testpass
EOF

kubectl create secret generic db-creds --from-literal=password=testpass123 -n production --dry-run=client -o yaml | kubectl apply -f -
kubectl expose deployment api --port=80 -n production --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "Waiting for pods to be ready..."
kubectl wait --for=condition=available deployment/nginx -n staging --timeout=120s || true
kubectl wait --for=condition=available deployment/api -n production --timeout=120s || true

echo ""
echo "=== Cluster ready ==="
echo "Namespaces: default, staging, production"
echo "Run: npx tsx bin/kdash.ts"
