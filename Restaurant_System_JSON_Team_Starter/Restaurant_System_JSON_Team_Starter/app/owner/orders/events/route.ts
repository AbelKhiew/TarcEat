import { ownedRestaurant, RuleError } from '@/shared/auth/permissions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  const restaurantId = new URL(request.url).searchParams.get('restaurantId');
  if (!restaurantId) return new Response(null, { status: 400 });
  try {
    await ownedRestaurant(restaurantId);
  } catch (error) {
    return new Response(null, { status: error instanceof RuleError ? 403 : 503 });
  }

  const origin = process.env.SUPABASE_URL;
  const apiKey = process.env.SUPABASE_SECRET_KEY;
  if (!origin || !apiKey) return new Response(null, { status: 503 });

  const url = new URL('/realtime/v1/websocket', origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.search = new URLSearchParams({ apikey: apiKey, vsn: '1.0.0' }).toString();
  const accessToken = process.env.SUPABASE_REALTIME_SERVICE_ROLE_KEY;
  const topic = `realtime:tarceat:kitchen:${restaurantId}`;
  const encoder = new TextEncoder();

  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let socket: WebSocket;
      try {
        socket = new WebSocket(url);
      } catch {
        controller.close();
        return;
      }
      let closed = false;
      let joined = false;
      let heartbeatRef: string | null = null;
      let ref = 1;
      const send = (message: string) => controller.enqueue(encoder.encode(message));
      const connectionTimeout = setTimeout(() => { if (!joined) stop(); }, 8000);
      const streamTimeout = setTimeout(() => stop(), 50_000);
      const heartbeat = setInterval(() => {
        if (heartbeatRef !== null || socket.readyState !== WebSocket.OPEN) return stop();
        heartbeatRef = String(++ref);
        socket.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: heartbeatRef }));
        send(': keepalive\n\n');
      }, 20_000);
      stop = () => {
        if (closed) return;
        closed = true;
        clearTimeout(connectionTimeout);
        clearTimeout(streamTimeout);
        clearInterval(heartbeat);
        request.signal.removeEventListener('abort', stop);
        if (socket.readyState < WebSocket.CLOSING) socket.close();
        try { controller.close(); } catch { /* The stream was already cancelled. */ }
      };
      request.signal.addEventListener('abort', stop, { once: true });
      if (request.signal.aborted) return stop();
      send('retry: 3000\n\n');

      socket.addEventListener('open', () => socket.send(JSON.stringify({
        topic, event: 'phx_join', ref: '1', join_ref: '1',
        payload: {
          config: { private: true, broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [] },
          ...(accessToken && { access_token: accessToken }),
        },
      })));
      socket.addEventListener('message', ({ data }) => {
        if (closed || typeof data !== 'string') return;
        let message;
        try { message = JSON.parse(data); } catch { return; }
        if (message?.topic === 'phoenix' && message.event === 'phx_reply' && message.ref === heartbeatRef) {
          heartbeatRef = null;
        }
        if (message?.topic !== topic) return;
        if (message.event === 'phx_reply' && message.ref === '1') {
          if (message.payload?.status !== 'ok') return stop();
          joined = true;
          send('event: ready\ndata: {}\n\n');
        }
        if (message.event === 'phx_error' || message.event === 'phx_close') stop();
        if (joined && message.event === 'broadcast' && message.payload?.event === 'pending-order') {
          send('event: pending-order\ndata: {}\n\n');
        }
      });
      socket.addEventListener('error', stop);
      socket.addEventListener('close', stop);
    },
    cancel() { stop(); },
  });

  return new Response(stream, { headers: {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'private, no-store, no-transform',
    'X-Accel-Buffering': 'no',
  } });
}
