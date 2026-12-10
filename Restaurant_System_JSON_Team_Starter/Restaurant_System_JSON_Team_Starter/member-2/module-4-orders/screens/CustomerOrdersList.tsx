'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listPublicRestaurants } from '@/member-1/module-1-onboarding/functions/listPublicRestaurants';
import { getSession } from '@/shared/auth/getSession';
import type { Order, Restaurant } from '@/shared/types';
import { listMyOrders } from '../functions/listMyOrders';

const rm = (sen: number) => `RM ${(sen / 100).toFixed(2)}`;

const modeLabels: Record<Order['mode'], string> = {
  pickup: 'Self-pickup',
  delivery: 'Delivery',
  dine_in: 'Dine-in',
};

export default function CustomerOrdersList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Record<string, Restaurant>>({});
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await getSession();
        if (!active) return;
        const isCustomer = session.ok && session.data.role === 'customer';
        setSignedIn(isCustomer);
        if (!isCustomer) {
          setLoading(false);
          return;
        }
        const [ordersRes, restaurantsRes] = await Promise.all([
          listMyOrders(),
          listPublicRestaurants(),
        ]);
        if (!active) return;
        if (ordersRes.ok) setOrders(ordersRes.data);
        else setError(ordersRes.error.message);

        if (restaurantsRes.ok) {
          setRestaurants(Object.fromEntries(restaurantsRes.data.map(r => [r.id, r])));
        }
      } catch {
        if (active) setError('Your orders could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <section className="panel stack">
      <h1>My orders</h1>
      {loading && <p role="status" className="muted">Loading your orders…</p>}
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      {!loading && signedIn === false && (
        <div className="stack">
          <p className="notice">Sign in with your customer account to view your orders.</p>
          <div className="actions-row">
            <Link className="button" href="/login">Sign in</Link>
            <Link className="button button-secondary" href="/restaurants">Browse restaurants</Link>
          </div>
        </div>
      )}
      {!loading && signedIn && !error && orders.length === 0 && (
        <div className="stack">
          <p className="muted">You have not placed any orders yet.</p>
          <div className="actions-row">
            <Link className="button" href="/restaurants">Browse restaurants</Link>
          </div>
        </div>
      )}
      {!loading && signedIn && orders.length > 0 && (
        <div className="grid">
          {orders.map(order => {
            const restaurantName = restaurants[order.restaurantId]?.name ?? 'Restaurant';
            const placedAt = new Date(order.createdAt).toLocaleString('en-MY', {
              timeZone: 'Asia/Kuala_Lumpur',
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            return (
              <article className="panel stack" key={order.id}>
                <div className="actions-row">
                  <span className="badge">{order.status.toUpperCase()}</span>
                  <span className="muted">{modeLabels[order.mode]}</span>
                </div>
                <h2>{restaurantName}</h2>
                <p className="muted">Order #{order.id.slice(0, 8)} · {placedAt}</p>
                <p>
                  <strong>{rm(order.totalSen)}</strong> · Payment: {order.paymentStatus}
                </p>
                <div className="actions-row">
                  <Link
                    className="button button-secondary"
                    href={`/order-status?order=${encodeURIComponent(order.id)}`}
                  >
                    View order
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
