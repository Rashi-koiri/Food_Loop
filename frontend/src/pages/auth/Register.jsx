import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Eye,
  EyeOff,
  FileBadge,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DemoBanner from '../../components/common/DemoBanner';
import { USE_MOCK_API } from '../../services/api';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import { FOODLOOP_IMAGES } from '../../assets/images';
import { validateRegisterForm } from '../../utils/validators';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'ngo' ? 'ngo' : 'donor';

  const [form, setForm] = useState({
    role: initialRole,
    fullName: '',
    email: '',
    phone: '',
    organizationName: '',
    registrationNumber: '',
    organizationAddress: '',
    address: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, getDashboardPathForRole } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const update = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const validationErrors = validateRegisterForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await register(form);
      addToast(
        USE_MOCK_API
          ? 'Demo account created! Welcome to FoodLoop.'
          : 'Account created! Welcome to FoodLoop.',
        'success'
      );
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setApiError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NatureBackground variant="hero-forest" pattern="leaves" className="min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <img
        src={FOODLOOP_IMAGES.heroSurplusCrates}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="relative z-10 mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Logo light />
          <Link to="/login" className="text-sm font-semibold text-[#8ABF69] hover:underline">
            Already registered? Sign in
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Create your FoodLoop account
          </h1>
          <p className="mt-1 text-sm text-[#d7e6da]">
            Join as a surplus food donor or a verified NGO partner.
          </p>
        </div>

        {/* Multi-section Progress Strip */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {['1. Account Type', '2. Organization & Contact', '3. Security & Terms'].map((step) => (
            <div
              key={step}
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-center font-semibold text-[#EAF2E8] backdrop-blur-sm"
            >
              {step}
            </div>
          ))}
        </div>

        <DemoBanner
          compact
          message="Registration creates a local mock session only. Passwords are validated on-screen and never stored."
        />

        <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-white/60 bg-[#FAF9F3]/95 backdrop-blur-md shadow-2xl space-y-6 p-6 sm:p-8 text-[#202B25]">
          {apiError && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-xs font-medium text-[#991B1B]"
            >
              {apiError}
            </div>
          )}

          {/* Section 1: Account Type */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-[#103B2B]">
              1. Select Account Type <span className="text-[#B91C1C]">*</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  id: 'donor',
                  title: 'Food Donor',
                  desc: 'Restaurants, caterers, stores & households',
                  icon: Building2,
                },
                {
                  id: 'ngo',
                  title: 'NGO / Shelter',
                  desc: 'Verified charities & community kitchens',
                  icon: HeartHandshake,
                },
              ].map((option) => {
                const Icon = option.icon;
                const active = form.role === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => update('role', option.id)}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? 'border-[#164B35] bg-[#EAF2E8] ring-1 ring-[#164B35]'
                        : 'border-[#E5EAE3] bg-white hover:bg-[#F7F5EC]'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        active ? 'bg-[#164B35] text-white' : 'bg-[#EAF2E8] text-[#164B35]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#103B2B]">{option.title}</p>
                      <p className="mt-0.5 text-xs text-[#5A675E]">{option.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Personal & Organization Details */}
          <div className="space-y-4 border-t border-[#E5EAE3] pt-5">
            <p className="text-sm font-bold text-[#103B2B]">2. Profile & Organization Details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                name="fullName"
                required
                icon={User}
                placeholder="e.g., Rahul Kulkarni"
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                error={errors.fullName}
              />

              <Input
                label="Email address"
                name="email"
                type="email"
                required
                icon={Mail}
                placeholder="you@example.org"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                error={errors.email}
              />

              <Input
                label="Phone number"
                name="phone"
                required
                icon={Phone}
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                error={errors.phone}
              />

              {form.role === 'ngo' ? (
                <>
                  <Input
                    label="Organization name"
                    name="organizationName"
                    required
                    icon={Building2}
                    placeholder="e.g., Asha Annadaan Foundation"
                    value={form.organizationName}
                    onChange={(e) => update('organizationName', e.target.value)}
                    error={errors.organizationName}
                  />
                  <Input
                    label="Registration number (optional)"
                    name="registrationNumber"
                    icon={FileBadge}
                    placeholder="e.g., NGO-KA-2021-4892"
                    value={form.registrationNumber}
                    onChange={(e) => update('registrationNumber', e.target.value)}
                  />
                  <Input
                    label="Organization address"
                    name="organizationAddress"
                    icon={MapPin}
                    placeholder="Registered NGO office address"
                    value={form.organizationAddress}
                    onChange={(e) => update('organizationAddress', e.target.value)}
                  />
                </>
              ) : (
                <Input
                  label="Kitchen / Organization (optional)"
                  name="organizationName"
                  icon={Building2}
                  placeholder="e.g., Spice Garden Kitchen"
                  value={form.organizationName}
                  onChange={(e) => update('organizationName', e.target.value)}
                />
              )}

              <div className="sm:col-span-2">
                <Input
                  label="Primary Address"
                  name="address"
                  required
                  icon={MapPin}
                  placeholder="Street address, area, city, pincode"
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                  error={errors.address}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Security & Terms */}
          <div className="space-y-4 border-t border-[#E5EAE3] pt-5">
            <p className="text-sm font-bold text-[#103B2B]">3. Security & Terms</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                icon={Lock}
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                error={errors.password}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="rounded-lg p-1 text-[#78847B] hover:text-[#164B35]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <Input
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                icon={Lock}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
                error={errors.confirmPassword}
              />
            </div>

            <div className="space-y-1">
              <label className="flex items-start gap-2.5 text-xs text-[#4E5C53] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={(e) => update('acceptTerms', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#cbd5cb] text-[#164B35] focus:ring-[#164B35]"
                />
                <span>
                  {USE_MOCK_API
                    ? 'I understand this is a frontend prototype using mock data, and I agree to the demo platform Terms of Service.'
                    : 'I agree to the FoodLoop Terms of Service and Privacy Policy.'}
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-[#B91C1C]" role="alert">
                  {errors.acceptTerms}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" fullWidth size="lg" loading={submitting}>
            {USE_MOCK_API ? 'Create Account (Demo)' : 'Create Account'}
          </Button>
        </form>
      </div>
    </NatureBackground>
  );
}
