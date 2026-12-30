import { AREA_UNITS } from './constants';

export function formatPrice(price, period = 'total') {
  const n = Number(price) || 0;
  let text;
  if (n >= 1e7) text = `₹${+(n / 1e7).toFixed(2)} Cr`;
  else if (n >= 1e5) text = `₹${+(n / 1e5).toFixed(2)} Lakh`;
  else text = `₹${n.toLocaleString('en-IN')}`;
  if (period === 'month') return `${text} / month`;
  if (period === 'year') return `${text} / year`;
  return text;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
}

export function formatArea(p) {
  const value = p.built_up_area || p.plot_area || p.carpet_area;
  return value ? `${Number(value).toLocaleString('en-IN')} ${AREA_UNITS[p.area_unit]}` : null;
}

export const locationLine = (p) => [p.locality, p.city].filter(Boolean).join(', ');

// wa.me needs a country code. Plain 10-digit numbers are treated as Indian (+91).
export function whatsappLink(number, message = '') {
  let digits = String(number || '').replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return null;
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function coverImage(property) {
  const images = property.property_images || [];
  return (images.find((i) => i.is_cover) || [...images].sort((a, b) => a.display_order - b.display_order)[0])?.image_url || null;
}
