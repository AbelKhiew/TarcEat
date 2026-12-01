import TableInvoice from '@/member-2/module-4-orders/screens/TableInvoice';
import { getTableInvoice } from '@/member-2/module-4-orders/functions/getTableInvoice';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ visit?: string }> }) {
  const { visit } = await searchParams;
  const invoice = typeof visit === 'string' && visit ? await getTableInvoice('', visit) : null;
  return <main className="page">
    <TableInvoice key={typeof visit === 'string' ? visit : 'manual'}
      initialInvoice={invoice?.ok ? invoice.data : null}
      initialMessage={invoice && !invoice.ok ? invoice.error.message : ''}
    />
  </main>;
}