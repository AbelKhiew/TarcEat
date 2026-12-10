'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { OrderDetails } from '@/shared/types';
import { getOrder } from '../functions/getOrder';
import { requestCancellation } from '../functions/requestCancellation';

export default function CustomerOrderTracker() {
  const [orderId, setOrderId] = useState('');
  const [token, setToken] = useState('');
  const [placed, setPlaced] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [message, setMessage] = useState('');
  const [trackingError, setTrackingError] = useState('');

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setOrderId(query.get('order') || '');
    setToken(query.get('token') || '');
    if ((query.get('order')?.trim().length ?? 0) > 200 || (query.get('token')?.trim().length ?? 0) > 200) {
      setTrackingError('Enter an order ID and tracking token of up to 200 characters.');
    }
    setPlaced(query.get('placed') === '1' && !!query.get('order'));
  }, []);

  useEffect(() => {
    if (!orderId.trim() || orderId.trim().length > 200 || token.trim().length > 200) return;
    let active = true;
    let refreshing = false;
    async function refresh() {
      if (refreshing) return;
      refreshing = true;
      try {
        const response = await getOrder({ orderId: orderId.trim(), guestTrackingToken: token.trim() || null });
        if (!active) return;
        if (response.ok) {
          setDetails(response.data);
          setTrackingError('');
        } else {
          setDetails(null);
          setTrackingError(response.error.message);
        }
      } catch {
        if (active) setTrackingError('The order status could not be loaded. Retrying…');
      } finally {
        refreshing = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 4000);
    return () => { active = false; clearInterval(timer); };
  }, [orderId, token]);

  async function cancel() {
    const response = await requestCancellation({ orderId: orderId.trim(), guestTrackingToken: token.trim() || null, reason });
    setMessage(response.ok ? 'Cancellation request sent to the restaurant owner.' : response.error.message);
    if (response.ok) setDetails(current => current ? { ...current, order: response.data } : current);
  }

  const order = details?.order.id === orderId.trim() ? details.order : null;
  return <section className="stack">
    <h1>{placed ? 'Order placed!' : 'Track your order'}</h1>
    <p className="muted">Your order status updates automatically while this page is open.</p>
    {token && (placed || order?.customerId === null) && <p className="notice notice-warning">
      <strong>Keep this page open to track your guest order.</strong> If you close it, you’ll need this link to view your order again.
    </p>}
    <div className="panel stack">
      {placed ? <p>Order ID: <code>{orderId}</code></p> : <>
        <label>Order ID <input className="field" maxLength={200} value={orderId} onChange={event => {
          setOrderId(event.target.value); setDetails(null); setTrackingError('');
        }} /></label>
        <label>Guest tracking token (if ordering as guest) <input className="field" maxLength={200} value={token} onChange={event => {
          setToken(event.target.value); setDetails(null); setTrackingError('');
        }} /></label>
      </>}
      {order && details ? <>
        <span className="badge" role="status">{order.status.toUpperCase()}</span>
        <p>Mode: {order.mode.replace('_', '-')} · Total: RM {(order.totalSen / 100).toFixed(2)}</p>
        {order.mode === 'pickup' && order.pickupTime && <p>Requested pickup: {order.pickupTime.slice(0, 5)}</p>}
        {details.items.map(item => <p key={item.id}>{item.quantity} × {item.itemName} — RM {(item.lineTotalSen / 100).toFixed(2)}</p>)}
        <p>Cancellation: {order.cancellationStatus}</p>
        {order.status === 'pending' && order.cancellationStatus !== 'requested' && <>
          <label>Why cancel? <input className="field" maxLength={250} value={reason}
            onChange={event => setReason(event.target.value)} /></label>
          <button className="button button-secondary" disabled={!reason.trim()}
            onClick={() => void cancel()}>Request cancellation</button>
        </>}
      </> : orderId.trim() && !trackingError && <p role="status">Loading order status…</p>}
      {trackingError && <p role="status" className="notice notice-warning">{trackingError}</p>}
      {message && <p role="status" className="notice notice-warning">{message}</p>}
    </div>
    <div className="actions-row"><Link className="button button-secondary" href="/restaurants">Browse restaurants</Link></div>
  </section>;
}
