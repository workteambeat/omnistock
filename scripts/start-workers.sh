#!/bin/bash
set -e

echo "Starting OmniStock queue workers..."

# Export required env vars
export REDIS_URL="${REDIS_URL:-redis://localhost:6379}"
export NODE_ENV="${NODE_ENV:-production}"

# Start workers in background
node -r tsx/register src/lib/queue/workers/index.ts &

WORKER_PID=$!
echo "Workers started with PID: $WORKER_PID"

# Trap signals to gracefully shutdown workers
trap "kill $WORKER_PID; wait $WORKER_PID; echo 'Workers stopped'; exit 0" SIGTERM SIGINT

# Wait for worker process
wait $WORKER_PID