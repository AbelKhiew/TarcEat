import { redirect } from 'next/navigation';
import { getSession } from '@/shared/auth/getSession';
import { getCart } from '@/member-2/module-5-checkout/functions/getCart';
import MemberNavigation from '@/member-1/screens/MemberNavigation';
import Screen from "@/member-2/module-5-checkout/screens/DineInCheckoutForm";

export default async function Page({ searchParams }: { searchParams: Promise<{ cart?: string }> }) {
  const { cart } = await searchParams;
  if (typeof cart === 'string' && /^[a-zA-Z0-9_-]{1,200}$/.test(cart)) {
    const [saved, session] = await Promise.all([getCart(cart), getSession()]);
    const signedIn = session.ok && session.data.role === 'customer';
    const requiresCustomer = saved.ok ? saved.data && saved.data.mode !== 'dine_in' : saved.error.code === 'RULE';
    if (!signedIn && requiresCustomer) {
      redirect('/login?checkoutCart=' + encodeURIComponent(cart));
    }
  }
  return <><MemberNavigation /><main className="page"><Screen /></main></>;
}
