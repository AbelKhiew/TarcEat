import CartView from '@/member-2/module-5-checkout/screens/CartView';
import { validateTableToken } from '@/member-1/module-3-tables/functions/validateTableToken';
import MemberNavigation from '@/member-1/screens/MemberNavigation';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ table?: string; restaurant?: string }> }) {
  const { table, restaurant } = await searchParams;
  let content = <CartView key={typeof restaurant === 'string' ? restaurant : ''} initialRestaurantId={typeof restaurant === 'string' ? restaurant : ''} />;

  if (typeof table === 'string') {
    const response = await validateTableToken(table);
    if (!response.ok) {
      content = <p role="alert" className="notice notice-error">{response.error.message}</p>;
    } else {
      const { restaurant: verified, table: verifiedTable } = response.data;
      content = verified.status === 'active' && verified.isOpen
        ? <CartView key={verifiedTable.qrToken} initialRestaurantId={verified.id} initialTableToken={verifiedTable.qrToken} />
        : <p className="notice">New orders are unavailable at {verified.name}.</p>;
    }
  }

  return <><MemberNavigation /><main className="page">{content}</main></>;
}
