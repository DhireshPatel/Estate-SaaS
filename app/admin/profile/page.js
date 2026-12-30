import DealerForm from '@/components/forms/DealerForm';
import { requireDealer } from '@/lib/database/session';

const SECTIONS = [
  {
    title: 'Business',
    fields: [
      { name: 'business_name', label: 'Business name', required: true, max: 100 },
      { name: 'description', label: 'Short business description', type: 'textarea', max: 600 },
      { name: 'logo_url', label: 'Logo', type: 'image' },
      { name: 'profile_image_url', label: 'Profile image', type: 'image' },
    ],
  },
  {
    title: 'Contact',
    fields: [
      { name: 'phone', label: 'Phone number', type: 'tel', max: 20 },
      { name: 'whatsapp_number', label: 'WhatsApp number', type: 'tel', max: 20, hint: 'Include the country code, e.g. 9198XXXXXXXX' },
      { name: 'email', label: 'Public email', type: 'email', max: 120 },
      { name: 'address', label: 'Office address', max: 300 },
      { name: 'city', label: 'City', max: 80 },
      { name: 'state', label: 'State', max: 80 },
    ],
  },
  {
    title: 'Social media',
    fields: [
      { name: 'facebook_url', label: 'Facebook link', type: 'url' },
      { name: 'instagram_url', label: 'Instagram link', type: 'url' },
      { name: 'youtube_url', label: 'YouTube link', type: 'url' },
      { name: 'linkedin_url', label: 'LinkedIn link', type: 'url' },
    ],
  },
];

export default async function ProfilePage() {
  const session = await requireDealer();
  if (!session) return null;
  return (
    <>
      <div className="page-head"><h1>Business profile</h1></div>
      <DealerForm dealer={session.dealer} sections={SECTIONS} />
    </>
  );
}
