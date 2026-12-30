import { notFound } from 'next/navigation';
import PublicNav from '@/components/public/PublicNav';
import Footer from '@/components/public/Footer';
import Icon from '@/components/shared/Icon';
import { SetupNotice } from '@/components/shared/Feedback';
import { getDealer } from '@/lib/database/public';
import { isConfigured } from '@/lib/supabase/config';
import { whatsappLink } from '@/lib/helpers/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  if (!isConfigured) return {};
  const dealer = await getDealer((await params).slug);
  if (!dealer) return { title: 'Not found' };
  return {
    title: { default: dealer.business_name, template: `%s | ${dealer.business_name}` },
    description: dealer.description || `Properties from ${dealer.business_name}`,
  };
}

export default async function DealerLayout({ children, params }) {
  if (!isConfigured) return <SetupNotice />;
  const dealer = await getDealer((await params).slug);
  if (!dealer) notFound();
  const chat = whatsappLink(dealer.whatsapp_number || dealer.phone, `Hello ${dealer.business_name}, I would like to know about your properties.`);

  return (
    <div className="site" style={{ '--accent': dealer.accent_color }}>
      <PublicNav name={dealer.business_name} logo={dealer.logo_url} slug={dealer.slug} />
      <main>{children}</main>
      <Footer dealer={dealer} />
      {chat && (
        <a className="fab" href={chat} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
          <Icon name="chat" size={26} />
        </a>
      )}
    </div>
  );
}
