'use client';

import { EmptyState } from '@/components/shared/Feedback';

export default function ErrorPage({ reset }) {
  return (
    <div className="container section">
      <EmptyState icon="close" title="Something went wrong">
        <p>We could not load this page. Please try again.</p>
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
      </EmptyState>
    </div>
  );
}
