import { redirect } from 'next/navigation';

// Preserve existing links and form destinations when opening the dashboard.
export default function Page() { redirect('/owner#applications'); }
