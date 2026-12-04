'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getSession } from '@/shared/auth/getSession';
import type { Cart, Category, MenuItem, OrderMode, Restaurant, ServiceResult, UpdateCartLineInput } from '@/shared/types';
import { listPublicRestaurants } from '@/member-1/module-1-onboarding/functions/listPublicRestaurants';
import { listCategories } from '@/member-3/module-2-catalog/functions/listCategories';
import { listMenuItems } from '@/member-3/module-2-catalog/functions/listMenuItems';
import CartLineEditor from './CartLineEditor';
import { createCart } from '../functions/createCart';
import { getCart } from '../functions/getCart';
import { addCartItem } from '../functions/addCartItem';
import { updateCartItem } from '../functions/updateCartItem';
import { updateCartMethod } from '../functions/updateCartMethod';
import { removeCartItem } from '../functions/removeCartItem';
import { clearCart } from '../functions/clearCart';

const rm = (sen: number) => `RM ${(sen / 100).toFixed(2)}`;

function cartData(response: ServiceResult<Cart>): Cart {
  if (!response.ok) throw new Error(response.error.message);
  return response.data;
}

function CustomerMenu({ categories, items, addItem, disabled }: {
  categories: Category[];
  items: MenuItem[];
  addItem: (itemId: string) => void;
  disabled: boolean;
}) {
  const groups = categories.map(category => ({
    id: category.id, name: category.name, items: items.filter(item => item.categoryId === category.id),
  }));
  const uncategorized = items.filter(item => !categories.some(category => category.id === item.categoryId));

  return <section className="stack" aria-label="Menu items">
    {items.length === 0 && <p className="muted">No menu items yet.</p>}
    {[...groups, { id: '', name: 'Menu items', items: uncategorized }].filter(group => group.items.length > 0).map(group =>
      <section className="stack" key={group.id}>
        <h2>{group.name}</h2>
        <div className="grid">{group.items.map(item => <article className="panel stack" key={item.id}>
          {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" className="customer-menu-image" />}
          <h3>{item.name}</h3>
          {item.description && <p>{item.description}</p>}
          <p>RM {(item.priceSen / 100).toFixed(2)}</p>
          <button type="button" className="button" disabled={disabled || !item.isAvailable}
            onClick={() => addItem(item.id)}>{item.isAvailable ? 'Add to cart' : 'Sold out'}</button>
        </article>)}</div>
      </section>
    )}
  </section>;
}

export default function CartView({ initialRestaurantId = '', initialTableToken = '' }: {
  initialRestaurantId?: string;
  initialTableToken?: string;
}) {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState(initialRestaurantId);
  const [mode, setMode] = useState<OrderMode>(initialTableToken ? 'dine_in' : 'pickup');
  const [tableToken, setTableToken] = useState(initialTableToken);
  const [menu, setMenu] = useState<{ restaurantId: string; categories: Category[]; items: MenuItem[] } | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [drafts, setDrafts] = useState<Record<string, UpdateCartLineInput>>({});
  const [isCustomer, setIsCustomer] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [menuError, setMenuError] = useState('');

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(window.location.search);
    const id = query.get('cart');
    const token = initialTableToken || query.get('table') || '';
    setRestaurantId(initialRestaurantId || query.get('restaurant') || '');
    if (token) { setMode('dine_in'); setTableToken(token); }

    void listPublicRestaurants().then(response => {
      if (active && response.ok) setRestaurants(response.data);
      else if (active && !response.ok) setMessage(response.error.message);
    }).catch(() => { if (active) setMessage('The restaurant list could not be loaded.'); });

    void getSession().then(session => {
      if (active) setIsCustomer(session.ok && session.data.role === 'customer');
    }).catch(() => { if (active) setIsCustomer(false); });

    async function loadCart() {
      try {
        if (!id) return;
        const response = await getCart(id);
        if (!active) return;
        if (!response.ok) throw new Error(response.error.message);
        if (!response.data) throw new Error('Cart was not found.');
        const saved = response.data;
        if (initialRestaurantId && saved.restaurantId !== initialRestaurantId) return;
        setCart(saved);
        setRestaurantId(saved.restaurantId);
        if (!initialTableToken || saved.tableToken === initialTableToken) {
          setMode(saved.mode);
          setTableToken(saved.tableToken || '');
        }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'The cart could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCart();
    return () => { active = false; };
  }, [initialRestaurantId, initialTableToken]);

  useEffect(() => {
    if (!restaurantId) return;
    let active = true;
    setMenuError('');
    void Promise.all([listCategories(restaurantId), listMenuItems(restaurantId)]).then(([categories, items]) => {
      if (!active) return;
      if (!categories.ok) setMenuError(categories.error.message);
      else if (!items.ok) setMenuError(items.error.message);
      else setMenu({ restaurantId, categories: categories.data, items: items.data });
    }).catch(() => { if (active) setMenuError('The menu could not be loaded.'); });
    return () => { active = false; };
  }, [restaurantId]);

  useEffect(() => {
    if (busy || !cart || !Object.keys(drafts).length) return;
    const timer = setTimeout(async () => {
      setBusy(true);
      setMessage('');
      try {
        for (const [id, draft] of Object.entries(drafts)) {
          setCart(cartData(await updateCartItem(cart.id, id, draft)));
          setDrafts(current => {
            if (current[id] !== draft) return current;
            const next = { ...current };
            delete next[id];
            return next;
          });
        }
      } catch (error) {
        setDrafts(current => Object.fromEntries(Object.entries(current).filter(([id, draft]) => drafts[id] !== draft)));
        setMessage(error instanceof Error ? error.message : 'Cart changes could not be saved.');
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [busy, cart, drafts]);

  function rememberCart(next: Cart) {
    setCart(next);
    const url = new URL(window.location.href);
    url.searchParams.set('restaurant', next.restaurantId);
    url.searchParams.set('cart', next.id);
    if (next.tableToken) url.searchParams.set('table', next.tableToken);
    else url.searchParams.delete('table');
    window.history.replaceState(null, '', url);
  }

  async function perform(work: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await work();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The request could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  async function ensureCart() {
    const token = mode === 'dine_in' ? tableToken.trim() : null;
    if (!restaurantId) throw new Error('Choose a restaurant.');
    if (mode === 'dine_in' && !token) throw new Error('Enter or scan your table QR token.');
    if (cart && cart.mode === mode && cart.tableToken === token) return cart;
    const next = cart
      ? cartData(await updateCartMethod(cart.id, mode, token))
      : cartData(await createCart({ restaurantId, mode, tableToken: token }));
    rememberCart(next);
    return next;
  }

  const currentMenu = menu?.restaurantId === restaurantId ? menu : null;
  const needsSignIn = mode !== 'dine_in' && !isCustomer;
  const pending = busy || Object.keys(drafts).length > 0;
  const controlsDisabled = loading || pending;
  const subtotal = cart?.lines.reduce((sum, line) => {
    const price = currentMenu?.items.find(item => item.id === line.itemId)?.priceSen ?? 0;
    return sum + price * (drafts[line.id]?.quantity ?? line.quantity);
  }, 0) ?? 0;

  return <div className="stack">
    <h1>TarcEAT menu</h1>
    <section className="panel stack">
      <h2>Order details</h2>
      <label>Restaurant <select className="field" value={restaurantId} disabled={controlsDisabled || !!cart || !!tableToken}
        onChange={event => { setRestaurantId(event.target.value); setMenu(null); }}>
        <option value="">Select a restaurant</option>
        {restaurantId && !restaurants.some(restaurant => restaurant.id === restaurantId) &&
          <option value={restaurantId}>{restaurantId}</option>}
        {restaurants.map(restaurant => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
      </select></label>
      <label>Order method <select className="field" value={mode} disabled={controlsDisabled}
        onChange={event => {
          const nextMode = event.target.value as OrderMode;
          setMode(nextMode);
          if (cart && nextMode !== 'dine_in' && nextMode !== cart.mode) {
            void perform(async () => { rememberCart(cartData(await updateCartMethod(cart.id, nextMode, null))); });
          }
        }}>
        <option value="pickup">Self-pickup</option>
        <option value="delivery">Delivery</option>
        {tableToken && <option value="dine_in">Dine-in</option>}
      </select></label>
      {message && <p role="alert" className="notice notice-warning">{message}</p>}
    </section>
    {restaurantId && (currentMenu ? <CustomerMenu categories={currentMenu.categories} items={currentMenu.items}
      disabled={controlsDisabled} addItem={itemId => void perform(async () => {
        const saved = await ensureCart();
        rememberCart(cartData(await addCartItem(saved.id, { itemId, quantity: 1, note: '' })));
      })} /> : <p role="status" className="notice">{menuError || 'Loading the menu…'}</p>)}
    {!!cart && <section className="panel stack">
      <h2>Your items</h2>
      {cart.lines.length === 0 && <p className="muted">Your cart is empty. Add something from the menu.</p>}
      {cart.lines.map(line => {
        const item = currentMenu?.items.find(entry => entry.id === line.itemId);
        const draft = drafts[line.id] ?? line;
        const name = item?.name ?? 'Menu item';
        return <div className="panel stack" key={line.id}>
          <strong>{name}{item && ` — ${rm(item.priceSen * draft.quantity)}`}</strong>
          <CartLineEditor itemName={name} line={draft} disabled={pending}
            update={updated => setDrafts(current => ({ ...current, [line.id]: updated }))}
            remove={() => void perform(async () => { rememberCart(cartData(await removeCartItem(cart.id, line.id))); })} />
        </div>;
      })}
      {currentMenu && <p><strong>Estimated subtotal: {rm(subtotal)}</strong></p>}
      <div className="member-nav">
        <button type="button" className="button button-secondary" disabled={pending || !cart.lines.length}
          onClick={() => void perform(async () => { rememberCart(cartData(await clearCart(cart.id))); })}>Clear cart</button>
        <button type="button" className="button" disabled={pending || !cart.lines.length || (mode !== 'dine_in' && isCustomer === null)}
          onClick={() => void perform(async () => {
            const saved = await ensureCart();
            router.push((needsSignIn ? '/login?checkoutCart=' : '/checkout?cart=') + encodeURIComponent(saved.id));
          })}>{needsSignIn ? 'Sign in to continue' : 'Continue to checkout'}</button>
        {pending && <span role="status">Saving…</span>}
      </div>
    </section>}
  </div>;
}
