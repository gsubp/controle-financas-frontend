import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Lancamentos } from './Lancamentos';

export const metadata: Metadata = { title: 'Lançamentos · Finanças' };

export default function PaginaLancamentos() {
  return (
    <Suspense fallback={null}>
      <Lancamentos />
    </Suspense>
  );
}
