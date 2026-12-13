import { requireUser } from '@/lib/auth/require-user';
import { queues, addJob, QueueName } from '@/lib/queue/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { type, format, filters = {} } = body;

  const validTypes = ['stock', 'kardex', 'dashboard', 'alerts', 'abc'];
  const validFormats = ['pdf', 'xlsx'];

  if (!validTypes.includes(type)) {
    return new Response(JSON.stringify({ error: 'Tipo de reporte inválido' }), { 
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!validFormats.includes(format)) {
    return new Response(JSON.stringify({ error: 'Formato inválido' }), { 
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (type === 'kardex' && !filters.productId) {
    return new Response(JSON.stringify({ error: 'productId es requerido para kardex' }), { 
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const orgId = session.user.orgId;
  const userId = session.user.id;

  const jobId = `report-${type}-${format}-${orgId}-${Date.now()}`;
  
  const job = await addJob<QueueName>(
    'reports',
    'generate-report',
    {
      orgId,
      type,
      format,
      filters,
      userId,
    },
    { jobId, priority: type === 'dashboard' ? 10 : 0 }
  );

  return new Response(JSON.stringify({
    jobId: job.id,
    status: 'queued',
    message: 'Reporte encolado para generación',
    downloadUrl: `/api/reports/download/${job.id}`,
  }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' }
  });
}