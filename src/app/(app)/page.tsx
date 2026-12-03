import { Suspense } from 'react';
import { Dashboard } from './_dashboard/Dashboard';

export default function PaginaDashboard() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}
