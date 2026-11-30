import Link from 'next/link';
import Screen from '@/member-3/module-2-catalog/screens/CustomerMenu';
import QrEntryPrompt from '@/member-1/module-3-tables/screens/QrEntryPrompt';
import MemberNavigation from '@/member-1/screens/MemberNavigation';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ table?: string; restaurant?: string }> }) {
  const { table, restaurant } = await searchParams;
  return <><MemberNavigation /><main className="page">
    {typeof table === 'string' ? <QrEntryPrompt token={table} />
      : <div className="stack"><Screen />{typeof restaurant === 'string' && <Link className="button" href={'/cart?restaurant=' + encodeURIComponent(restaurant)}>Start an order</Link>}</div>}
  </main></>;
}
