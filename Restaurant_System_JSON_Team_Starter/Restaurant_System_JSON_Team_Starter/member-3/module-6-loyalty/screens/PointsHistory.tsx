import { getMyPoints } from '../functions/getMyPoints';
import { getMyLoyaltyTier } from '../functions/getMyLoyaltyTier';
import LoyaltyTierCalculator from './LoyaltyTierCalculator';

export default async function PointsBalance() {
  const [result, tier] = await Promise.all([getMyPoints(), getMyLoyaltyTier()]);
  if (!result.ok) return <p className="notice notice-error" role="alert">{result.error.message}</p>;
  return <div className="stack">
    <p className="badge">{result.data.toLocaleString('en-MY')} points</p>
    {tier.ok ? <LoyaltyTierCalculator tier={tier.data} /> : <p role="alert">{tier.error.message}</p>}
  </div>;
}
