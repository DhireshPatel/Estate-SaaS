'use client';

import Link from 'next/link';
import { useState } from 'react';
import usePagedList, { Pager, cleanSearch } from './usePagedList';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import Icon from '@/components/shared/Icon';
import { Alert, EmptyState, Loading } from '@/components/shared/Feedback';
import { deleteProperty, updateProperty } from '@/lib/database/admin';
import { PURPOSES, PROPERTY_TYPES } from '@/lib/helpers/constants';
import { formatDate, formatPrice, coverImage } from '@/lib/helpers/format';

const STATES = { active: 'Active', draft: 'Draft', sold: 'Sold', rented: 'Rented' };
const stateOf = (p) => (p.status !== 'available' ? p.status : p.is_published ? 'active' : 'draft');

function buildQuery(supabase, f) {
  let q = supabase.from('properties')
    .select('*, property_images(image_url, is_cover, display_order)', { count: 'exact' })
    .order('created_at', { ascending: false });
  const term = cleanSearch(f.search);
  if (term) q = q.or(`title.ilike.%${term}%,city.ilike.%${term}%,locality.ilike.%${term}%`);
  if (f.state === 'active') q = q.eq('status', 'available').eq('is_published', true);
  if (f.state === 'draft') q = q.eq('status', 'available').eq('is_published', false);
  if (f.state === 'sold' || f.state === 'rented') q = q.eq('status', f.state);
  if (f.purpose) q = q.eq('purpose', f.purpose);
  if (f.type) q = q.eq('property_type', f.type);
  return q;
}

export default function PropertiesManager() {
  const list = usePagedList(buildQuery, { search: '', state: '', purpose: '', type: '' });
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [notice, setNotice] = useState({ type: '', text: '' });

  async function run(id, action, message) {
    setBusyId(id);
    setNotice({ type: '', text: '' });
    try {
      await action();
      setNotice({ type: 'success', text: message });
      await list.reload();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
    setBusyId(null);
    setToDelete(null);
  }

  const change = (p, changes, message) => run(p.id, () => updateProperty(list.supabase, p.id, changes), message);

  const select = (key, label, options) => (
    <select aria-label={label} value={list.filters[key]} onChange={(e) => list.setFilter(key, e.target.value)}>
      <option value="">{label}</option>
      {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );

  return (
    <>
      <div className="page-head">
        <h1>Properties</h1>
        <Link href="/admin/properties/add" className="btn btn-primary"><Icon name="plus" /> Add property</Link>
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search title, city or locality" aria-label="Search properties"
          value={list.filters.search} onChange={(e) => list.setFilter('search', e.target.value)} />
        {select('state', 'All statuses', STATES)}
        {select('purpose', 'All purposes', PURPOSES)}
        {select('type', 'All types', PROPERTY_TYPES)}
      </div>

      <Alert type={notice.type}>{notice.text}</Alert>
      <Alert>{list.error}</Alert>

      {list.loading && !list.rows.length ? <Loading /> : !list.rows.length ? (
        <EmptyState title="No properties found"><p>Add a property or change the filters.</p></EmptyState>
      ) : (
        <ul className={list.loading ? 'records dim' : 'records'}>
          {list.rows.map((p) => {
            const state = stateOf(p);
            const busy = busyId === p.id;
            const image = coverImage(p);
            return (
              <li key={p.id} className="record">
                {image ? <img src={image} alt="" /> : <span className="no-image"><Icon name="home" size={28} /></span>}
                <div className="record-info">
                  <strong>{p.title}</strong>
                  <span>{formatPrice(p.price, p.price_period)} · {PROPERTY_TYPES[p.property_type]} · {PURPOSES[p.purpose]}</span>
                  <span>Created {formatDate(p.created_at)}</span>
                  <span className={`pill pill-${state}`}>{STATES[state]}</span>
                </div>
                <div className="record-actions">
                  <Link className="btn btn-light btn-sm" href={`/admin/properties/edit/${p.id}`}>Edit</Link>
                  <Link className="btn btn-light btn-sm" href={`/admin/properties/preview/${p.id}`}>Preview</Link>
                  {p.status === 'available' ? (
                    <>
                      {p.is_published
                        ? <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => change(p, { is_published: false }, 'Unpublished and saved as draft.')}>Unpublish (draft)</button>
                        : <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => change(p, { is_published: true }, 'Published.')}>Publish</button>}
                      {p.purpose === 'sale'
                        ? <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => change(p, { status: 'sold' }, 'Marked as sold.')}>Mark sold</button>
                        : <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => change(p, { status: 'rented' }, 'Marked as rented.')}>Mark rented</button>}
                    </>
                  ) : (
                    <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => change(p, { status: 'available' }, 'Marked as available.')}>Mark available</button>
                  )}
                  <button type="button" className="btn btn-danger-outline btn-sm" disabled={busy} onClick={() => setToDelete(p)}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager {...list} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        busy={busyId !== null}
        title="Delete property permanently?"
        message={toDelete ? `"${toDelete.title}" and all its photos will be removed. This cannot be undone.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={() => run(toDelete.id, () => deleteProperty(list.supabase, toDelete.id), 'Property deleted.')}
      />
    </>
  );
}
