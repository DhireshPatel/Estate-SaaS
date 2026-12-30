'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/shared/Icon';

export default function PublicNav({ name, logo, slug }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const base = `/dealer/${slug}`;
  const links = [
    ['Home', base],
    ['Properties', `${base}/properties`],
    ['About Us', `${base}#about`],
    ['Contact', `${base}#contact`],
  ];

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href={base} className="brand" onClick={() => setOpen(false)}>
          {logo ? <img src={logo} alt="" className="brand-logo" /> : <span className="brand-mark">{name[0]}</span>}
          <span>{name}</span>
        </Link>
        <button type="button" className="nav-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={24} />
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          {links.map(([label, href]) => (
            <Link key={label} href={href} className={pathname === href ? 'active' : ''} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
