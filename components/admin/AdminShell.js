'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/shared/Icon';
import SignOutButton from './SignOutButton';

const LINKS = [
  ['/admin/dashboard', 'Dashboard', 'grid'],
  ['/admin/properties', 'Properties', 'list'],
  ['/admin/properties/add', 'Add property', 'plus'],
  ['/admin/enquiries', 'Enquiries', 'inbox'],
  ['/admin/profile', 'Profile', 'user'],
  ['/admin/settings', 'Settings', 'settings'],
];

export default function AdminShell({ dealer, children }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isActive = (href) => pathname === href
    || (href === '/admin/properties' && /^\/admin\/properties\/(edit|preview)\//.test(pathname));

  return (
    <div className="admin">
      <header className="admin-top">
        <button type="button" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" size={24} /></button>
        <strong>{dealer.name}</strong>
      </header>
      {open && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          {dealer.logo ? <img src={dealer.logo} alt="" className="brand-logo" /> : <span className="brand-mark">{dealer.name[0]}</span>}
          <span>{dealer.name}</span>
        </div>
        <nav>
          {LINKS.map(([href, label, icon]) => (
            <Link key={href} href={href} className={isActive(href) ? 'active' : ''} onClick={() => setOpen(false)}>
              <Icon name={icon} /> {label}
            </Link>
          ))}
          <a href={`/dealer/${dealer.slug}`} target="_blank" rel="noopener noreferrer"><Icon name="external" /> View website</a>
          <SignOutButton className="sidebar-button" />
        </nav>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
