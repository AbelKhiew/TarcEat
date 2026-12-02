'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TableInvoice as Invoice, Receipt } from '@/shared/types';
import { getTableInvoice } from '../functions/getTableInvoice';
import { finishTableVisit } from '../functions/finishTableVisit';

export default function TableInvoice({
  initialInvoice = null,
  initialMessage = '',
}: {
  initialInvoice?: Invoice | null;
  initialMessage?: string;
}) {
  const [token, setToken] = useState('');
  const [invoice, setInvoice] = useState<Invoice | null>(initialInvoice);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [message, setMessage] = useState(initialMessage);

  async function search() {
    const result = await getTableInvoice(token, initialInvoice?.visit.id);
    if (result.ok) {
      setInvoice(result.data);
      setMessage('');
    } else {
      setInvoice(null);
      setMessage(result.error.message);
    }
  }

  async function finish() {
    if (!invoice) return;
    const result = await finishTableVisit(invoice.visit.id);
    if (result.ok) {
      setReceipt(result.data);
      setInvoice(null);
      setMessage('Payment recorded and table closed.');
    } else {
      setMessage(result.error.message);
    }
  }

  return (
    <section className="stack">
      <p className="eyebrow">Module 4 · Dine-in</p>
      <h1>Combined table invoice</h1>

      <div className="panel stack">
        {!invoice && !receipt && (
          <>
            <label>
              Table QR token
              <input
                className="field"
                placeholder="demo-jade-table-001"
                value={token}
                onChange={(event) => setToken(event.target.value)}
              />
            </label>
            <button type="button" className="button button-secondary" onClick={() => void search()}>
              View table bill
            </button>
          </>
        )}

        {invoice && (
          <>
            <button type="button" className="button button-secondary" onClick={() => void search()}>
              Refresh bill
            </button>
            <p>Open visit: {invoice.visit.id}</p>
            {invoice.orders.map((order) => (
              <p key={order.id}>
                Order {order.id.slice(0, 8)} — {order.status} — RM {(order.totalSen / 100).toFixed(2)}
              </p>
            ))}
            <p>Subtotal: RM {(invoice.subtotalSen / 100).toFixed(2)}</p>
            <p>Discount: RM {(invoice.discountSen / 100).toFixed(2)}</p>
            <p>Tax: RM {(invoice.taxSen / 100).toFixed(2)}</p>
            <h2>Grand total: RM {(invoice.totalSen / 100).toFixed(2)}</h2>
            <p className="muted">
              Owner: check payment at the counter. All remaining orders must be Ready.
            </p>
            <button type="button" className="button" onClick={() => void finish()}>
              Finish / Paid
            </button>
          </>
        )}

        {receipt && (
          <p className="notice">
            Receipt {receipt.receiptNumber} created. Total: RM {(receipt.totalSen / 100).toFixed(2)}
          </p>
        )}
        {message && <p role="status" className="notice">{message}</p>}
      </div>

      <Link href="/owner/orders">Back to kitchen queue</Link>
    </section>
  );
}