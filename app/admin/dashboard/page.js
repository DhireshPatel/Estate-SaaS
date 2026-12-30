import Link from 'next/link';
import { requireDealer } from '@/lib/database/session';
import { EmptyState } from '@/components/shared/Feedback';
import Icon from '@/components/shared/Icon';
import { formatPrice, formatDate } from '@/lib/helpers/format';
import { ENQUIRY_STATUS } from '@/lib/helpers/constants';

export default async function DashboardPage() {
  const session = await requireDealer();
  if (!session) return null;
  const { supabase, user } = session;

  const count = (table) => supabase.from(table).select('id', { count: 'exact', head: true }).eq('dealer_id', user.id);
  const results = await Promise.all([
    count('properties'),
    count('properties').eq('is_published', true).eq('status', 'available'),
    count('properties').eq('is_published', false).eq('status', 'available'),
    count('properties').eq('status', 'sold'),
    count('properties').eq('status', 'rented'),
    count('enquiries'),
    supabase.from('enquiries').select('id, customer_name, phone, property_title, status, created_at')
      .eq('dealer_id', user.id).order('created_at', { ascending: false }).limit(5),
    supabase.from('properties').select('id, title, price, price_period, created_at')
      .eq('dealer_id', user.id).order('created_at', { ascending: false }).limit(5),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error.message);
  const [total, active, draft, sold, rented, enquiryTotal, enquiries, properties] = results;

  const stats = [
    ['Total properties', total.count, 'home'], ['Active', active.count, 'check'], ['Drafts', draft.count, 'list'],
    ['Sold', sold.count, 'star'], ['Rented', rented.count, 'user'], ['Total enquiries', enquiryTotal.count, 'inbox'],
  ];
  const bars = [['Active', active.count], ['Draft', draft.count], ['Sold', sold.count], ['Rented', rented.count]];

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link href="/admin/properties/add" className="btn btn-primary"><Icon name="plus" /> Add property</Link>
      </div>

      <div className="stats">
        {stats.map(([label, value, icon]) => (
          <div key={label} className="stat"><Icon name={icon} size={22} /><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>

      {total.count > 0 && (
        <section className="panel">
          <h2>Listings by status</h2>
          {bars.map(([label, value]) => (
            <div key={label} className="bar">
              <span>{label}</span>
              <div><i style={{ width: `${(value / total.count) * 100}%` }} /></div>
              <b>{value}</b>
            </div>
          ))}
        </section>
      )}

      <div className="two-col">
        <section className="panel">
          <h2>Recent enquiries</h2>
          {enquiries.data.length === 0 ? <EmptyState icon="inbox" title="No enquiries yet" /> : (
            <ul className="rows">
              {enquiries.data.map((e) => (
                <li key={e.id}>
                  <div><strong>{e.customer_name}</strong><span>{e.property_title || 'General enquiry'} · {formatDate(e.created_at)}</span></div>
                  <span className={`pill pill-${e.status}`}>{ENQUIRY_STATUS[e.status]}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/enquiries">All enquiries</Link>
        </section>

        <section className="panel">
          <h2>Recently added properties</h2>
          {properties.data.length === 0 ? (
            <EmptyState title="No properties yet"><Link href="/admin/properties/add">Add your first property</Link></EmptyState>
          ) : (
            <ul className="rows">
              {properties.data.map((p) => (
                <li key={p.id}>
                  <div><strong>{p.title}</strong><span>{formatPrice(p.price, p.price_period)} · {formatDate(p.created_at)}</span></div>
                  <Link href={`/admin/properties/edit/${p.id}`}>Edit</Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/properties">All properties</Link>
        </section>
      </div>
    </>
  );
}
