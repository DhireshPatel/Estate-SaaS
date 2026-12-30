import Link from 'next/link';
import { EmptyState } from '@/components/shared/Feedback';

export default function NotFound() {
  return (
    <div className="container section">
      <EmptyState title="Page not found">
        <p>This page or listing is not available. It may have been sold, rented or removed.</p>
        <Link href="/" className="btn btn-primary">Go home</Link>
      </EmptyState>
    </div>
  );
}
