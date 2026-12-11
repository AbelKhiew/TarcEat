"use client";
import Link from 'next/link';
import './orderAlert.css';
import { useEffect, useRef, useState } from 'react';
import type { Order, Restaurant, OrderStatus } from '@/shared/types';
import { getSession } from '@/shared/auth/getSession';
import { listMyRestaurants } from '@/member-1/module-1-onboarding/functions/listMyRestaurants';
import { listRestaurantOrders } from '../functions/listRestaurantOrders';
import { updateOrderStatus } from '../functions/updateOrderStatus';
import { completeTakeawayOrder } from '../functions/completeTakeawayOrder';
import { decideCancellation } from '../functions/decideCancellation';
import { archiveOrder } from '../functions/archiveOrder';
import { listKitchenOrderItems } from '../functions/listKitchenOrderItems';
import { listArchivedRestaurantOrders } from '../functions/listArchivedRestaurantOrders';

const orderSections = [
  { id: 'dine-in-orders', title: 'Dine-in orders', mode: 'dine_in' },
  { id: 'pickup-orders', title: 'Pickup orders', mode: 'pickup' },
  { id: 'delivery-orders', title: 'Delivery orders', mode: 'delivery' },
] as const;

const money = (sen: number) => `RM ${(sen/100).toFixed(2)}`;
// Use the item snapshots saved with the order, not the current menu.
function KitchenOrderItems({ restaurantId, orderId }: { restaurantId: string; orderId: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: string; itemName: string; quantity: number; note: string }[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listKitchenOrderItems(restaurantId, orderId);
      if (response.ok) setItems(response.data);
      else setError(response.error.message);
    } catch {
      setError('Could not load order items. Try again.');
    } finally {
      setLoading(false);
    }
  };
  const toggle = () => {
    setOpen(!open);
    if (!open && items === null && !loading) void load();
  };
  return <div className="stack">
    <button type="button" className="button button-secondary" aria-expanded={open}
      aria-controls={'kitchen-items-' + orderId} onClick={toggle}>
      {open ? 'Hide order items' : 'View order items'}
    </button>
    <div id={'kitchen-items-' + orderId} hidden={!open}>
      {loading && <p role="status">Loading order items…</p>}
      {error && <p role="alert">{error}</p>}
      {items?.length === 0 && <p className="muted">No items were recorded for this order.</p>}
      {!!items?.length && <ul>{items.map(item => <li key={item.id}>
        <strong>{item.quantity} × {item.itemName}</strong>
        {item.note && <div>Note: {item.note}</div>}
      </li>)}</ul>}
    </div>
  </div>;
}

export default function KitchenQueue() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [view, setView] = useState<'current' | 'archived'>('current');
  const [history, setHistory] = useState<{
    orders: { id: string; mode: Order['mode']; status: OrderStatus; totalSen: number; archivedAt: string }[];
    error: string;
  } | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [alertIds, setAlertIds] = useState<string[]>([]);
  const [sound, setSound] = useState(false);
  const [live, setLive] = useState(false);
  const soundEnabled = useRef(false);
  const knownIds = useRef(new Set<string>());
  const audio = useRef<AudioContext | null>(null);
  const initialized = useRef(false);
  useEffect(() => {
    void Promise.all([listMyRestaurants(), getSession()]).then(([r, session]) => {
      if (!r.ok) { setMessage(r.error.message); return; }
      setRestaurants(r.data);
      // Match the restaurant selected for the owner dashboard.
      const selected = session.ok ? session.data.selectedRestaurantId : null;
      if (selected && r.data.some(restaurant => restaurant.id === selected)) setRestaurantId(selected);
    });
  }, []);
  useEffect(() => { knownIds.current.clear(); initialized.current = false; setOrders([]); setAlertIds([]); }, [restaurantId]);
  useEffect(() => {
    if (!restaurantId) return;
    let active = true;
    let connected = false;
    let refreshing = false;
    let refreshQueued = false;
    let bannerTimeout: ReturnType<typeof setTimeout> | undefined;
    const stream = new EventSource(`/owner/orders/events?restaurantId=${encodeURIComponent(restaurantId)}`);
    setLive(false);
    async function refresh() {
      if (refreshing) { refreshQueued = true; return; }
      refreshing = true;
      try {
        const res = await listRestaurantOrders(restaurantId);
        if (!active) return;
        if (!res.ok) { setMessage(res.error.message); return; }
        const pending = res.data.filter(order => order.status === 'pending');
        if (initialized.current) {
          const fresh = pending.filter(order => !knownIds.current.has(order.id));
          if (fresh.length) {
            setAlertIds(fresh.map(order => order.id));
            clearTimeout(bannerTimeout);
            bannerTimeout = setTimeout(() => { if (active) setAlertIds([]); }, 9000);
            if (soundEnabled.current && audio.current) {
              try {
                const ctx = audio.current;
                const oscillator = ctx.createOscillator();
                const gain = ctx.createGain();
                oscillator.frequency.value = 720;
                gain.gain.value = 0.09;
                oscillator.connect(gain);
                gain.connect(ctx.destination);
                oscillator.start();
                oscillator.stop(ctx.currentTime + 0.23);
              } catch { /* Sound can be blocked; the banner still works. */ }
            }
          }
        }
        pending.forEach(order => knownIds.current.add(order.id));
        initialized.current = true;
        setOrders(res.data);
      } catch {
        if (active) setMessage('Cannot refresh the kitchen queue.');
      } finally {
        refreshing = false;
        if (active && refreshQueued) { refreshQueued = false; void refresh(); }
      }
    }
    void refresh();
    stream.addEventListener('ready', () => { connected = true; setLive(true); void refresh(); });
    stream.addEventListener('pending-order', () => { void refresh(); });
    stream.onerror = () => { connected = false; setLive(false); };
    let ticks = 0;
    const handle = setInterval(() => {
      ticks += 1;
      if (!connected || ticks % 5 === 0) void refresh();
    }, 4000);
    return () => {
      active = false;
      stream.close();
      clearInterval(handle);
      clearTimeout(bannerTimeout);
    };
  }, [restaurantId]);
  useEffect(() => {
    setHistory(null);
    if (view !== 'archived' || !restaurantId) return;
    let active = true;
    void listArchivedRestaurantOrders(restaurantId).then(res => {
      if (active) setHistory(res.ok ? { orders: res.data, error: '' } : { orders: [], error: res.error.message });
    }).catch(() => {
      if (active) setHistory({ orders: [], error: 'Could not load archived orders. Try again.' });
    });
    return () => { active = false; };
  }, [restaurantId, view, historyRefresh]);
  const toggleSound = async () => {
    if (sound) { soundEnabled.current = false; setSound(false); return; }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      soundEnabled.current = true;
      setSound(true);
    } catch { setMessage('Browser blocked sound. Visual alerts will still work.'); }
  };
  const run = async (action: () => Promise<{ok:true;data:unknown}|{ok:false;error:{message:string}}>) => {
    setBusy(true); setMessage('');
    try { const res = await action(); if (!res.ok) setMessage(res.error.message);
      else { setMessage('Saved successfully.'); if (restaurantId) {
        const next = await listRestaurantOrders(restaurantId); if (next.ok) setOrders(next.data);
      } } }
    catch { setMessage('Cannot update this order.'); }
    finally { setBusy(false); }
  };
  return <section className="stack"><p className="eyebrow">Module 4 · Restaurant Owner</p><h1>Kitchen Order Queue</h1>
    <p className="muted">Orders: Pending → Preparing → Ready. Pickup and delivery can then be completed.</p>
    <div className="panel stack">{!restaurantId && <div className="actions-row"><Link className="button button-secondary" href="/owner#restaurants">Select a restaurant first</Link></div>}<label>My restaurant<select className="field" value={restaurantId} disabled>
      {restaurants.length === 0 && <option value="">Sign in as restaurant owner</option>}
      {restaurants.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <button className="button button-secondary" onClick={() => void toggleSound()}>{sound ? 'Disable' : 'Enable'} sound notification</button>
      {restaurantId && <p className="muted" role="status">{live ? 'Live order alerts connected.' : 'Checking for orders every 4 seconds.'}</p>}
    </div>
    {restaurantId && <div className="actions-row" aria-label="Order views" role="group">
      <button type="button" className="button button-secondary" aria-pressed={view === 'current'}
        onClick={() => setView('current')}>Current queue</button>
      <button type="button" className="button button-secondary" aria-pressed={view === 'archived'}
        onClick={() => setView('archived')}>Archived orders</button>
    </div>}
    {alertIds.length > 0 && <div className="notice tarceat-alert" role="alert"><strong>🔔 New Pending order received! ({alertIds.length})</strong></div>}
    {message && <p className="notice" role="status">{message}</p>}
    {view === 'archived' && restaurantId && <section className="stack" aria-labelledby="archived-orders-heading">
      <h2 id="archived-orders-heading">Archived orders</h2>
      <p className="muted">These orders are kept for reference and do not appear in the current kitchen queue.</p>
      <div className="actions-row"><button type="button" className="button button-secondary"
        disabled={!history} onClick={() => setHistoryRefresh(x => x + 1)}>Refresh archived orders</button></div>
      {!history && <p role="status">Loading archived orders…</p>}
      {history?.error && <p role="alert">{history.error}</p>}
      {history && !history.error && history.orders.length === 0 && <p className="muted">No archived orders yet.</p>}
      <div className="grid">{history?.orders.map(order => <article className="panel stack" key={order.id}>
        <span className="badge">{order.status.toUpperCase()}</span>
        <b>Order {order.id.slice(0, 8)}</b>
        <p>{orderSections.find(section => section.mode === order.mode)?.title.replace(' orders', '')} · {money(order.totalSen)}</p>
        <p className="muted">Archived: <time dateTime={order.archivedAt}>{new Date(order.archivedAt).toLocaleString()}</time></p>
        <KitchenOrderItems restaurantId={restaurantId} orderId={order.id} />
      </article>)}</div>
    </section>}
    {view === 'current' && orderSections.map(section => {
      const matching = orders.filter(order => order.mode === section.mode);
      return <section key={section.id} id={section.id} className="stack" aria-labelledby={section.id + '-heading'}>
        <h2 id={section.id + '-heading'}>{section.title}</h2>
        {matching.length === 0 ? <p className="muted">No {section.title.toLowerCase()} for this restaurant yet.</p>
          : <div className="grid">{matching.map(order => <article className="panel stack" key={order.id}>
              <span className="badge">{order.status.toUpperCase()}</span>
              <b>Order {order.id.slice(0,8)}</b>
              <p>{order.contactName} · {money(order.totalSen)}</p>
              {order.mode !== 'dine_in' && order.contactPhone && <p>Phone: {order.contactPhone}</p>}
              {order.mode === 'pickup' && order.pickupTime && <p>Requested pickup: {order.pickupTime.slice(0, 5)}</p>}
              {order.mode === 'delivery' && order.deliveryAddress && <p>Delivery address: {order.deliveryAddress}</p>}
              <p className="muted">Payment: {order.paymentStatus} · Cancellation: {order.cancellationStatus}</p>
              <KitchenOrderItems restaurantId={restaurantId} orderId={order.id} />
              {order.cancellationStatus === 'requested' && <div className="stack notice notice-warning">
                <strong>Cancellation requested</strong><p>{order.cancellationReason}</p>
                <div className="actions-row"><button className="button" disabled={busy} onClick={() => void run(() => decideCancellation(order.id,true))}>Approve</button>
                  <button className="button button-secondary" disabled={busy} onClick={() => void run(() => decideCancellation(order.id,false))}>Reject</button></div>
              </div>}
              {(['pending','preparing'] as OrderStatus[]).includes(order.status) && <button className="button" disabled={busy || order.cancellationStatus === 'requested'}
                onClick={() => void run(() => updateOrderStatus(order.id, order.status === 'pending' ? 'preparing' : 'ready'))}>
                  Move to {order.status === 'pending' ? 'Preparing' : 'Ready'}</button>}
              {order.status === 'ready' && order.mode !== 'dine_in' && <button className="button" disabled={busy}
                onClick={() => void run(() => completeTakeawayOrder(order.id))}>Mark Completed</button>}
              {order.status === 'ready' && order.mode === 'dine_in' && order.visitId && <Link className="button button-secondary" href={'/owner/invoices?visit=' + encodeURIComponent(order.visitId)}>Finish at table invoice</Link>}
              {['completed','cancelled'].includes(order.status) && <button type="button" className="button button-danger" disabled={busy} onClick={() => {
                if (window.confirm('Delete this order from the current queue? The order record is kept in Archived orders.')) void run(() => archiveOrder(order.id));
              }}>Delete</button>}
          </article>)}</div>}
      </section>;
    })}
  </section>;
}
