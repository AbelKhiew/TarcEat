import { connection } from 'next/server';
import Link from 'next/link';
import { getMyOrderHistoryDetails } from '../functions/getMyOrderHistoryDetails';
import CustomerOrderHistoryClient from './CustomerOrderHistoryClient';
import styles from './CustomerOrderHistory.module.css';

export default async function CustomerOrderHistory() {
  await connection();
  const response = await getMyOrderHistoryDetails();
  return <section className={styles.page}>
    <Link className="button button-secondary" href="/account">← My account</Link>
    {!response.ok ? <><h1>My orders</h1><p role="alert" className="notice notice-error">{response.error.message}</p></> : <CustomerOrderHistoryClient orders={response.data} />}
  </section>;
}
