import Link from 'next/link';
import { notFound } from 'next/navigation';
import Filters from '@/components/public/Filters';
import PropertyCard from '@/components/public/PropertyCard';
import { EmptyState } from '@/components/shared/Feedback';
import { getDealer, searchProperties, PAGE_SIZE } from '@/lib/database/public';

export const metadata = { title: 'Properties' };

export default async function PropertiesPage({ params, searchParams }) {
  const { slug } = await params;
  const raw = await searchParams;
  // repeated query keys arrive as arrays; keep the first value
  const query = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const dealer = await getDealer(slug);
  if (!dealer) notFound();

  const { properties, total, page } = await searchProperties(dealer.id, query);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageLink = (n) => `/dealer/${slug}/properties?${new URLSearchParams({ ...query, page: String(n) })}`;

  return (
    <div className="container section">
      <h1>Properties</h1>
      <Filters slug={slug} params={query} />
      <p className="muted">{total} {total === 1 ? 'property' : 'properties'} found</p>

      {properties.length === 0 ? (
        <EmptyState icon="search" title="No matching properties">
          <p>Try changing or resetting the filters.</p>
          <Link href={`/dealer/${slug}/properties`} className="btn btn-primary">Show all properties</Link>
        </EmptyState>
      ) : (
        <div className="grid grid-3">
          {properties.map((p) => <PropertyCard key={p.id} property={p} slug={slug} />)}
        </div>
      )}

      {pages > 1 && (
        <nav className="pagination" aria-label="Pages">
          {page > 1 && <Link className="btn btn-light" href={pageLink(page - 1)}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-light" href={pageLink(page + 1)}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
