import { notFound } from 'next/navigation';
import PropertyDetail from '@/components/public/PropertyDetail';
import PropertyCard from '@/components/public/PropertyCard';
import EnquiryForm from '@/components/forms/EnquiryForm';
import { getDealer, getProperty, getSimilar } from '@/lib/database/public';
import { coverImage, formatPrice, locationLine } from '@/lib/helpers/format';

export async function generateMetadata({ params }) {
  const { slug, id } = await params;
  const dealer = await getDealer(slug).catch(() => null);
  const property = dealer && await getProperty(dealer.id, id).catch(() => null);
  if (!property) return { title: 'Property not available' };
  const description = `${formatPrice(property.price, property.price_period)} · ${locationLine(property)}`;
  const image = coverImage(property);
  return { title: property.title, description, openGraph: { title: property.title, description, images: image ? [image] : [] } };
}

export default async function PropertyPage({ params }) {
  const { slug, id } = await params;
  const dealer = await getDealer(slug);
  if (!dealer) notFound();
  const property = await getProperty(dealer.id, id);
  if (!property) notFound();
  const similar = await getSimilar(property);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');

  return (
    <>
      <PropertyDetail property={property} dealer={dealer} pageUrl={site && `${site}/dealer/${slug}/property/${id}`}>
        <div className="panel">
          <h3>Send an enquiry</h3>
          <EnquiryForm key={property.id} dealerId={dealer.id} propertyId={property.id} propertyTitle={property.title} />
        </div>
      </PropertyDetail>
      {similar.length > 0 && (
        <section className="section container">
          <h2>Similar properties</h2>
          <div className="grid grid-3">
            {similar.map((p) => <PropertyCard key={p.id} property={p} slug={slug} />)}
          </div>
        </section>
      )}
    </>
  );
}
