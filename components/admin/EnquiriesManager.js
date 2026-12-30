'use client';

import { useState } from 'react';
import usePagedList, { Pager, cleanSearch } from './usePagedList';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import Icon from '@/components/shared/Icon';
import { Alert, EmptyState, Loading } from '@/components/shared/Feedback';
import { deleteEnquiry, updateEnquiry } from '@/lib/database/admin';
import { ENQUIRY_STATUS } from '@/lib/helpers/constants';
import { formatDate, whatsappLink } from '@/lib/helpers/format';

function buildQuery(supabase, f) {
  let q = supabase.from('enquiries').select('*', { count: 'exact' }).order('created_at', { ascending: false });
  const term = cleanSearch(f.search);
  if (term) {
    q = q.or(['customer_name', 'phone', 'email', 'property_title', 'message'].map((c) => `${c}.ilike.%${term}%`).join(','));
  }
  if (f.status) q = q.eq('status', f.status);
  return q;
}

export default function EnquiriesManager({ businessName }) {
  const list = usePagedList(buildQuery, { search: '', status: '' });
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');

  async function run(id, action) {
    setBusyId(id);
    setError('');
    try {
      await action();
      await list.reload();
    } catch (failure) {
      setError(failure.message);
    }
    setBusyId(null);
    setToDelete(null);
  }

  return (
    <>
      <div className="page-head">
        <h1>Enquiries</h1>
        <button type="button" className="btn btn-light" onClick={list.reload} disabled={list.loading}>Refresh</button>
      </div>
      <div className="toolbar">
        <input type="search" placeholder="Search name, phone, property or message" aria-label="Search enquiries"
          value={list.filters.search} onChange={(e) => list.setFilter('search', e.target.value)} />
        <select aria-label="Filter by status" value={list.filters.status} onChange={(e) => list.setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(ENQUIRY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <Alert>{error || list.error}</Alert>

      {list.loading && !list.rows.length ? <Loading /> : !list.rows.length ? (
        <EmptyState icon="inbox" title="No enquiries found"><p>Enquiries from your website appear here.</p></EmptyState>
      ) : (
        <ul className={list.loading ? 'records dim' : 'records'}>
          {list.rows.map((e) => {
            const chat = whatsappLink(e.phone, `Hello ${e.customer_name}, this is ${businessName}. Thank you for your enquiry${e.property_title ? ` about "${e.property_title}"` : ''}.`);
            return (
              <li key={e.id} className="record enquiry-record">
                <div className="record-info">
                  <strong>{e.customer_name} <span className={`pill pill-${e.status}`}>{ENQUIRY_STATUS[e.status]}</span></strong>
                  <span><a href={`tel:${e.phone}`}>{e.phone}</a>{e.email && <> · <a href={`mailto:${e.email}`}>{e.email}</a></>}</span>
                  <span>{e.property_title || 'General enquiry'} · {formatDate(e.created_at)}</span>
                  <p className="pre-line">{e.message}</p>
                </div>
                <div className="record-actions">
                  <label>Status
                    <select aria-label="Status" value={e.status} disabled={busyId === e.id}
                      onChange={(ev) => { const status = ev.target.value; run(e.id, () => updateEnquiry(list.supabase, e.id, status)); }}>
                      {Object.entries(ENQUIRY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  {chat && <a className="btn btn-whatsapp btn-sm" href={chat} target="_blank" rel="noopener noreferrer"><Icon name="chat" /> WhatsApp</a>}
                  <button type="button" className="btn btn-danger-outline btn-sm" disabled={busyId === e.id} onClick={() => setToDelete(e)}>Delete</button>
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
        title="Delete this enquiry?"
        message={toDelete ? `The enquiry from ${toDelete.customer_name} will be permanently removed.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={() => run(toDelete.id, () => deleteEnquiry(list.supabase, toDelete.id))}
      />
    </>
  );
}
