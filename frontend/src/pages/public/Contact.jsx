import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DemoBanner from '../../components/common/DemoBanner';
import SmartImage from '../../components/common/SmartImage';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import { FOODLOOP_IMAGES } from '../../assets/images';
import { isValidEmail } from '../../utils/validators';
import { useToast } from '../../hooks/useToast';

const FAQS = [
  {
    q: 'How do I test the Donor or NGO dashboards?',
    a: 'Visit the Login page and click any of the quick demo account buttons (Donor, NGO, or Admin) to explore the full workspace.',
  },
  {
    q: 'Are messages sent from this contact form saved to a server?',
    a: 'No. During Phase 2 frontend development, this form uses mock submission feedback until the FastAPI backend is connected.',
  },
  {
    q: 'Can NGOs and Donors register separately?',
    a: 'Yes. The Registration page lets you choose Food Donor or NGO and adapts the form fields accordingly.',
  },
];

export default function Contact() {
  const { addToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = (key, val) => {
    setForm((p) => ({ ...p, [key]: val }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Please enter your name.';
    if (!form.email.trim() || !isValidEmail(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.subject.trim()) nextErrors.subject = 'Please enter a subject.';
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Message must be at least 10 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      addToast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 550));
    setSubmitting(false);
    setSubmitted(true);
    addToast('Inquiry submitted in local demo mode.', 'success');
  };

  return (
    <NatureBackground variant="cream-warm" pattern="leaves" className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Contact Hero */}
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex rounded-full bg-[#EAF2E8] px-3.5 py-1 text-xs font-semibold text-[#164B35]">
            Let&apos;s Make Every Meal Matter
          </span>
          <h1 className="text-3xl font-extrabold text-[#103B2B] sm:text-5xl">
            Let&apos;s connect
          </h1>
          <p className="text-sm leading-relaxed text-[#4E5C53] sm:text-base">
            Have questions about onboarding as a donor, verifying an NGO, or exploring the
            FoodLoop prototype? Send us a message below.
          </p>
        </div>

        <DemoBanner
          compact
          message="This contact form uses mock submission feedback until the FastAPI backend is connected. Contact details shown are neutral placeholders."
        />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Floating Glass Contact Form */}
          <div className="fl-glass-card rounded-2xl p-6 sm:p-8 lg:col-span-7">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF2E8] text-[#164B35]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-extrabold text-[#103B2B]">Message Received (Demo)</h2>
                <p className="mx-auto max-w-md text-sm text-[#5A675E]">
                  Thank you, <strong>{form.name}</strong>. Your inquiry regarding{' '}
                  <em>{form.subject}</em> has been simulated locally.
                </p>
                <div className="pt-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setForm({ name: '', email: '', subject: '', message: '' });
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h2 className="text-lg font-bold text-[#103B2B]">Send a Message</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Name"
                    name="name"
                    required
                    placeholder="Your full name"
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    error={errors.name}
                  />
                  <Input
                    label="Email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@example.org"
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    error={errors.email}
                  />
                </div>
                <Input
                  label="Subject"
                  name="subject"
                  required
                  placeholder="How can we help?"
                  value={form.subject}
                  onChange={(e) => update('subject', e.target.value)}
                  error={errors.subject}
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="contact-message" className="text-sm font-medium text-[#202B25]">
                    Message <span className="text-[#B91C1C]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    placeholder="Share details about your kitchen, NGO, or question..."
                    value={form.message}
                    onChange={(e) => update('message', e.target.value)}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#202B25] placeholder:text-[#98A39B] focus:outline-none ${
                      errors.message ? 'border-[#DC2626]' : 'border-[#E5EAE3] focus:border-[#164B35]'
                    }`}
                  />
                  {errors.message && (
                    <p className="text-xs text-[#B91C1C]" role="alert">
                      {errors.message}
                    </p>
                  )}
                </div>
                <Button type="submit" size="lg" icon={Send} loading={submitting}>
                  Send Message (Demo)
                </Button>
              </form>
            )}
          </div>

          {/* Contact Placeholders, Visual & FAQ */}
          <div className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E5EAE3] bg-white p-1.5 shadow-sm">
              <SmartImage
                src={FOODLOOP_IMAGES.donorPreparedMeals}
                alt="Freshly prepared food ready for community outreach"
                className="h-44 w-full rounded-xl"
              />
            </div>
            <div className="fl-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#103B2B]">Contact Placeholders</h2>
              <ul className="space-y-3 text-sm text-[#4E5C53]">
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7650]" />
                  <span>FoodLoop Demo Hub · Office Address Placeholder</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#2E7650]" />
                  <span>contact@foodloop.example</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#2E7650]" />
                  <span>+91 00000 00000 (Placeholder)</span>
                </li>
              </ul>
            </div>

            <div className="fl-card p-6 space-y-3">
              <h2 className="text-base font-bold text-[#103B2B]">Quick FAQ</h2>
              <div className="space-y-3">
                {FAQS.map((faq) => (
                  <div key={faq.q} className="border-b border-[#E5EAE3] pb-3 last:border-0 last:pb-0">
                    <p className="text-xs font-bold text-[#103B2B]">{faq.q}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A675E]">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </NatureBackground>
  );
}
