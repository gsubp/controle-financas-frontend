import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EditarLancamento } from './EditarLancamento';

export const metadata: Metadata = { title: 'Editar lançamento · Finanças' };

export default function PaginaEditarLancamento() {
  return (
    <Suspense fallback={null}>
      <EditarLancamento />
    </Suspense>
  );
}
