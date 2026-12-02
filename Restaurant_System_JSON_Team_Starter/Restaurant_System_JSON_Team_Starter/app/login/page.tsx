import Link from 'next/link';
import MemberNavigation from '@/member-1/screens/MemberNavigation';
import SignInForm from './SignInForm';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return <><MemberNavigation /><main className="page stack" style={{ maxWidth: 500 }}>
    <h1>Sign in</h1>
    <SignInForm />
    <Link href="/register/customer">Create a customer account</Link>
    <Link href="/register/owner">Create an owner account</Link>
    {process.env.NODE_ENV === 'development' && <aside className="notice">
      Demo password: Demo12345<br />Owner: sarah.owner@example.test<br />Root Admin: admin@example.test
    </aside>}
  </main></>;
}