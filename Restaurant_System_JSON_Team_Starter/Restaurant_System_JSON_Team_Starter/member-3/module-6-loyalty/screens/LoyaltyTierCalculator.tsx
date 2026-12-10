'use client';

import { useState } from 'react';

const currency = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' });

export default function LoyaltyTierCalculator({ tier }: { tier: {
  name: string;
  completedSpendSen: number;
  discountPercent: number;
  nextTierSen: number | null;
} }) {
  const [amount, setAmount] = useState('');
  const valid = /^\d{1,7}(?:\.\d{1,2})?$/.test(amount);
  const subtotalSen = valid ? Math.round(Number(amount) * 100) : 0;
  const discountSen = Math.round(subtotalSen * tier.discountPercent / 100);

  return <section className="panel stack">
    <h2>Loyalty tier and redemption preview</h2>
    <p><strong>{tier.name}</strong> · {currency.format(tier.completedSpendSen / 100)} completed spending</p>
    {tier.nextTierSen !== null && <p>{currency.format((tier.nextTierSen - tier.completedSpendSen) / 100)} to the next tier.</p>}
    <p>Tier preview rate {tier.discountPercent}%</p>
    <label>Order subtotal (RM)
      <input className="field" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} />
    </label>
    {amount !== '' && !valid && <p role="alert">Enter an amount from RM0 to RM9,999,999.99 with up to two decimal places.</p>}
    {valid && <p role="status">Estimated discount {currency.format(discountSen / 100)} · Estimated subtotal after discount {currency.format((subtotalSen - discountSen) / 100)}</p>}
    <p className="muted">For illustration only. Your checkout total and available vouchers are calculated separately.</p>
  </section>;
}
