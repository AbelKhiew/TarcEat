import { Fragment } from 'react';
import NavigationSidebar from '@/shared/components/NavigationSidebar';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import ApplicationStatusList from '@/member-1/module-1-onboarding/screens/ApplicationStatusList';
import RestaurantProfileForm from '@/member-1/module-1-onboarding/screens/RestaurantProfileForm';
import RestaurantSwitcher from '@/member-1/module-1-onboarding/screens/RestaurantSwitcher';
import TableList from '@/member-1/module-3-tables/screens/TableList';
import ActionForm from '@/member-1/screens/ActionForm';
import KitchenQueue from '@/member-2/module-4-orders/screens/KitchenQueue';
import DailySalesReport from '@/member-2/module-4-orders/screens/DailySalesReport';
import MenuItemList from '@/member-3/module-2-catalog/screens/MenuItemList';
import RestaurantVoucherManager from '@/member-3/module-6-loyalty/screens/RestaurantVoucherManager';
import { getSession } from '@/shared/auth/getSession';
import { signOut } from '@/shared/auth/signOut';

export const dynamic = 'force-dynamic';

const sections = [
  { id: 'restaurants', title: 'Restaurants', Screen: RestaurantSwitcher },
  { id: 'profile', title: 'Restaurant profile', Screen: RestaurantProfileForm },
  { id: 'applications', title: 'Applications', Screen: ApplicationStatusList },
  { id: 'menu', title: 'Menu', Screen: MenuItemList },
  { id: 'tables', title: 'Tables & QR codes', Screen: TableList },
  { id: 'orders', title: 'Kitchen orders', Screen: KitchenQueue },
  { id: 'daily-report', title: 'Daily Report', Screen: DailySalesReport },
  { id: 'vouchers', title: 'Restaurant vouchers', Screen: RestaurantVoucherManager },
];

export default async function OwnerDashboard() {
  const session = await getSession();
  if (!session.ok || session.data.role !== 'owner') {
    redirect('/login');
  }

  // Compose member screens here so the owner uses one dashboard.
  return (
    <>
      <NavigationSidebar>
        <Link className="brand" href="/restaurants">TarcEAT</Link>
        <nav aria-label="Dashboard sections" className="member-nav">
          {sections.map(({ id, title }) => (
            id === 'orders' ? <Fragment key={id}>
              <a href="#orders">{title}</a>
              <a href="#pickup-orders">Pickup orders</a>
              <a href="#delivery-orders">Delivery orders</a>
            </Fragment> : <a key={id} href={`#${id}`}>{title}</a>
          ))}
        </nav>
        <ActionForm label="Sign out" run={signOut} next="/login" />
      </NavigationSidebar>
      <main className="page">
        <section className="hero">
          <span className="eyebrow">Restaurant owner</span>
          <h1>Restaurant dashboard</h1>
        </section>
        <div className="stack">
          {sections.map(({ id, title, Screen }) => (
            <section key={id} id={id} className="panel stack" aria-labelledby={`${id}-heading`}>
              <h2 id={`${id}-heading`}>{title}</h2>
              <Screen key={session.data.selectedRestaurantId ?? 'unselected'} />
            </section>
          ))}
        </div>
      </main>
    </>
  );
}