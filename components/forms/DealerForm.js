'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';
import { removeFiles, unwrap } from '@/lib/database/admin';
import { uploadImage, validateImage } from '@/lib/helpers/upload';
import { ASSET_BUCKET, IMAGE_TYPES } from '@/lib/helpers/constants';

const pathFromUrl = (url) => url?.split(`/public/${ASSET_BUCKET}/`)[1];

// Edits a set of profile columns. Used by both Profile and Settings pages.
// field: { name, label, type?: 'text'|'textarea'|'image'|'color'|'url'|'email'|'tel', required?, max?, hint? }
export default function DealerForm({ dealer, sections }) {
  const router = useRouter();
  const fields = sections.flatMap((s) => s.fields);
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, dealer[f.name] || ''])));
  const [saved, setSaved] = useState(values);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  async function upload(name, file) {
    if (!file) return;
    const problem = validateImage(file);
    if (problem) return setNotice({ type: 'error', text: problem });
    setNotice({ type: '', text: '' });
    setBusy('Uploading…');
    try {
      const { url } = await uploadImage(createClient(), ASSET_BUCKET, dealer.id, file, (p) => setBusy(`Uploading ${p}%`));
      set(name, url);
      setNotice({ type: 'info', text: 'Image uploaded. Press Save to apply it.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
    setBusy('');
  }

  async function submit(event) {
    event.preventDefault();
    const changes = {};
    for (const field of fields) {
      const value = String(values[field.name]).trim();
      if (field.required && !value) return setNotice({ type: 'error', text: `${field.label} is required.` });
      if (field.type === 'url' && value && !/^https?:\/\//i.test(value)) {
        return setNotice({ type: 'error', text: `${field.label} must start with http:// or https://` });
      }
      changes[field.name] = value || null;
    }
    setBusy('Saving…');
    setNotice({ type: '', text: '' });
    try {
      const supabase = createClient();
      const { data } = unwrap(await supabase.from('profiles').update(changes).eq('id', dealer.id).select('id'));
      if (!data.length) throw new Error('Could not save. Please log in again.');
      // delete images that were replaced or removed
      const old = fields.filter((f) => f.type === 'image' && saved[f.name] && saved[f.name] !== values[f.name])
        .map((f) => pathFromUrl(saved[f.name])).filter(Boolean);
      await removeFiles(supabase, ASSET_BUCKET, old);
      setSaved(values);
      setNotice({ type: 'success', text: 'Saved. Your public website is updated.' });
      router.refresh();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
    setBusy('');
  }

  function control(field) {
    const { name, label, type = 'text', max } = field;
    if (type === 'image') {
      return (
        <div key={name} className="image-field">
          <span>{label}</span>
          {values[name] && <img src={values[name]} alt="" />}
          <input type="file" accept={IMAGE_TYPES.join(',')} aria-label={`Upload ${label}`} disabled={Boolean(busy)}
            onChange={(e) => { upload(name, e.target.files[0]); e.target.value = ''; }} />
          {values[name] && <button type="button" className="btn btn-light btn-sm" onClick={() => set(name, '')}>Remove</button>}
        </div>
      );
    }
    return (
      <label key={name} className={type === 'textarea' ? 'wide' : undefined}>
        {label}{field.required && ' *'}
        {type === 'textarea'
          ? <textarea rows={4} maxLength={max} value={values[name]} onChange={(e) => set(name, e.target.value)} />
          : <input type={type} maxLength={max} value={values[name]} onChange={(e) => set(name, e.target.value)} />}
        {field.hint && <small>{field.hint}</small>}
      </label>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {sections.map((section) => (
        <fieldset key={section.title} className="panel">
          <h2>{section.title}</h2>
          <div className="fields">{section.fields.map(control)}</div>
        </fieldset>
      ))}
      <div className="save-bar">
        <Alert type={notice.type}>{notice.text}</Alert>
        <div><button type="submit" className="btn btn-primary" disabled={Boolean(busy)}>{busy || 'Save'}</button></div>
      </div>
    </form>
  );
}
