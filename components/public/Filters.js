import Link from 'next/link';
import { PURPOSES, CATEGORIES, PROPERTY_TYPES, FURNISHING } from '@/lib/helpers/constants';

function Select({ label, name, options, value, any = 'Any' }) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value || ''}>
        <option value="">{any}</option>
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
  );
}

function Input({ label, name, value, ...props }) {
  return (
    <label>
      {label}
      <input name={name} defaultValue={value || ''} {...props} />
    </label>
  );
}

const MIN_ROOMS = { 1: '1+', 2: '2+', 3: '3+', 4: '4+', 5: '5+' };

// A plain GET form: filters live in the URL, so results can be shared and bookmarked.
export default function Filters({ slug, params }) {
  const path = `/dealer/${slug}/properties`;
  return (
    <form key={JSON.stringify(params)} action={path} className="filters">
      <Select label="Buy / Rent / Lease" name="purpose" options={PURPOSES} value={params.purpose} />
      <Select label="Category" name="category" options={CATEGORIES} value={params.category} />
      <Select label="Property type" name="type" options={PROPERTY_TYPES} value={params.type} />
      <Input label="Location" name="location" value={params.location} placeholder="City or locality" maxLength={60} />
      <Input label="Min price (₹)" name="min" value={params.min} type="number" min="0" />
      <Input label="Max price (₹)" name="max" value={params.max} type="number" min="0" />
      <Select label="Bedrooms" name="beds" options={MIN_ROOMS} value={params.beds} />
      <Select label="Bathrooms" name="baths" options={MIN_ROOMS} value={params.baths} />
      <Select label="Furnishing" name="furnishing" options={FURNISHING} value={params.furnishing} />
      <Select label="Sort by" name="sort" any="Newest first"
        options={{ price_asc: 'Price: low to high', price_desc: 'Price: high to low' }} value={params.sort} />
      <div className="filters-actions">
        <button type="submit" className="btn btn-primary">Apply filters</button>
        <Link href={path} className="btn btn-light">Reset</Link>
      </div>
    </form>
  );
}
