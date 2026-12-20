import { useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export default function DonorSettings() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    organizationName: user?.organizationName || '',
    address: user?.address || '',
  });
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    claimSms: true,
    weeklyDigest: true,
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    addToast('Profile preferences updated in local demo session.', 'success');
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (!passwords.current || passwords.next.length < 8 || passwords.next !== passwords.confirm) {
      addToast('Enter current password and matching 8+ character new passwords.', 'error');
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    addToast('Password update simulated (no credentials stored in frontend).', 'info');
  };

  return (
    <DashboardLayout
      role="donor"
      title="Donor Settings"
      breadcrumbs={[{ label: 'Donor Portal', to: '/donor/dashboard' }, { label: 'Settings' }]}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <DemoBanner compact message="Settings changes are simulated locally. Real credentials are never saved in browser storage." />

        <form onSubmit={handleSaveProfile} className="fl-card space-y-4 p-6">
          <h2 className="text-base font-bold text-[#103B2B]">Profile & Contact Information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Email address"
              type="email"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              label="Phone number"
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
            />
            <Input
              label="Kitchen / Organization"
              value={profile.organizationName}
              onChange={(e) => setProfile((p) => ({ ...p, organizationName: e.target.value }))}
            />
            <div className="sm:col-span-2">
              <Input
                label="Default pickup address"
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit">Save Profile (Demo)</Button>
          </div>
        </form>

        <div className="fl-card space-y-3 p-6">
          <h2 className="text-base font-bold text-[#103B2B]">Notification Preferences</h2>
          {[
            { key: 'emailAlerts', label: 'Email alerts when an NGO claims a donation' },
            { key: 'claimSms', label: 'SMS reminder 30 minutes before pickup window' },
            { key: 'weeklyDigest', label: 'Weekly community impact summary' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-[#E5EAE3] px-4 py-3 text-sm cursor-pointer">
              <span className="text-[#202B25]">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => {
                  setPrefs((p) => ({ ...p, [item.key]: e.target.checked }));
                  addToast('Notification preference updated (demo).', 'info');
                }}
                className="h-4 w-4 rounded border-[#cbd5cb] text-[#164B35]"
              />
            </label>
          ))}
        </div>

        <form onSubmit={handlePasswordChange} className="fl-card space-y-4 p-6">
          <h2 className="text-base font-bold text-[#103B2B]">Change Password (Demo UI)</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Current password"
              type="password"
              value={passwords.current}
              onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
            />
            <Input
              label="New password"
              type="password"
              value={passwords.next}
              onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
            />
            <Input
              label="Confirm new"
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="outline">
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
