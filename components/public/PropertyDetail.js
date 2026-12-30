import Icon from '@/components/shared/Icon';
import Gallery from './Gallery';
import { PURPOSES, CATEGORIES, PROPERTY_TYPES, FURNISHING, AREA_UNITS } from '@/lib/helpers/constants';
import { formatPrice, formatDate, whatsappLink, locationLine } from '@/lib/helpers/format';

function specs(p) {
  const unit = AREA_UNITS[p.area_unit];
  const area = (v) => (v == null ? null : `${Number(v).toLocaleString('en-IN')} ${unit}`);
  return [
    ['Property type', PROPERTY_TYPES[p.property_type]],
    ['Category', CATEGORIES[p.category]],
    ['Listing purpose', PURPOSES[p.purpose]],
    ['Bedrooms', p.bedrooms],
    ['Bathrooms', p.bathrooms],
    ['Balconies', p.balconies],
    ['Built-up area', area(p.built_up_area)],
    ['Carpet area', area(p.carpet_area)],
    ['Plot area', area(p.plot_area)],
    ['Furnishing', FURNISHING[p.furnishing]],
    ['Parking', p.parking == null ? null : p.parking ? 'Available' : 'Not available'],
    ['Floor', p.floor_number],
    ['Total floors', p.total_floors],
    ['Property age', p.property_age == null ? null : p.property_age === 0 ? 'New' : `${p.property_age} years`],
    ['Listed on', formatDate(p.created_at)],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '');
}

// Used by the public property page and by the dealer's private preview.
export default function PropertyDetail({ property, dealer, pageUrl, children }) {
  const images = [...(property.property_images || [])]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.display_order - b.display_order)
    .map((i) => i.image_url);
  const address = [property.address, property.locality, property.city, property.state, property.pincode]
    .filter(Boolean)
    .filter((part, i, all) => !(i > 0 && all[0]?.toLowerCase().includes(part.toLowerCase())))
    .join(', ');
  const enquiry = whatsappLink(
    dealer.whatsapp_number || dealer.phone,
    `Hello ${dealer.business_name}, I am interested in "${property.title}" (${formatPrice(property.price, property.price_period)}, ${locationLine(property)}).${pageUrl ? ` ${pageUrl}` : ''} Please share more details.`,
  );

  return (
    <div className="container section detail">
      <div className="detail-main">
        <Gallery images={images} title={property.title} />

        <div className="detail-head">
          <span className={`badge badge-${property.purpose}`}>{PURPOSES[property.purpose]}</span>
          <h1>{property.title}</h1>
          <p className="muted"><Icon name="pin" size={16} /> {address}</p>
          <p className="price price-lg">
            {formatPrice(property.price, property.price_period)}
            {property.negotiable && <small> Negotiable</small>}
          </p>
        </div>

        {property.description && (
          <section className="panel">
            <h2>Description</h2>
            <p className="pre-line">{property.description}</p>
          </section>
        )}

        <section className="panel">
          <h2>Specifications</h2>
          <dl className="specs">
            {specs(property).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </section>

        {property.amenities?.length > 0 && (
          <section className="panel">
            <h2>Amenities &amp; facilities</h2>
            <ul className="amenities">
              {property.amenities.map((a) => <li key={a}><Icon name="check" size={16} /> {a}</li>)}
            </ul>
          </section>
        )}
      </div>

      <aside className="detail-side">
        <div className="panel dealer-box">
          {(dealer.profile_image_url || dealer.logo_url) && <img src={dealer.profile_image_url || dealer.logo_url} alt="" />}
          <h3>{dealer.business_name}</h3>
          <p className="muted">{[dealer.city, dealer.state].filter(Boolean).join(', ')}</p>
          {dealer.phone && <a className="btn btn-primary btn-block" href={`tel:${dealer.phone}`}><Icon name="phone" /> Contact dealer</a>}
          {enquiry && <a className="btn btn-whatsapp btn-block" href={enquiry} target="_blank" rel="noopener noreferrer"><Icon name="chat" /> WhatsApp enquiry</a>}
          {dealer.email && <a className="btn btn-light btn-block" href={`mailto:${dealer.email}?subject=${encodeURIComponent(property.title)}`}><Icon name="mail" /> Email</a>}
        </div>
        {children}
      </aside>
    </div>
  );
}
