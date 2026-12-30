'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import PhotoManager from './PhotoManager';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';
import { currentDealerId, removeFiles, unwrap, updateProperty } from '@/lib/database/admin';
import { uploadImage } from '@/lib/helpers/upload';
import {
  AMENITIES, AREA_UNITS, CATEGORIES, FURNISHING, PHOTO_BUCKET, PRICE_PERIODS,
  PROPERTY_TYPES, PURPOSES, SPEC_FIELDS, TYPE_FIELDS,
} from '@/lib/helpers/constants';

const EMPTY = {
  title: '', description: '', purpose: 'sale', category: 'residential', property_type: 'house',
  price: '', price_period: 'total', negotiable: false,
  city: '', state: '', locality: '', address: '', pincode: '',
  bedrooms: '', bathrooms: '', balconies: '', built_up_area: '', carpet_area: '', plot_area: '',
  area_unit: 'sqft', furnishing: '', parking: '', floor_number: '', total_floors: '', property_age: '',
  amenities: [], is_featured: false,
};

function toForm(property) {
  const form = { ...EMPTY };
  Object.keys(EMPTY).forEach((key) => {
    const value = property[key];
    if (value === null || value === undefined) return;
    form[key] = key === 'parking' ? String(value) : value;
  });
  return form;
}

const toItems = (images = []) => [...images]
  .sort((a, b) => a.display_order - b.display_order)
  .map((i) => ({ key: i.id, preview: i.image_url, url: i.image_url, path: i.storage_path, isCover: i.is_cover }));

// Converts form strings to database values; fields hidden for this type are cleared.
function toRecord(form) {
  const record = { ...form, title: form.title.trim(), city: form.city.trim(), price: Number(form.price) };
  ['description', 'state', 'locality', 'address', 'pincode'].forEach((k) => { record[k] = form[k].trim() || null; });
  SPEC_FIELDS.forEach((k) => {
    const relevant = TYPE_FIELDS[form.property_type].includes(k);
    if (!relevant || form[k] === '') record[k] = null;
    else if (k === 'parking') record[k] = form[k] === 'true';
    else if (k !== 'furnishing') record[k] = Number(form[k]);
  });
  return record;
}

function validate(form) {
  if (form.title.trim().length < 3) return 'Please enter a title (at least 3 characters).';
  if (form.price === '' || !(Number(form.price) >= 0)) return 'Please enter a valid price.';
  if (!form.city.trim()) return 'Please enter the city.';
  if (form.pincode.trim() && !/^[0-9]{4,10}$/.test(form.pincode.trim())) return 'Pincode must contain digits only.';
  return null;
}

export default function PropertyForm({ property }) {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [form, setForm] = useState(() => (property ? toForm(property) : EMPTY));
  const [photos, setPhotos] = useState(() => toItems(property?.property_images));
  const [propertyId, setPropertyId] = useState(property?.id || null);
  const [published, setPublished] = useState(property?.is_published || false);
  const [saving, setSaving] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  // files already in storage; any that end up unused are deleted after saving
  const uploaded = useRef(new Set());

  useEffect(() => {
    if (!saving) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saving]);

  const has = (field) => TYPE_FIELDS[form.property_type].includes(field);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const patchPhoto = (key, patch) => setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  async function save(publish) {
    const problem = validate(form);
    if (problem) return setNotice({ type: 'error', text: problem });
    setNotice({ type: '', text: '' });
    let id = propertyId;
    try {
      const dealerId = await currentDealerId(supabase);

      setSaving('Saving details…');
      const record = toRecord(form);
      if (!publish) record.is_published = false;
      if (id) {
        await updateProperty(supabase, id, record);
      } else {
        // created as a draft; published only after all photos are safely uploaded
        const { data } = unwrap(await supabase.from('properties')
          .insert({ ...record, dealer_id: dealerId, is_published: false }).select('id').single());
        id = data.id;
        setPropertyId(id);
      }

      const final = photos.map((p) => ({ ...p }));
      const pending = final.filter((p) => !p.path);
      let failures = 0;
      for (let i = 0; i < pending.length; i += 1) {
        const item = pending[i];
        setSaving(`Uploading photo ${i + 1} of ${pending.length}…`);
        patchPhoto(item.key, { progress: 0, error: null });
        try {
          const result = await uploadImage(supabase, PHOTO_BUCKET, `${dealerId}/${id}`, item.file,
            (progress) => patchPhoto(item.key, { progress }));
          item.path = result.path;
          item.url = result.url;
          uploaded.current.add(result.path);
          patchPhoto(item.key, { path: result.path, url: result.url });
        } catch (error) {
          failures += 1;
          patchPhoto(item.key, { error: error.message });
        }
      }

      setSaving('Saving photos…');
      const ready = final.filter((p) => p.path);
      const { data: removed } = unwrap(await supabase.rpc('save_property_images', {
        p_property_id: id,
        p_images: ready.map((p) => ({ storage_path: p.path, image_url: p.url, is_cover: p.isCover })),
      }));
      const inUse = new Set(ready.map((p) => p.path));
      const unused = [...new Set([...removed, ...uploaded.current])].filter((path) => !inUse.has(path));
      await removeFiles(supabase, PHOTO_BUCKET, unused);
      unused.forEach((path) => uploaded.current.delete(path));

      if (failures) {
        setSaving('');
        return setNotice({ type: 'error', text: `Details saved, but ${failures} photo(s) failed to upload. Press save again to retry, or remove them.` });
      }

      if (publish) await updateProperty(supabase, id, { is_published: true });
      setPublished(publish);
      setNotice({ type: 'success', text: publish ? 'Property saved and published.' : 'Property saved as draft.' });
      router.refresh();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
    setSaving('');
  }

  const text = (key, label, props = {}) => (
    <label className={props.wide ? 'wide' : undefined}>
      {label}
      <input value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} wide={undefined} />
    </label>
  );
  const num = (key, label, min = 0) => has(key) && text(key, label, { type: 'number', min, inputMode: 'numeric' });
  const select = (key, label, options, placeholder) => (
    <label>
      {label}
      <select value={form[key]} onChange={(e) => set(key, e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
  );
  const checkbox = (key, label) => (
    <label className="check">
      <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} /> {label}
    </label>
  );
  const unit = AREA_UNITS[form.area_unit];
  const areaFields = has('built_up_area') || has('plot_area') || has('carpet_area');

  return (
    <form className="form property-form" onSubmit={(e) => e.preventDefault()}>
      <div className="page-head">
        <h1>{property ? 'Edit property' : 'Add property'}</h1>
        {propertyId && <Link className="btn btn-light" href={`/admin/properties/preview/${propertyId}`}>Preview</Link>}
      </div>

      <fieldset className="panel" disabled={Boolean(saving)}>
        <h2>Basic information</h2>
        <div className="fields">
          {text('title', 'Property title *', { wide: true, maxLength: 150 })}
          <label className="wide">Description
            <textarea rows={5} maxLength={6000} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </label>
          <label>Listing purpose
            <select value={form.purpose}
              onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value, price_period: e.target.value === 'sale' ? 'total' : 'month' }))}>
              {Object.entries(PURPOSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {select('category', 'Category', CATEGORIES)}
          {select('property_type', 'Property type', PROPERTY_TYPES)}
        </div>
        {checkbox('is_featured', 'Show in “Featured properties” on my website')}
      </fieldset>

      <fieldset className="panel" disabled={Boolean(saving)}>
        <h2>Price</h2>
        <div className="fields">
          {text('price', form.price_period === 'month' ? 'Price per month (₹) *' : form.price_period === 'year' ? 'Price per year (₹) *' : 'Price (₹) *', { type: 'number', min: 0, inputMode: 'numeric' })}
          {form.purpose !== 'sale' && select('price_period', 'Price is', PRICE_PERIODS)}
        </div>
        {checkbox('negotiable', 'Price is negotiable')}
      </fieldset>

      <fieldset className="panel" disabled={Boolean(saving)}>
        <h2>Location</h2>
        <div className="fields">
          {text('city', 'City *', { maxLength: 80 })}
          {text('state', 'State', { maxLength: 80 })}
          {text('locality', 'Area / Locality', { maxLength: 120 })}
          {text('pincode', 'Pincode', { maxLength: 10, inputMode: 'numeric' })}
          {text('address', 'Full address', { wide: true, maxLength: 300 })}
        </div>
      </fieldset>

      <fieldset className="panel" disabled={Boolean(saving)}>
        <h2>Specifications</h2>
        <div className="fields">
          {num('bedrooms', 'Bedrooms')}
          {num('bathrooms', 'Bathrooms')}
          {num('balconies', 'Balconies')}
          {areaFields && select('area_unit', 'Area unit', AREA_UNITS)}
          {num('built_up_area', `Built-up area (${unit})`)}
          {num('carpet_area', `Carpet area (${unit})`)}
          {num('plot_area', `Plot area (${unit})`)}
          {has('furnishing') && select('furnishing', 'Furnishing', FURNISHING, 'Not specified')}
          {has('parking') && select('parking', 'Parking', { true: 'Available', false: 'Not available' }, 'Not specified')}
          {num('floor_number', 'Floor number', -5)}
          {num('total_floors', 'Total floors')}
          {num('property_age', 'Property age (years)')}
        </div>
      </fieldset>

      <fieldset className="panel" disabled={Boolean(saving)}>
        <h2>Amenities</h2>
        <div className="chips">
          {AMENITIES.map((a) => (
            <label key={a} className={form.amenities.includes(a) ? 'chip selected' : 'chip'}>
              <input type="checkbox" checked={form.amenities.includes(a)}
                onChange={(e) => set('amenities', e.target.checked ? [...form.amenities, a] : form.amenities.filter((x) => x !== a))} />
              {a}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="panel">
        <h2>Property photos</h2>
        <PhotoManager items={photos} setItems={setPhotos} disabled={Boolean(saving)} />
      </section>

      <div className="save-bar">
        <Alert type={notice.type}>{notice.text}</Alert>
        {saving && <p className="loading"><span className="spinner" /> {saving}</p>}
        <div>
          <Link href="/admin/properties" className="btn btn-light">Back to list</Link>
          <button type="button" className="btn btn-outline" disabled={Boolean(saving)} onClick={() => save(false)}>Save as draft</button>
          <button type="button" className="btn btn-primary" disabled={Boolean(saving)} onClick={() => save(true)}>
            {published ? 'Save changes' : 'Save and publish'}
          </button>
        </div>
      </div>
    </form>
  );
}
