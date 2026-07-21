'use client';

import { IconPrinter } from '@/components/icons';

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn-secondary no-print" onClick={() => window.print()}>
      <IconPrinter className="h-[18px] w-[18px] text-bronze-500" />
      {label}
    </button>
  );
}
