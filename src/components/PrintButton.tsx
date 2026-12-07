'use client';
import { Printer } from 'lucide-react';
export default function PrintButton() {
  return <button onClick={() => window.print()} className="btn btn-outline print:hidden"><Printer className="h-4 w-4" /> Print invoice</button>;
}
