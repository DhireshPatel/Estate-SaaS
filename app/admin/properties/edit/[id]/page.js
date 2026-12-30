import PropertyForm from '@/components/forms/PropertyForm';
import { getOwnProperty } from '@/lib/database/owned';

export default async function EditPropertyPage({ params }) {
  const result = await getOwnProperty((await params).id);
  if (!result) return null;
  return <PropertyForm key={result.property.id} property={result.property} />;
}
