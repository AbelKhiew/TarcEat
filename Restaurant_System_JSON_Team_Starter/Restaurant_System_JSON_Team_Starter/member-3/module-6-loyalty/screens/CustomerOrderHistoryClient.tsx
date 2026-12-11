'use client';

import { useState } from 'react';
import type { OrderMode, OrderStatus } from '@/shared/types';
import type { OrderHistoryDetail } from '../functions/getMyOrderHistoryDetails';
import styles from './CustomerOrderHistory.module.css';

type Filter = 'all' | OrderStatus;
type IconName = 'bag' | 'check' | 'clock' | 'cancel' | 'food' | 'calendar' | 'delivery' | 'table';
const paths: Record<IconName, string> = {
  bag: 'M5 8h14l2 13H3L5 8Z M8 10V6a4 4 0 0 1 8 0v4',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M7 12l3 3 7-7',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 6v6l4 2',
  cancel: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M8 8l8 8 M16 8l-8 8',
  food: 'M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M18 3c-4 4-4 9 0 10h2 M20 3v18',
  calendar: 'M3 5h18v16H3Z M7 2v6 M17 2v6 M3 10h18',
  delivery: 'M2 5h12v12H2Z M14 9h4l4 5v3h-8 M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z M20 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  table: 'M3 7h18 M5 7v14 M19 7v14 M8 3h8',
};
function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
const labels: Record<Filter, string> = { all: 'All Orders', pending: 'Pending', preparing: 'Preparing', ready: 'Ready', completed: 'Completed', cancelled: 'Cancelled' };
const statusIcons: Record<OrderStatus, IconName> = { pending: 'clock', preparing: 'clock', ready: 'check', completed: 'check', cancelled: 'cancel' };
const modes: Record<OrderMode, { label: string; icon: IconName }> = { pickup: { label: 'Self Pickup', icon: 'bag' }, delivery: { label: 'Delivery', icon: 'delivery' }, dine_in: { label: 'Dine In', icon: 'table' } };
const filters: Filter[] = ['all', 'pending', 'preparing', 'ready', 'completed', 'cancelled'];
const dateFormat = new Intl.DateTimeFormat('en-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kuala_Lumpur' });

export default function CustomerOrderHistoryClient({ orders }: { orders: OrderHistoryDetail[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const counts = { all: orders.length, pending: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 };
  orders.forEach(order => counts[order.status]++);
  const visible = orders.filter(order => filter === 'all' || order.status === filter);
  const summary: Filter[] = ['all', 'completed', 'pending', 'cancelled'];
  return <>
    <header className={styles.header}>
      <div><h1>My orders</h1><p>View and manage your orders.</p></div>
      <div className={styles.summary}>{summary.map(key => <div className={styles.stat} key={key}>
        <Icon name={key === 'all' ? 'bag' : statusIcons[key]} /><div><span>{key === 'all' ? 'Total Orders' : labels[key]}</span><strong>{counts[key]}</strong></div>
      </div>)}</div>
    </header>
    <nav className={styles.filters} aria-label="Filter orders">{filters.map(key => <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)} className={filter === key ? styles.active : ''}>{labels[key]} ({counts[key]})</button>)}</nav>
    <div className={styles.list} aria-live="polite">
      {visible.length === 0 && <p className={styles.empty}>{orders.length ? 'No orders with this status.' : 'No orders yet.'}</p>}
      {visible.map(order => {
        const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
        return <article className={styles.order} key={order.id}>
          <div className={styles.identity}>
            <div className={styles.photo}><Icon name="food" />{order.imageUrl && <img src={order.imageUrl} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}</div>
            <div className={styles.identityText}><h2 title={order.id}>Order #{order.id.slice(0, 8).toUpperCase()}</h2><p>{order.restaurantName}</p><div className={styles.date}><Icon name="calendar" /><time dateTime={order.createdAt}>{dateFormat.format(new Date(order.createdAt))}</time></div></div>
          </div>
          <div className={styles.cell}><span className={`${styles.pill} ${styles[order.mode]}`}><Icon name={modes[order.mode].icon} />{modes[order.mode].label}</span></div>
          <div className={`${styles.cell} ${styles.items}`}><strong><Icon name="food" />{quantity} {quantity === 1 ? 'item' : 'items'}</strong><p>{order.items.map(item => `${item.itemName} ×${item.quantity}`).join(', ') || 'Item details unavailable'}</p></div>
          <div className={`${styles.cell} ${styles.total}`}><span>Total</span><strong>RM {(order.totalSen / 100).toFixed(2)}</strong></div>
          <div className={styles.cell}><span className={`${styles.pill} ${styles[order.status]}`}><Icon name={statusIcons[order.status]} />{labels[order.status]}</span></div>
        </article>;
      })}
    </div>
  </>;
}
