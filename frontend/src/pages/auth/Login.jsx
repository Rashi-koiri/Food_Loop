import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DemoBanner from '../../components/common/DemoBanner';
import Modal from '../../components/common/Modal';
import AmbientGlow from '../../components/backgrounds/AmbientGlow';
import BotanicalPattern from '../../components/backgrounds/BotanicalPattern';
import { FOODLOOP_IMAGES } from '../../assets/images';
import { DEMO_ACCOUNTS } from '../../data/mockUsers';
import { USE_MOCK_API } from '../../services/api';
import { validateLoginForm } from '../../utils/validators';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const { login, getDashboardPathForRole } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email: form.email, password: form.password });
      addToast(
        USE_MOCK_API
          ? `Welcome back, ${user.name}! Signed in (demo mode).`
          : `Welcome back, ${user.name}!`,
        'success'
      );
      const fallback = getDashboardPathForRole(user.role);
      const from = location.state?.from?.pathname;
      navigate(from && from !== '/login' ? from : fallback, { replace: true });
    } catch (err) {
      setApiError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (email) => {
    setForm((prev) => ({ ...prev, email, password: 'demo-password-123' }));
    setErrors({});
    setApiError('');
  };

  return (
    <div className="min-h-screen bg-[#F7F5EC] lg:grid lg:grid-cols-12">
      {/* Left Brand & Photo Panel */}
      <div className="relative hidden overflow-hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between bg-[#103B2B] p-12 text-white">
        <img
          src={FOODLOOP_IMAGES.authHarvestHands}
          alt="Fresh leafy greens and produce in a wooden crate"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 59, 43, 0.72) 0%, rgba(16, 59, 43, 0.58) 50%, rgba(16, 59, 43, 0.88) 100%)',
          }}
        />
        <AmbientGlow variant="forest" />
        <BotanicalPattern variant="leaves" tone="light" />
        <div className="relative z-10">
          <Logo light size="lg" />
        </div>
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8ABF69]">
            Give Food a Second Life
          </p>
          <h1 className="text-4xl font-extrabold leading-tight text-white">
            Every rescued meal strengthens a neighborhood.
          </h1>
          <p className="text-sm leading-relaxed text-[#d7e6da]">
            Sign in to coordinate surplus food listings, discover nearby donations, and track
            community impact.
          </p>
        </div>
        <p className="relative z-10 text-xs text-[#b8cbbd]">
          {USE_MOCK_API
            ? 'Frontend Demo · Mock authentication only. No passwords are stored.'
            : 'Secured with JWT & Argon2 · Connected to FoodLoop API.'}
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <Logo />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-[#103B2B] sm:text-3xl">Welcome back</h2>
            <p className="mt-1.5 text-sm text-[#78847B]">
              Sign in to access your Donor, NGO, or Admin workspace.
            </p>
          </div>

          <DemoBanner
            compact
            message="Mock auth active: pick a demo account below or enter any email and 6+ character password. Passwords are never saved to localStorage."
          />

          {USE_MOCK_API && (
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => fillDemoAccount(acct.email)}
                  className="rounded-full border border-[#d6e2d3] bg-white px-3 py-1.5 text-xs font-semibold text-[#164B35] transition-colors hover:bg-[#EAF2E8]"
                >
                  Use {acct.label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="fl-card space-y-4 p-6">
            {apiError && (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
              >
                {apiError}
              </div>
            )}

            <Input
              label="Email address"
              name="email"
              type="email"
              required
              icon={Mail}
              placeholder="donor@foodloop.demo"
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                setErrors((p) => ({ ...p, email: '' }));
              }}
              error={errors.email}
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              icon={Lock}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => {
                setForm((p) => ({ ...p, password: e.target.value }));
                setErrors((p) => ({ ...p, password: '' }));
              }}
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

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-[#4E5C53] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.remember}
                  onChange={(e) => setForm((p) => ({ ...p, remember: e.target.checked }))}
                  className="h-4 w-4 rounded border-[#cbd5cb] text-[#164B35] focus:ring-[#164B35]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-semibold text-[#164B35] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" fullWidth size="lg" loading={submitting}>
              Login
            </Button>
          </form>

          <p className="text-center text-sm text-[#5A675E]">
            Don’t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#164B35] hover:underline">
              Create a FoodLoop account
            </Link>
          </p>
        </div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        subtitle="Demo UI — no emails are sent in local mode."
      >
        <div className="space-y-4">
          <Input
            label="Registered email"
            type="email"
            placeholder="you@organization.org"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setForgotOpen(false);
                addToast('Password reset flow is simulated in demo mode.', 'info');
                setForgotEmail('');
              }}
            >
              Send Reset Link (Demo)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
