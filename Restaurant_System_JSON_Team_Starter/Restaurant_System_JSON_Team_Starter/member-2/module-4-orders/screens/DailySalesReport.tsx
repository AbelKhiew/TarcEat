"use client";
import { useEffect, useState, type FormEvent } from 'react';
import { getSession } from '@/shared/auth/getSession';
import { getDailySalesReport } from '../functions/getDailySalesReport';

type Report = Extract<Awaited<ReturnType<typeof getDailySalesReport>>, { ok: true }>['data'];
const money = (sen: number) => new Intl.NumberFormat('en-MY', {
  style: 'currency', currency: 'MYR',
}).format(sen / 100);

export default function DailySalesReport() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [date, setDate] = useState(() => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
  });
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void getSession().then(res => {
      if (active && res.ok) setRestaurantId(res.data.selectedRestaurantId);
    }).catch(() => { if (active) setError('Could not load the selected restaurant.'); });
    return () => { active = false; };
  }, []);
  const load = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!restaurantId) return;
    setBusy(true);
    setError('');
    setReport(null);
    try {
      const res = await getDailySalesReport(restaurantId, date);
      if (res.ok) setReport(res.data);
      else setError(res.error.message);
    } catch {
      setError('Could not load the daily report. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return <div className="stack">
    <p className="muted">Select a date in Malaysia time (UTC+08:00). Only the selected restaurant is included.</p>
    {!restaurantId && !error && <p className="notice">Select a restaurant first to view its report.</p>}
    <form className="actions-row daily-report-controls" onSubmit={load}>
      <label>Business date<input className="field" type="date" required value={date} disabled={busy}
        onChange={event => { setDate(event.target.value); setReport(null); }} /></label>
      <button type="submit" className="button" disabled={!restaurantId || busy}>View daily report</button>
    </form>
    {busy && <p role="status">Loading daily report…</p>}
    {error && <p role="alert">{error}</p>}
    {report && <div className="stack">
      <h3>{report.restaurantName} · {report.businessDate}</h3>
      <p>Orders placed: <strong>{report.ordersPlaced}</strong> · Now completed: <strong>{report.currentlyCompleted}</strong>
        {' · '}Now cancelled: <strong>{report.currentlyCancelled}</strong></p>
      <div className="grid">
        {([['Counter payments recorded', report.counter], ['Simulated payments (not actual cash)', report.simulated]] as const).map(([title, totals]) =>
          <div className="panel stack" key={title}>
            <h4>{title}</h4>
            <p>Payments recorded: {totals.paymentCount}</p>
            <p>Received: {money(totals.receivedSen)}</p>
            <p>Refunds recorded: {money(totals.refundedSen)}</p>
            <p><strong>Net recorded: {money(totals.receivedSen - totals.refundedSen)}</strong></p>
          </div>)}
      </div>
      <p className="muted">Order counts use creation dates and current statuses. Payments and refunds use their own recorded dates; one combined table payment is counted once. Archived records remain included.</p>
    </div>}
  </div>;
}
