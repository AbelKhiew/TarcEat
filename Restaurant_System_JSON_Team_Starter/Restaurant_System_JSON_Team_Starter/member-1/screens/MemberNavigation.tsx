import NavigationSidebar from '@/shared/components/NavigationSidebar';
import Link from 'next/link';
import { connection } from 'next/server';
import { getSession } from '@/shared/auth/getSession';
import { signOut } from '@/shared/auth/signOut';
import ActionForm from './ActionForm';

export default async function MemberNavigation() {
  // Render navigation using the current request’s session.
  await connection();
  const session = await getSession();
  const role = session.ok ? session.data.role : null;
  return <NavigationSidebar>
    <Link className="brand" href="/restaurants">TarcEAT</Link>
    <nav className="member-nav" aria-label="Main menu">
      <Link href="/restaurants">Browse restaurants</Link>
      {/* Role-based navigation replaces the team module picker. */}
      {(!role || role === 'customer') && <><Link href="/cart">Cart</Link><Link href="/account">My account</Link></>}
      {role === 'owner' && <>
        <Link href="/owner">Owner dashboard</Link>
        <Link href="/owner/applications">Applications</Link><Link href="/owner/restaurants">Restaurants</Link>
        <Link href="/owner/profile">Profile</Link><Link href="/owner/tables">Tables</Link>
      </>}
      {role === 'root_admin' && <>
        <Link href="/admin/applications">Review applications</Link>
        <Link href="/admin/restaurants">Restaurant status</Link>
        <Link href="/admin/vouchers">Platform vouchers</Link>
      </>}
      {role ? <ActionForm label="Sign out" run={signOut} next="/login" /> : <Link href="/login">Sign in</Link>}
    </nav>
  </NavigationSidebar>;
}