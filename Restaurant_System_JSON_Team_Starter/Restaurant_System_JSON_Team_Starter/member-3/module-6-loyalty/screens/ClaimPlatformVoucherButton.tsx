'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { claimPlatformVoucher } from '../functions/claimPlatformVoucher';

export default function ClaimPlatformVoucherButton({ voucherId }: { voucherId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  return <>
    <button className="button" disabled={busy} onClick={async () => {
      setBusy(true);
      setFeedback(undefined);
      try {
        const claim = await claimPlatformVoucher(voucherId);
        if (claim.ok) {
          setFeedback({ ok: true, text: 'Voucher added to your wallet.' });
          router.refresh();
        } else setFeedback({ ok: false, text: claim.error.message });
      } catch {
        setFeedback({ ok: false, text: 'Could not claim this voucher. Please retry.' });
      } finally {
        setBusy(false);
      }
    }}>{busy ? 'Claiming…' : 'Claim voucher'}</button>
    {feedback && <p role={feedback.ok ? 'status' : 'alert'}>{feedback.text}</p>}
  </>;
}
