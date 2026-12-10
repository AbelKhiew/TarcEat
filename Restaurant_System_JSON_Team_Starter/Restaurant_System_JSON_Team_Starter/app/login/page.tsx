import Link from 'next/link';
import MemberNavigation from '@/member-1/screens/MemberNavigation';
import SignInForm from './SignInForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ checkoutCart?: string }> }) {
  const { checkoutCart } = await searchParams;
  const cartId = typeof checkoutCart === 'string' && /^[a-zA-Z0-9_-]{1,200}$/.test(checkoutCart) ? checkoutCart : undefined;
  return <><MemberNavigation /><main className="page stack" style={{ maxWidth: 500 }}>
    <h1>Sign in</h1>
    {cartId && <p className="notice">Sign in with a customer account to continue pickup or delivery checkout.</p>}
    <SignInForm checkoutCart={cartId} />
    <div className="actions-row">
      <Link className="button button-secondary" href="/register/customer">Create a customer account</Link>
      <Link className="button button-secondary" href="/register/owner">Create an owner account</Link>
    </div>
    {process.env.NODE_ENV === 'development' && <aside className="notice">
      Demo password: Demo12345<br />Owner: sarah.owner@example.test<br />Root Admin: admin@example.test
    </aside>}
  </main></>;
}