import Link from 'next/link';
import Icon from '@/components/shared/Icon';
import { PURPOSES, PROPERTY_TYPES } from '@/lib/helpers/constants';
import { formatPrice, formatArea, locationLine, coverImage } from '@/lib/helpers/format';

export default function PropertyCard({ property, slug }) {
  const href = `/dealer/${slug}/property/${property.id}`;
  const image = coverImage(property);
  const area = formatArea(property);

  return (
    <article className="card">
      <Link href={href} className="card-media">
        {image
          ? <img src={image} alt={property.title} loading="lazy" />
          : <span className="no-image"><Icon name="home" size={40} /></span>}
        <span className={`badge badge-${property.purpose}`}>{PURPOSES[property.purpose]}</span>
      </Link>
      <div className="card-body">
        <p className="price">{formatPrice(property.price, property.price_period)}</p>
        <h3><Link href={href}>{property.title}</Link></h3>
        <p className="muted"><Icon name="pin" size={15} /> {locationLine(property)}</p>
        <ul className="facts">
          <li>{PROPERTY_TYPES[property.property_type]}</li>
          {property.bedrooms != null && <li><Icon name="bed" size={16} /> {property.bedrooms} Bed</li>}
          {property.bathrooms != null && <li><Icon name="bath" size={16} /> {property.bathrooms} Bath</li>}
          {area && <li><Icon name="area" size={16} /> {area}</li>}
        </ul>
        <Link href={href} className="btn btn-outline btn-block">View Details</Link>
      </div>
    </article>
  );
}
