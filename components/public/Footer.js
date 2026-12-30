import Link from 'next/link';

const SOCIAL = [['facebook_url', 'Facebook'], ['instagram_url', 'Instagram'], ['youtube_url', 'YouTube'], ['linkedin_url', 'LinkedIn']];

export default function Footer({ dealer }) {
  const base = `/dealer/${dealer.slug}`;
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h3>{dealer.business_name}</h3>
          <p>{dealer.description}</p>
        </div>
        <div>
          <h4>Explore</h4>
          <Link href={base}>Home</Link>
          <Link href={`${base}/properties?purpose=sale`}>Buy</Link>
          <Link href={`${base}/properties?purpose=rent`}>Rent</Link>
          <Link href={`${base}/properties?category=commercial`}>Commercial</Link>
        </div>
        <div>
          <h4>Contact</h4>
          {dealer.phone && <a href={`tel:${dealer.phone}`}>{dealer.phone}</a>}
          {dealer.email && <a href={`mailto:${dealer.email}`}>{dealer.email}</a>}
          <p>{[dealer.address, dealer.city, dealer.state].filter(Boolean).join(', ')}</p>
          <div className="socials">
            {SOCIAL.filter(([key]) => dealer[key]).map(([key, label]) => (
              <a key={key} href={dealer[key]} target="_blank" rel="noopener noreferrer">{label}</a>
            ))}
          </div>
        </div>
      </div>
      <p className="container footer-base">© {new Date().getFullYear()} {dealer.business_name}. All rights reserved.</p>
    </footer>
  );
}
