import DealerForm from '@/components/forms/DealerForm';
import PasswordForm from '@/components/forms/PasswordForm';
import TestimonialsManager from '@/components/admin/TestimonialsManager';
import { requireDealer } from '@/lib/database/session';

const SECTIONS = [
  {
    title: 'Website branding',
    fields: [
      { name: 'accent_color', label: 'Accent colour', type: 'color', required: true },
      { name: 'tagline', label: 'Homepage tagline', max: 160 },
      { name: 'hero_image_url', label: 'Homepage banner image', type: 'image' },
    ],
  },
  {
    title: 'Website content',
    fields: [
      { name: 'about', label: 'About section', type: 'textarea', max: 4000 },
      { name: 'why_choose_us', label: '“Why choose us” points', type: 'textarea', max: 1000, hint: 'One point per line' },
    ],
  },
];

export default async function SettingsPage() {
  const session = await requireDealer();
  if (!session) return null;
  const { supabase, dealer } = session;
  const { data, error } = await supabase.from('testimonials').select('*')
    .eq('dealer_id', dealer.id).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (
    <>
      <div className="page-head"><h1>Website settings</h1></div>
      <p className="muted">Your website address: <a href={`/dealer/${dealer.slug}`} target="_blank" rel="noopener noreferrer">/dealer/{dealer.slug}</a></p>
      <DealerForm dealer={dealer} sections={SECTIONS} />
      <TestimonialsManager initial={data} />
      <section className="panel">
        <h2>Change password</h2>
        <PasswordForm />
      </section>
    </>
  );
}
