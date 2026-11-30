import { redirect } from 'next/navigation';
import MemberNavigation from '@/member-1/screens/MemberNavigation';
import RestaurantStatusPanel from '@/member-1/module-1-onboarding/screens/RestaurantStatusPanel';
import ApplicationReviewQueue from '@/member-1/module-1-onboarding/screens/ApplicationReviewQueue';
import PlatformVoucherManager from '@/member-3/module-6-loyalty/screens/PlatformVoucherManager';
import { getSession } from '@/shared/auth/getSession';

export const dynamic = 'force-dynamic';

// Keep the established admin screens accessible through a single entry point.
export default async function Page() {
  const session = await getSession();
  if (!session.ok || session.data.role !== 'root_admin') redirect('/login');
  return <><MemberNavigation /><main className="page stack">
    <h1>Admin dashboard</h1>
    <nav className="member-nav" aria-label="Admin tasks">
      <a href="#applications">Applications</a><a href="#restaurant-status">Restaurant status</a><a href="#vouchers">Platform vouchers</a>
    </nav>
    <section id="applications"><ApplicationReviewQueue /></section>
    <section id="restaurant-status"><RestaurantStatusPanel /></section>
    <section id="vouchers"><PlatformVoucherManager /></section>
  </main></>;
}
