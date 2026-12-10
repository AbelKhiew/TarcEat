'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TableInvoice as Invoice, Receipt } from '@/shared/types';
import { getTableInvoice } from '../functions/getTableInvoice';
import { finishTableVisit } from '../functions/finishTableVisit';

const money = (sen: number) => `RM ${(sen / 100).toFixed(2)}`;

export default function TableInvoice({
  initialInvoice = null,
  initialMessage = '',
  tableNumber,
  allowPayment = false,
  allowTokenLookup = true,
}: {
  initialInvoice?: Invoice | null;
  initialMessage?: string;
  tableNumber?: number;
  allowPayment?: boolean;
  allowTokenLookup?: boolean;
}) {
  const [token, setToken] = useState('');
  const [invoice, setInvoice] = useState<Invoice | null>(initialInvoice);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [message, setMessage] = useState(initialMessage);
  const [busy, setBusy] = useState(false);
  const readyToPay = !!invoice?.orders.length && invoice.orders.every(order =>
    order.status === 'ready' && order.cancellationStatus !== 'requested');

  async function search() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await getTableInvoice(token.trim(), initialInvoice?.visit.id);
      if (response.ok) {
        setInvoice(response.data);
        setMessage('');
      } else {
        setInvoice(null);
        setMessage(response.error.message);
      }
    } catch {
      setMessage('Could not refresh the bill. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!invoice || !allowPayment || !readyToPay || busy) return;
    setBusy(true);
    try {
      const response = await finishTableVisit(invoice.visit.id);
      if (response.ok) {
        setReceipt(response.data);
        setInvoice(null);
        setMessage('Payment recorded and table closed.');
      } else {
        setMessage(response.error.message);
      }
    } catch {
      setMessage('Could not record payment. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="stack">
    <h1>{tableNumber !== undefined ? `Table ${tableNumber} invoice` : 'Combined table invoice'}</h1>
    <div className="panel stack">
      {!invoice && !receipt && allowTokenLookup && <>
        <label>Table QR token <input className="field" value={token} maxLength={200}
          onChange={event => setToken(event.target.value)} /></label>
        <button type="button" className="button button-secondary" disabled={busy || !token.trim()}
          onClick={() => void search()}>View table bill</button>
      </>}

      {invoice && <>
        <button type="button" className="button button-secondary" disabled={busy}
          onClick={() => void search()}>Refresh bill</button>
        {invoice.orders.map(order => <div key={order.id}>
          <h2>Order {order.id.slice(0, 8)}</h2>
          <p>{order.status} · {money(order.totalSen)}</p>
          <ul>{invoice.items.filter(item => item.orderId === order.id).map(item =>
            <li key={item.id}>{item.quantity} × {item.itemName} · {money(item.lineTotalSen)}</li>
          )}</ul>
        </div>)}
        <p>Subtotal: {money(invoice.subtotalSen)}</p>
        <p>Discount: {money(invoice.discountSen)}</p>
        <p>Tax: {money(invoice.taxSen)}</p>
        <h2>Grand total: {money(invoice.totalSen)}</h2>
        {allowPayment && <>
          <p className="muted">{readyToPay
            ? 'Confirm payment at the counter before closing the table.'
            : 'All remaining orders must be Ready and cancellation requests resolved before payment.'}</p>
          <button type="button" className="button" disabled={busy || !readyToPay}
            onClick={() => void finish()}>Finish / Paid</button>
        </>}
      </>}

      {receipt && <p className="notice">Receipt {receipt.receiptNumber} created. Total: {money(receipt.totalSen)}</p>}
      {message && <p role="status" className="notice">{message}</p>}
    </div>
    <div className="actions-row">{allowPayment ? <Link className="button button-secondary" href="/owner#tables">Back to tables</Link> : <Link className="button button-secondary" href="/restaurants">Browse restaurants</Link>}</div>
  </section>;
}
