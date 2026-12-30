import Link from 'next/link';
import { notFound } from 'next/navigation';
import SearchBar from '@/components/public/SearchBar';
import PropertyCard from '@/components/public/PropertyCard';
import EnquiryForm from '@/components/forms/EnquiryForm';
import Icon from '@/components/shared/Icon';
import { EmptyState } from '@/components/shared/Feedback';
import { getDealer, getHomeData } from '@/lib/database/public';
import { PROPERTY_TYPES } from '@/lib/helpers/constants';
import { coverImage } from '@/lib/helpers/format';

const DEFAULT_REASONS = [
  'Speak directly with the dealer, by phone or WhatsApp',
  'Listings show what is currently available',
  'Search by location, budget and property type',
];
const REASON_ICONS = ['chat', 'check', 'search', 'shield'];

function Listing({ title, items, slug }) {
  return (
    <section className="section container">
      <div className="section-head">
        <h2>{title}</h2>
        <Link href={`/dealer/${slug}/properties`}>View all</Link>
      </div>
      <div className="grid grid-3">
        {items.map((p) => <PropertyCard key={p.id} property={p} slug={slug} />)}
      </div>
    </section>
  );
}

export default async function DealerHome({ params }) {
  const { slug } = await params;
  const dealer = await getDealer(slug);
  if (!dealer) notFound();
  const { featured, recent, counts, testimonials } = await getHomeData(dealer.id);

  const heroImage = dealer.hero_image_url
    || (featured[0] && coverImage(featured[0]))
    || (recent[0] && coverImage(recent[0]))
    || '/hero.svg';
  const reasons = (dealer.why_choose_us || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const address = [dealer.address, dealer.city, dealer.state].filter(Boolean).join(', ');

  return (
    <>
      <section className="hero">
        <img src={heroImage} alt="" className="hero-bg" />
        <div className="container hero-content">
          <p className="eyebrow">{dealer.business_name}</p>
          <h1>Find Your Perfect Property</h1>
          <p>{dealer.tagline || `Homes and commercial spaces${dealer.city ? ` in ${dealer.city}` : ''}.`}</p>
          <SearchBar slug={slug} />
        </div>
      </section>

      {featured.length > 0 && <Listing title="Featured properties" items={featured} slug={slug} />}
      {recent.length > 0
        ? <Listing title="Recently added" items={recent} slug={slug} />
        : (
          <section className="section container">
            <EmptyState title="New listings coming soon"><p>Please contact us for current availability.</p></EmptyState>
          </section>
        )}

      {Object.keys(counts).length > 0 && (
        <section className="section container">
          <h2>Property categories</h2>
          <div className="categories">
            {Object.entries(counts).map(([type, count]) => (
              <Link key={type} href={`/dealer/${slug}/properties?type=${type}`} className="category">
                <Icon name="home" size={26} />
                <strong>{PROPERTY_TYPES[type]}</strong>
                <span>{count} available</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section band">
        <div className="container">
          <h2>Why choose us</h2>
          <div className="grid grid-3">
            {(reasons.length ? reasons : DEFAULT_REASONS).map((reason, i) => (
              <div key={reason} className="reason">
                <Icon name={REASON_ICONS[i % REASON_ICONS.length]} size={26} />
                <p>{reason}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section container about" id="about">
        {dealer.profile_image_url && <img src={dealer.profile_image_url} alt={dealer.business_name} />}
        <div>
          <h2>About {dealer.business_name}</h2>
          <p className="pre-line">{dealer.about || dealer.description || `${dealer.business_name} helps buyers and tenants find property.`}</p>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="section container">
          <h2>What our customers say</h2>
          <div className="grid grid-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="panel testimonial">
                <blockquote>{t.quote}</blockquote>
                <figcaption>{t.customer_name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="section container contact" id="contact">
        <div>
          <h2>Contact us</h2>
          <p>Tell us what you are looking for and we will get back to you.</p>
          <ul className="contact-list">
            {dealer.phone && <li><Icon name="phone" /> <a href={`tel:${dealer.phone}`}>{dealer.phone}</a></li>}
            {dealer.email && <li><Icon name="mail" /> <a href={`mailto:${dealer.email}`}>{dealer.email}</a></li>}
            {address && <li><Icon name="pin" /> {address}</li>}
          </ul>
        </div>
        <div className="panel"><EnquiryForm dealerId={dealer.id} /></div>
      </section>
    </>
  );
}
