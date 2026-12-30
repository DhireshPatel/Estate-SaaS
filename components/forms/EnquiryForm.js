'use client';

import { useState } from 'react';
import { createPublicClient } from '@/lib/supabase/public';
import { Alert } from '@/components/shared/Feedback';

export default function EnquiryForm({ dealerId, propertyId = null, propertyTitle }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    // honeypot: real visitors never see or fill this field
    if (data.website) return setSent(true);

    const phone = data.phone.replace(/[^0-9+]/g, '');
    if (data.name.trim().length < 2) return setError('Please enter your name.');
    if (!/^\+?[0-9]{8,15}$/.test(phone)) return setError('Please enter a valid phone number.');
    if (data.message.trim().length < 5) return setError('Please write a short message.');

    setBusy(true);
    setError('');
    const { error: failure } = await createPublicClient().rpc('submit_enquiry', {
      p_dealer_id: dealerId,
      p_property_id: propertyId,
      p_name: data.name,
      p_phone: phone,
      p_email: data.email,
      p_message: data.message,
    });
    setBusy(false);
    if (failure) return setError(failure.message);
    setSent(true);
  }

  if (sent) {
    return <Alert type="success">Thank you! Your enquiry has been sent. We will contact you shortly.</Alert>;
  }

  return (
    <form className="form enquiry" onSubmit={submit} noValidate>
      <label>Your name *<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label>Phone number *<input name="phone" type="tel" required maxLength={20} autoComplete="tel" /></label>
      <label>Email (optional)<input name="email" type="email" maxLength={120} autoComplete="email" /></label>
      <label>Message *
        <textarea name="message" rows={4} required maxLength={1000}
          defaultValue={propertyTitle ? `I am interested in "${propertyTitle}". Please contact me.` : ''} />
      </label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Alert>{error}</Alert>
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}
