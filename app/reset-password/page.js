import AuthCard from '@/components/forms/AuthCard';
import PasswordForm from '@/components/forms/PasswordForm';

export const metadata = { title: 'Set a new password' };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Set a new password" subtitle="Use at least 8 characters">
      <PasswordForm redirectTo="/admin/dashboard" />
    </AuthCard>
  );
}
