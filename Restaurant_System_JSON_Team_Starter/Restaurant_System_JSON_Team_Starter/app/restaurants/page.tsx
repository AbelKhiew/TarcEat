import Link from 'next/link';
import MemberNavigation from '@/member-1/screens/MemberNavigation';
import { listPublicRestaurants } from '@/member-1/module-1-onboarding/functions/listPublicRestaurants';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const term = typeof q === 'string' ? q.trim().slice(0, 120).toLowerCase() : '';
  const response = await listPublicRestaurants();
  const rows = response.ok ? response.data.filter(row => (row.name + ' ' + row.address).toLowerCase().includes(term)) : [];
  return <><MemberNavigation /><main className="page stack"><h1>Find a restaurant</h1>
    <form className="stack"><label>Search by name or address<input className="field" name="q" maxLength={120} defaultValue={term} /></label><button className="button">Search</button></form>
    {!response.ok && <p role="alert">{response.error.message}</p>}
    {response.ok && rows.length === 0 && <p>No matching restaurants.</p>}
    <div className="stack">
      {rows.map(restaurant => (
        <article className="panel restaurant-row" key={restaurant.id}>
          <div className="restaurant-details">
            <h2>{restaurant.name}</h2>
            <p>{restaurant.address}</p>
            <p>{restaurant.isOpen ? 'Open' : 'Closed'}</p>
          </div>
          {restaurant.isOpen ? (
            <Link className="button" href={'/menu?restaurant=' + encodeURIComponent(restaurant.id)}>View menu</Link>
          ) : (
            <button className="button" type="button" disabled>View menu</button>
          )}
        </article>
      ))}
    </div>
  </main></>;
}
