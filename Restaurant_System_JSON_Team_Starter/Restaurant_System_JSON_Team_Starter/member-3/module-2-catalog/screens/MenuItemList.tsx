'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { getSession } from '@/shared/auth/getSession';
import type { MenuItem } from '@/shared/types';
import { deleteMenuItem } from '../functions/deleteMenuItem';
import { listMenuItems } from '../functions/listMenuItems';
import { setItemAvailability } from '../functions/setItemAvailability';
import AvailabilityToggle from './AvailabilityToggle';

export default function MenuItemList() {
  const [restaurantId, setRestaurantId] = useState('');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    const session = await getSession();
    const id = session.ok && session.data.role === 'owner' ? session.data.selectedRestaurantId : null;
    if (!id) {
      setError('Sign in as an owner and select a restaurant.');
      setBusy(false);
      return;
    }
    setRestaurantId(id);
    const menu = await listMenuItems(id);
    if (menu.ok) setItems(menu.data);
    else setError(menu.error.message);
    setBusy(false);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('menuStatus');
    if (status === 'added') setNotice('Menu item added successfully.');
    else if (status === 'updated') setNotice('Menu item updated successfully.');
    if (status) {
      params.delete('menuStatus');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
    void load();
  }, [load]);

  async function toggleAvailability(item: MenuItem) {
    setBusy(true);
    setError('');
    setNotice('');
    const response = await setItemAvailability(item.id, !item.isAvailable);
    if (response.ok) {
      setNotice(`Menu item marked as ${!item.isAvailable ? 'available' : 'sold out'}.`);
      await load();
    } else {
      setError(response.error.message);
      setBusy(false);
    }
  }

  async function removeItem(item: MenuItem) {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    setNotice('');
    const response = await deleteMenuItem(item.id);
    if (response.ok) {
      setNotice('Menu item deleted successfully.');
      await load();
    } else {
      setError(`Menu item could not be deleted: ${response.error.message}`);
      setBusy(false);
    }
  }

  return (
    <section className="panel stack">
      <h1>Menu items</h1>
      {notice && <p role="status" className="notice notice-success">{notice}</p>}
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      {busy && <p role="status" className="muted">Loading or saving menu…</p>}
      {restaurantId && (
        <>
          <div className="actions-row">
            <Link className="button" href="/owner/menu/new">Add new item</Link>
            <Link className="button button-secondary" href="/owner/categories">Manage categories</Link>
          </div>
          {!busy && !items.length && <p className="muted">No menu items yet.</p>}
          <div className="grid">
            {items.map(item => (
              <article className="panel stack" key={item.id}>
                {item.imageUrl && (
                  <img className="upload-preview-thumb" src={item.imageUrl} alt={item.name} />
                )}
                <h2>{item.name}</h2>
                <p>RM {(item.priceSen / 100).toFixed(2)} · {item.isAvailable ? 'Available' : 'Sold out'}</p>
                <div className="actions-row">
                  <Link
                    className="button button-secondary"
                    href={`/owner/menu/${item.id}/edit`}
                    aria-label={`Edit ${item.name}`}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                    Edit
                  </Link>
                  <AvailabilityToggle
                    isAvailable={item.isAvailable}
                    disabled={busy}
                    toggle={() => void toggleAvailability(item)}
                  />
                  <button
                    type="button"
                    className="button button-danger"
                    disabled={busy}
                    onClick={() => void removeItem(item)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
