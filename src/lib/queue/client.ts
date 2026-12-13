import { Queue, Worker, QueueEvents } from 'bullmq';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const QUEUE_NAMES = {
  webhooks: 'webhooks',
  alerts: 'alerts',
  reports: 'reports',
  emails: 'emails',
  sync: 'sync',
} as const;

export type QueueName = typeof QUEUE_NAMES[keyof typeof QUEUE_NAMES];

export interface JobData {
  webhooks: { webhookId: string; payload: unknown; attempt: number };
  alerts: { orgId: string; type: 'evaluate' | 'notify'; alertId?: string };
  reports: { 
    orgId: string; 
    type: 'stock' | 'kardex' | 'dashboard' | 'alerts' | 'abc';
    format: 'pdf' | 'xlsx';
    filters: Record<string, unknown>;
    userId: string;
  };
  emails: { to: string; subject: string; html: string; attachments?: Array<{ filename: string; content: Buffer }> };
  sync: { orgId: string; entity: string; action: 'create' | 'update' | 'delete'; data: unknown };
};

const connection = {
  url: redisUrl,
};

export function createQueue(name: QueueName): Queue {
  return new Queue(name, {
    connection,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
  });
}

export function createWorker<T extends QueueName>(
  name: T,
  processor: (job: { data: JobData[T] }) => Promise<void>,
  options?: { concurrency?: number }
) {
  return new Worker(name, async (job) => {
    await processor(job as { data: JobData[T] });
  }, {
    connection,
    concurrency: options?.concurrency ?? 5,
    limiter: { max: 10, duration: 1000 },
  });
}

export function createQueueEvents(name: QueueName): QueueEvents {
  return new QueueEvents(name, { connection });
}

export const queues = {
  webhooks: createQueue(QUEUE_NAMES.webhooks),
  alerts: createQueue(QUEUE_NAMES.alerts),
  reports: createQueue(QUEUE_NAMES.reports),
  emails: createQueue(QUEUE_NAMES.emails),
  sync: createQueue(QUEUE_NAMES.sync),
};

export async function addJob<T extends QueueName>(
  queueName: T,
  jobName: string,
  data: JobData[T],
  options?: { priority?: number; delay?: number; jobId?: string }
) {
  const queue = queues[queueName];
  return queue.add(jobName, data, {
    priority: options?.priority ?? 0,
    delay: options?.delay ?? 0,
    jobId: options?.jobId,
  });
}

export async function closeQueues(): Promise<void> {
  await Promise.all(Object.values(queues).map((q) => q.close()));
}