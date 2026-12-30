'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';
import { currentDealerId, unwrap } from '@/lib/database/admin';

export default function TestimonialsManager({ initial }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);

  async function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { customer_name, quote } = Object.fromEntries(new FormData(form));
    if (customer_name.trim().length < 2 || quote.trim().length < 5) return setError('Enter the customer name and their words.');
    setBusy(true);
    setError('');
    try {
      const supabase = createClient();
      const dealerId = await currentDealerId(supabase);
      const { data } = unwrap(await supabase.from('testimonials')
        .insert({ dealer_id: dealerId, customer_name: customer_name.trim(), quote: quote.trim() }).select().single());
      setItems((list) => [data, ...list]);
      form.reset();
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      unwrap(await createClient().from('testimonials').delete().eq('id', toDelete.id));
      setItems((list) => list.filter((t) => t.id !== toDelete.id));
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
    setToDelete(null);
  }

  return (
    <section className="panel">
      <h2>Customer testimonials</h2>
      <p className="muted">Add only genuine feedback from your own customers, with their permission.</p>
      <form className="form" onSubmit={add}>
        <label>Customer name<input name="customer_name" maxLength={80} /></label>
        <label>Their words<textarea name="quote" rows={3} maxLength={600} /></label>
        <Alert>{error}</Alert>
        <button type="submit" className="btn btn-outline" disabled={busy}>Add testimonial</button>
      </form>
      <ul className="rows">
        {items.map((t) => (
          <li key={t.id}>
            <div><strong>{t.customer_name}</strong><span>{t.quote}</span></div>
            <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setToDelete(t)}>Delete</button>
          </li>
        ))}
      </ul>
      <ConfirmDialog open={Boolean(toDelete)} busy={busy} title="Delete testimonial?"
        message="It will be removed from your website." onCancel={() => setToDelete(null)} onConfirm={remove} />
    </section>
  );
}
