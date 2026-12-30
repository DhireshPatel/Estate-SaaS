'use client';

import { useState } from 'react';
import Icon from '@/components/shared/Icon';
import { PROPERTY_TYPES } from '@/lib/helpers/constants';

const TABS = [
  ['Buy', 'purpose', 'sale'],
  ['Rent', 'purpose', 'rent'],
  ['Commercial', 'category', 'commercial'],
];

export default function SearchBar({ slug }) {
  const [tab, setTab] = useState(0);
  const [, key, value] = TABS[tab];

  return (
    <div className="search">
      <div className="search-tabs">
        {TABS.map(([label], i) => (
          <button type="button" key={label} className={i === tab ? 'active' : ''} aria-pressed={i === tab} onClick={() => setTab(i)}>
            {label}
          </button>
        ))}
      </div>
      <form action={`/dealer/${slug}/properties`} className="search-form">
        <input type="hidden" name={key} value={value} />
        <input name="location" placeholder="City, locality or keyword" aria-label="Location" maxLength={60} />
        <select name="type" aria-label="Property type" defaultValue="">
          <option value="">All property types</option>
          {Object.entries(PROPERTY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="submit" className="btn btn-primary"><Icon name="search" /> Search</button>
      </form>
    </div>
  );
}
