'use client';

import { useState, type FormEvent } from 'react';
import styles from './VoucherForm.module.css';
import type { Voucher, VoucherInput } from '@/shared/types';

function malaysiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export default function VoucherForm({ restaurantId, voucher, busy, save, cancel }: {
  restaurantId: string | null;
  voucher: Voucher | null;
  busy: boolean;
  save: (input: VoucherInput) => Promise<boolean>;
  cancel: () => void;
}) {
  const restaurant = restaurantId !== null;
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const form = event.currentTarget;
    const data = new FormData(form);
    const discountSen = Math.round(Number(data.get('discount')) * 100);
    const minimumSpendSen = Math.round(Number(data.get('minimum')) * 100);
    const expiry = String(data.get('expiry'));
    const endOfDay = Date.parse(expiry + 'T23:59:59+08:00');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || expiry < malaysiaToday() || !Number.isFinite(endOfDay) ||
        new Date(endOfDay + 8 * 3600000).toISOString().slice(0, 10) !== expiry) {
      setError('Enter a valid expiry date that is today or later.');
      return;
    }
    const expiresAt = voucher && expiry === expiryDate ? voucher.expiresAt : new Date(endOfDay).toISOString();
    const saved = await save({
      restaurantId, code: String(data.get('code')), discountSen, minimumSpendSen, expiresAt,
      pointsCost: restaurant ? (voucher?.pointsCost ?? 0) : Number(data.get('points')),
      usesPerClaim: restaurant ? (voucher?.usesPerClaim ?? 1) : Number(data.get('usesPerClaim')),
      perCustomerUseLimit: restaurant ? (voucher ? voucher.perCustomerUseLimit : 1) : (data.get('perCustomer') ? Number(data.get('perCustomer')) : null),
      totalUseLimit: data.get('total') ? Number(data.get('total')) : null,
      claimEnabled: restaurant ? data.has('active') && (voucher?.isUsable === true ? voucher.claimEnabled : true) : data.has('claimEnabled'),
      isUsable: restaurant ? data.has('active') : data.has('isUsable'),
    });
    if (saved && !voucher) form.reset();
  }

  const expiryDate = voucher ? new Date(Date.parse(voucher.expiresAt) + 8 * 3600000).toISOString().slice(0, 10) : '';
  const formClassName = ['panel', 'stack', styles.form, voucher && 'voucher-form-editing']
    .filter(Boolean)
    .join(' ');
  return <form className={formClassName} onSubmit={submit}>
    <h2>{voucher ? 'Edit voucher' : 'Create voucher'}</h2>
    <div className={styles.grid}>
      <label>{restaurant ? "Voucher code" : "Code"} <input className="field" name="code" pattern="[A-Za-z0-9_\-]{2,30}" title="Use 2 to 30 letters, numbers, hyphens or underscores" required minLength={2} maxLength={30} defaultValue={voucher?.code} /></label>
      <label>Discount (RM) <input className="field" name="discount" type="number" min="0.01" step="0.01" required defaultValue={voucher ? voucher.discountSen / 100 : undefined} /></label>
      <label>Minimum spend (RM) <input className="field" name="minimum" type="number" min="0" step="0.01" required defaultValue={(voucher?.minimumSpendSen ?? 0) / 100} /></label>
      <label>Expiry date (Malaysia time) <input className="field" name="expiry" type="date" min={malaysiaToday()} max="9999-12-31" required defaultValue={expiryDate} /></label>
      {!restaurant && <><label>Points cost <input className="field" name="points" type="number" min="0" required defaultValue={voucher?.pointsCost ?? 0} /></label>
      <label>Uses per claim <input className="field" name="usesPerClaim" type="number" min="1" required defaultValue={voucher?.usesPerClaim ?? 1} /></label></>}
      <label className={restaurant ? styles.full : undefined}>Total use limit <input className="field" name="total" type="number" min="1" defaultValue={voucher?.totalUseLimit ?? ''} placeholder="Unlimited" /></label>
      {!restaurant && <label>Use limit per customer <input className="field" name="perCustomer" type="number" min="1" defaultValue={voucher?.perCustomerUseLimit ?? ''} placeholder="Unlimited" /></label>}
    </div>
    {restaurant ? <label className={styles.toggle}><input type="checkbox" name="active" defaultChecked={voucher?.isUsable ?? true} /><span className={styles.track} aria-hidden="true" /> Active</label> : <>
    <label><input type="checkbox" name="claimEnabled" defaultChecked={voucher?.claimEnabled ?? true} /> Accept new claims</label>
    <label><input type="checkbox" name="isUsable" defaultChecked={voucher?.isUsable ?? true} /> Allow voucher use</label></>}
    {error && <p className="notice notice-error" role="alert">{error}</p>}
    <div><button className="button" disabled={busy}>Save voucher</button>{' '}
      {voucher && <button type="button" className="button-secondary" disabled={busy} onClick={cancel}>Cancel</button>}
    </div>
  </form>;
}