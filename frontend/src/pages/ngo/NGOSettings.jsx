import { useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export default function NGOSettings() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    organizationName: user?.organizationName || '',
    registrationId: user?.registrationId || 'NGO-KA-2021-4892',
    address: user?.address || '',
  });
  const [prefs, setPrefs] = useState({
    nearbyAlerts: true,
    expiryUrgent: true,
    monthlyImpactPdf: true,
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    addToast('NGO organization settings updated in local demo session.', 'success');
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
      role="ngo"
      title="NGO Settings"
      breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'Settings' }]}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <DemoBanner compact message="Settings changes are simulated locally. Real credentials are never saved in browser storage." />

        <form onSubmit={handleSaveProfile} className="fl-card space-y-4 p-6">
          <h2 className="text-base font-bold text-[#103B2B]">Organization & Coordinator Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Organization name"
              value={profile.organizationName}
              onChange={(e) => setProfile((p) => ({ ...p, organizationName: e.target.value }))}
            />
            <Input
              label="NGO Registration Number"
              value={profile.registrationId}
              onChange={(e) => setProfile((p) => ({ ...p, registrationId: e.target.value }))}
            />
            <Input
              label="Coordinator name"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Contact email"
              type="email"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              label="Contact phone"
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
            />
            <div className="sm:col-span-2">
              <Input
                label="Shelter / Dispatch Address"
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit">Save Organization Details</Button>
          </div>
        </form>

        <div className="fl-card space-y-3 p-6">
          <h2 className="text-base font-bold text-[#103B2B]">Dispatch & Alert Preferences</h2>
          {[
            { key: 'nearbyAlerts', label: 'Instant alerts for new surplus food within 5 km' },
            { key: 'expiryUrgent', label: 'Priority notification for items expiring within 3 hours' },
            { key: 'monthlyImpactPdf', label: 'Monthly impact summary report notification' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-[#E5EAE3] px-4 py-3 text-sm cursor-pointer">
              <span className="text-[#202B25]">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => {
                  setPrefs((p) => ({ ...p, [item.key]: e.target.checked }));
                  addToast('Preference updated (demo).', 'info');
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
