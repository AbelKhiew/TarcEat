import Link from 'next/link';
import { validateTableToken } from '../functions/validateTableToken';
export default async function QrEntryPrompt({ token }: { token: string }) {
  const response = await validateTableToken(token);
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  const { table, restaurant } = response.data;
  if (restaurant.status !== 'active' || !restaurant.isOpen) {
    return <p className="notice">New orders are unavailable at {restaurant.name}.</p>;
  }
  // Carry the verified restaurant and table into the existing cart flow.
  const query = new URLSearchParams({ restaurant: restaurant.id, table: token });
  return <section className="panel stack"><h1>{restaurant.name} · Table {table.tableNumber}</h1>
    <p>Your table is verified. A session opens when the first order is placed.</p>
    <Link className="button" href={`/cart?${query}`}>Start table order</Link>
  </section>;
}
