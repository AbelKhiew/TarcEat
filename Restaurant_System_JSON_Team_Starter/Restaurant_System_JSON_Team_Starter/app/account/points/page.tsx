import MemberNavigation from '@/member-1/screens/MemberNavigation';
import Screen from "@/member-3/module-6-loyalty/screens/PointsHistory";

// Points depend on the current signed-in customer.
export const dynamic = 'force-dynamic';

export default function Page() {
  return <><MemberNavigation /><main className="page"><Screen /></main></>;
}
