import { requireUser } from '@/lib/auth/require-user';
import { Queue } from 'bullmq';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const connection = { url: redisUrl };

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const session = await requireUser();
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { jobId } = await params;
  
  const queue = new Queue('reports', { connection });
  const job = await queue.getJob(jobId);
  
  if (!job) {
    return new Response(JSON.stringify({ error: 'Job no encontrado' }), { 
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const state = await job.getState();
  
  if (state !== 'completed') {
    const progress = job.progress;
    return new Response(JSON.stringify({
      status: state,
      progress: typeof progress === 'number' ? progress : 0,
      message: state === 'active' ? 'Generando reporte...' : state === 'waiting' ? 'En cola...' : state,
    }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const result = job.returnvalue as { filename: string; path: string; mimeType: string; size: number } | undefined;
  
  if (!result?.path) {
    return new Response(JSON.stringify({ error: 'Archivo no disponible' }), { 
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const fs = await import('fs');
  const fileStream = fs.createReadStream(result.path);
  
  // Convert Node.js ReadStream to Web ReadableStream
  const readableStream = new ReadableStream({
    start(controller) {
      fileStream.on('data', (chunk) => controller.enqueue(chunk));
      fileStream.on('end', () => controller.close());
      fileStream.on('error', (err) => controller.error(err));
    },
    cancel() {
      fileStream.destroy();
    },
  });
  
  return new Response(readableStream, {
    headers: {
      'Content-Type': result.mimeType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
      'Content-Length': String(result.size),
    },
  });
}