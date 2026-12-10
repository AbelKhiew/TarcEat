'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { getSession } from '@/shared/auth/getSession';
import type { Category, MenuItem, MenuItemInput } from '@/shared/types';
import { createMenuItem } from '../functions/createMenuItem';
import { listCategories } from '../functions/listCategories';
import { listMenuItems } from '../functions/listMenuItems';
import { updateMenuItem } from '../functions/updateMenuItem';
import MenuItemForm from './MenuItemForm';

export default function MenuItemEditor({ itemId }: { itemId?: string }) {
  const router = useRouter();
  const [restaurantId, setRestaurantId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [item, setItem] = useState<MenuItem | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    const session = await getSession();
    const id = session.ok && session.data.role === 'owner' ? session.data.selectedRestaurantId : null;
    if (!id) {
      setError('Sign in as an owner and select a restaurant.');
      setBusy(false);
      return;
    }
    setRestaurantId(id);
    const [groups, menu] = await Promise.all([
      listCategories(id),
      itemId ? listMenuItems(id) : Promise.resolve(null),
    ]);
    if (groups.ok) setCategories(groups.data);
    else setError(groups.error.message);

    if (itemId && menu) {
      if (menu.ok) {
        const found = menu.data.find(entry => entry.id === itemId) ?? null;
        if (found) setItem(found);
        else setError('Menu item was not found.');
      } else {
        setError(menu.error.message);
      }
    }
    setBusy(false);
  }, [itemId]);

  useEffect(() => { void load(); }, [load]);

  async function save(input: MenuItemInput) {
    setBusy(true);
    setError('');
    const response = itemId
      ? await updateMenuItem(itemId, input)
      : await createMenuItem(restaurantId, input);
    if (response.ok) {
      router.push(itemId ? '/owner?menuStatus=updated#menu' : '/owner?menuStatus=added#menu');
      return true;
    }
    setError(
      itemId
        ? `Menu item update unsuccessful: ${response.error.message}`
        : `Menu item creation unsuccessful: ${response.error.message}`,
    );
    setBusy(false);
    return false;
  }

  return (
    <section className="panel stack">
      <div className="actions-row">
        <Link className="button button-secondary" href="/owner#menu">Back to Menu</Link>
      </div>
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      {busy && <p role="status" className="muted">Loading…</p>}
      {!busy && restaurantId && categories.length === 0 && (
        <div className="stack">
          <p className="notice notice-warning">Create at least one category before adding menu items.</p>
          <div className="actions-row">
            <Link className="button" href="/owner/categories">Manage categories</Link>
          </div>
        </div>
      )}
      {!busy && restaurantId && categories.length > 0 && (!itemId || item) && (
        <MenuItemForm
          key={item?.id ?? 'new'}
          item={item}
          categories={categories}
          busy={busy}
          save={save}
          cancel={() => router.push('/owner#menu')}
        />
      )}
    </section>
  );
}
