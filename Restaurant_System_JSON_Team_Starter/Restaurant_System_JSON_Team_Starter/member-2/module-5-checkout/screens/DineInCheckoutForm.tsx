'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Cart, CheckoutInput, CheckoutPreview, CustomerVoucher } from '@/shared/types';
import { phonePattern } from '@/shared/utils/validatePhone';
import { getSession } from '@/shared/auth/getSession';
import { getMyProfile } from '@/member-3/module-6-loyalty/functions/getMyProfile';
import { listMyVouchers } from '@/member-3/module-6-loyalty/functions/listMyVouchers';
import { getCart } from '../functions/getCart';
import { previewCheckout } from '../functions/previewCheckout';
import { submitOrder } from '@/member-2/module-4-orders/functions/submitOrder';

const rm = (sen: number) => `RM ${(sen / 100).toFixed(2)}`;

export default function CheckoutForm() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pickup, setPickup] = useState('ASAP');
  const [payment, setPayment] = useState<CheckoutInput['paymentMethod']>('online_banking');
  const [voucher, setVoucher] = useState('');
  const [claimId, setClaimId] = useState('');
  const [claims, setClaims] = useState<CustomerVoucher[]>([]);
  const [isCustomer, setIsCustomer] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const voucherCode = voucher.trim() || null;
  const customerVoucherId = claimId || null;
  const [quote, setQuote] = useState<{
    cartId: string;
    voucherCode: string | null;
    customerVoucherId: string | null;
    totals?: CheckoutPreview;
    error?: string;
  } | null>(null);
  const [requestId, setRequestId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('cart');
    if (!id) { setMessage('Open your cart first.'); return; }
    let active = true;
    setRequestId(Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''));

    async function loadProfile() {
      try {
        const session = await getSession();
        if (!active) return;
        if (!session.ok) throw new Error(session.error.message);
        if (session.data.role !== 'customer') return;
        setIsCustomer(true);
        const [profile, vouchers] = await Promise.all([getMyProfile(), listMyVouchers()]);
        if (!active) return;
        if (profile.ok) {
          setName(profile.data.fullName);
          setPhone(profile.data.phone);
        } else setMessage(profile.error.message);
        if (vouchers.ok) setClaims(vouchers.data.filter(claim => claim.status === 'usable'));
      } catch {
        if (active) setMessage('Your contact details could not be loaded. You can enter them below.');
      } finally {
        if (active) setProfileLoading(false);
      }
    }
    void loadProfile();
    void getCart(id).then(response => {
      if (!active) return;
      if (response.ok && response.data) setCart(response.data);
      else setMessage(response.ok ? 'Cart not found.' : response.error.message);
    }).catch(() => { if (active) setMessage('The cart could not be loaded.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!cart) return;
    let active = true;
    const timer = setTimeout(async () => {
      const key = { cartId: cart.id, voucherCode, customerVoucherId };
      try {
        const response = await previewCheckout({
          ...key, checkoutRequestId: '', contactName: '', contactPhone: null,
          deliveryAddress: null, pickupTime: null, paymentMethod: 'counter',
        });
        if (active) setQuote(response.ok ? { ...key, totals: response.data } : { ...key, error: response.error.message });
      } catch {
        if (active) setQuote({ ...key, error: 'The price summary could not be loaded. Refresh to try again.' });
      }
    }, voucherCode ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [cart, voucherCode, customerVoucherId]);

  const currentQuote = quote && quote.cartId === cart?.id && quote.voucherCode === voucherCode &&
    quote.customerVoucherId === customerVoucherId ? quote : null;
  const totals = currentQuote?.totals;

  async function placeOrder() {
    if (!cart || !totals || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await submitOrder({
        cartId: cart.id, checkoutRequestId: requestId, contactName: name, contactPhone: phone || null,
        deliveryAddress: cart.mode === 'delivery' ? address : null, pickupTime: cart.mode === 'pickup' ? pickup : null,
        paymentMethod: cart.mode === 'dine_in' ? 'counter' : payment, voucherCode, customerVoucherId,
      });
      if (response.ok) {
        const query = new URLSearchParams({ order: response.data.order.id, placed: '1' });
        if (response.data.guestTrackingToken) query.set('token', response.data.guestTrackingToken);
        router.replace('/order-status?' + query.toString());
        return;
      }
      setMessage(response.error.message);
    } catch {
      setMessage('Checkout could not be completed.');
    }
    setBusy(false);
  }

  return <section className="stack"><h1>Checkout</h1>
    {!cart ? <p className="notice notice-warning">{message || 'Loading cart…'}</p> : <form className="panel stack" onSubmit={event => { event.preventDefault(); void placeOrder(); }}>
      <h2>{cart.mode.replace('_', '-')} details</h2>
      <p>{cart.lines.length} selected items · {cart.mode === 'dine_in' ? 'Pay at counter' : 'Simulated payment (demo only)'}</p>
      <label>Contact name <input className="field" value={name} autoComplete="name" required maxLength={120} disabled={profileLoading}
        onChange={event => setName(event.target.value)} /></label>
      {(cart.mode !== 'dine_in' || isCustomer) && <label>Phone number <input className="field" type="tel" value={phone} autoComplete="tel" required={cart.mode !== 'dine_in'} maxLength={20} pattern={phonePattern}
        disabled={profileLoading} onChange={event => setPhone(event.target.value)} placeholder="0123456789" /></label>}
      {cart.mode === 'delivery' && <label>Delivery address <textarea className="field" rows={3} value={address}
        autoComplete="street-address" required minLength={5} maxLength={300} onChange={event => setAddress(event.target.value)} /></label>}
      {cart.mode === 'pickup' && <label>Requested pickup <select className="field" value={pickup}
        onChange={event => setPickup(event.target.value)}>
        <option value="ASAP">ASAP</option>
        <option value="After 30 min">After 30 min</option>
      </select></label>}
      {cart.mode !== 'dine_in' && <label>Payment method (simulated) <select className="field" value={payment}
        onChange={event => setPayment(event.target.value as CheckoutInput['paymentMethod'])}>
        <option value="online_banking">Online banking (demo)</option>
        <option value="e_wallet">E-wallet (demo)</option>
        <option value="card">Card (demo)</option>
      </select></label>}
      {isCustomer && <label>Restaurant voucher code <input className="field" value={voucher} maxLength={30} title="Use 2 to 30 letters, numbers, hyphens or underscores"
        onChange={event => { setVoucher(event.target.value); setClaimId(''); }} placeholder="Optional" /></label>}
      {claims.length > 0 && <label>Claimed platform voucher <select className="field" value={claimId}
        onChange={event => { setClaimId(event.target.value); setVoucher(''); }}>
        <option value="">No platform voucher</option>
        {claims.map(claim => <option key={claim.id} value={claim.id}>{claim.voucherId} ({claim.useLimit - claim.usesCount} uses left)</option>)}
      </select></label>}
      <div className="panel" aria-live="polite"><h2>Price summary</h2>
        {totals ? <>
          <p>Subtotal: {rm(totals.subtotalSen)}</p>
          <p>Discount: -{rm(totals.discountSen)}</p>
          <p>Tax: {rm(totals.taxSen)}</p>
          <p>Delivery: {rm(totals.deliveryFeeSen)}</p>
          <p><strong>Total: {rm(totals.totalSen)}</strong></p>
        </> : <p>{currentQuote?.error || 'Calculating total…'}</p>}
      </div>
      <button type="submit" className="button" disabled={busy || profileLoading || !requestId || !totals}>{busy ? 'Placing order…' : 'Place order'}</button>
      <Link className="button button-secondary" href={'/menu?restaurant=' + encodeURIComponent(cart.restaurantId) + '&cart=' + encodeURIComponent(cart.id)}>Back to cart</Link>
    </form>}
    {message && cart && <p role="alert" className="notice notice-warning">{message}</p>}
  </section>;
}
