import Link from 'next/link';
import Icon from '@/components/shared/Icon';

const FEATURES = [
  ['home', 'Your own website', 'Every dealer gets a branded public site with search and filters.'],
  ['upload', 'Easy listings', 'Add properties and upload many photos straight from a phone.'],
  ['inbox', 'Enquiries in one place', 'Track each customer from new to resolved.'],
];

export default function PlatformHome() {
  return (
    <main className="platform">
      <div className="container">
        <h1>Property websites for real estate dealers</h1>
        <p>Manage listings, photos and customer enquiries from one private dashboard.</p>
        <Link href="/login" className="btn btn-primary">Dealer login</Link>
        <div className="grid grid-3">
          {FEATURES.map(([icon, title, text]) => (
            <div key={title} className="panel"><Icon name={icon} size={28} /><h3>{title}</h3><p>{text}</p></div>
          ))}
        </div>
      </div>
    </main>
  );
}
