import Link from 'next/link';
import PropertyDetail from '@/components/public/PropertyDetail';
import { Alert } from '@/components/shared/Feedback';
import { getOwnProperty } from '@/lib/database/owned';

// Private preview: works for drafts, sold and rented listings too.
export default async function PreviewPropertyPage({ params }) {
  const result = await getOwnProperty((await params).id);
  if (!result) return null;
  const { property, dealer } = result;
  const live = property.is_published && property.status === 'available';

  return (
    <>
      <div className="page-head">
        <h1>Preview</h1>
        <div>
          <Link className="btn btn-light" href="/admin/properties">Back</Link>{' '}
          <Link className="btn btn-primary" href={`/admin/properties/edit/${property.id}`}>Edit</Link>
        </div>
      </div>
      <Alert type={live ? 'success' : 'info'}>
        {live
          ? <>This listing is live. <a href={`/dealer/${dealer.slug}/property/${property.id}`} target="_blank" rel="noopener noreferrer">Open the public page</a></>
          : 'Only you can see this. It is not shown on your public website.'}
      </Alert>
      <div style={{ '--accent': dealer.accent_color }}>
        <PropertyDetail property={property} dealer={dealer} />
      </div>
    </>
  );
}
