import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CheckCircle2, Eye, ImagePlus, Save, Trash2, UploadCloud } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import LocationPicker from '../../components/map/LocationPicker';
import { FOOD_CATEGORIES, QUANTITY_UNITS } from '../../data/mockDonations';
import { WEST_BENGAL_DEFAULT_CENTER } from '../../utils/mapUtils';
import { createDonation } from '../../services/donationService';
import { isValidPhone } from '../../utils/validators';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

const STEPS = [
  'Food Information',
  'Safety & Availability',
  'Images',
  'Pickup Details',
  'Review & Publish',
];

const STORAGE_OPTIONS = [
  'Hot / Insulated Container',
  'Room Temperature (Dry)',
  'Refrigerated (0–4°C)',
  'Frozen (-18°C)',
];

const AREA_PRESETS = [
  { label: 'Indiranagar', coords: [12.9716, 77.6412] },
  { label: 'Koramangala', coords: [12.9352, 77.6245] },
  { label: 'MG Road', coords: [12.9756, 77.6066] },
  { label: 'HSR Layout', coords: [12.9121, 77.6446] },
  { label: 'Malleshwaram', coords: [13.0031, 77.5643] },
  { label: 'Jayanagar', coords: [12.925, 77.5938] },
];

export default function AddDonation() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdDonation, setCreatedDonation] = useState(null);
  const [errors, setErrors] = useState({});

  const [values, setValues] = useState({
    foodName: '',
    category: 'Cooked Meals',
    description: '',
    quantity: '',
    unit: 'kg',
    dietaryType: 'veg',
    preparedDate: '',
    bestBeforeDate: '',
    bestBeforeTime: '',
    storageCondition: STORAGE_OPTIONS[0],
    allergens: '',
    handlingInstructions: '',
    imagePreview: '',
    imageFileName: '',
    pickupAddress: user?.address || '',
    area: user?.area || 'Park Street, Kolkata',
    coordinates: user?.coordinates || WEST_BENGAL_DEFAULT_CENTER,
    contactPerson: user?.name || '',
    contactPhone: user?.phone || '',
    availablePickupTime: 'Today, 6:00 PM – 8:30 PM',
  });

  const update = (key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const processImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Please upload a valid PNG, JPG, or WEBP image.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image size must be under 5 MB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update('imagePreview', reader.result);
      update('imageFileName', file.name);
      setErrors((prev) => ({ ...prev, image: '' }));
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};
    if (targetStep === 0) {
      if (!values.foodName.trim()) nextErrors.foodName = 'Food name is required.';
      if (!values.description.trim() || values.description.trim().length < 10) {
        nextErrors.description = 'Add a short description (at least 10 characters).';
      }
      if (!values.quantity || Number(values.quantity) <= 0) {
        nextErrors.quantity = 'Enter a valid positive quantity.';
      }
      if (!values.preparedDate) nextErrors.preparedDate = 'Preparation date is required.';
    }
    if (targetStep === 1) {
      if (!values.bestBeforeDate) nextErrors.bestBeforeDate = 'Best-before date is required.';
      if (!values.bestBeforeTime) nextErrors.bestBeforeTime = 'Best-before time is required.';
    }
    if (targetStep === 3) {
      if (!values.pickupAddress.trim() || values.pickupAddress.trim().length < 8) {
        nextErrors.pickupAddress = 'Enter a complete pickup address.';
      }
      if (!values.contactPerson.trim()) nextErrors.contactPerson = 'Contact person is required.';
      if (!values.contactPhone.trim() || !isValidPhone(values.contactPhone)) {
        nextErrors.contactPhone = 'Enter a valid 10-digit phone number.';
      }
      if (!values.availablePickupTime.trim()) {
        nextErrors.availablePickupTime = 'Specify available pickup time.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSaveDraft = () => {
    addToast('Donation draft saved locally in your current session (demo).', 'info');
  };

  const handlePublish = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(3)) {
      addToast('Please complete all required fields before publishing.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const bestBeforeIso = `${values.bestBeforeDate}T${values.bestBeforeTime}:00`;
      const preparedIso = `${values.preparedDate}T12:00:00`;

      const res = await createDonation(
        {
          foodName: values.foodName,
          category: values.category,
          description: values.description,
          quantity: values.quantity,
          unit: values.unit,
          dietaryType: values.dietaryType,
          preparedAt: preparedIso,
          bestBefore: bestBeforeIso,
          pickupAddress: values.pickupAddress,
          area: values.area,
          coordinates: values.coordinates,
          contactPerson: values.contactPerson,
          contactPhone: values.contactPhone,
          specialInstructions: [
            `Storage: ${values.storageCondition}`,
            values.allergens ? `Allergens: ${values.allergens}` : null,
            values.handlingInstructions || null,
            `Pickup window: ${values.availablePickupTime}`,
          ]
            .filter(Boolean)
            .join(' · '),
          imagePreview: values.imagePreview,
        },
        user
      );
      setCreatedDonation(res.data);
      addToast('Demo donation published to your local session!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not publish donation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      role="donor"
      title="Add Food Donation"
      breadcrumbs={[
        { label: 'Donor Portal', to: '/donor/dashboard' },
        { label: 'Add Donation' },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <DemoBanner message="Submitting this form adds the donation to your local in-browser demo store. No data is published to a live backend." />

        {createdDonation ? (
          <div className="fl-card p-8 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF2E8] text-[#164B35]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-[#103B2B]">
              Demo Donation Published!
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5A675E]">
              <strong>{createdDonation.foodName}</strong> ({createdDonation.quantity}{' '}
              {createdDonation.unit}) is now visible in My Donations, Tracking, and Discover Food
              under ID <span className="font-semibold text-[#164B35]">{createdDonation.id}</span>.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button onClick={() => navigate('/donor/donations')}>View My Donations</Button>
              <Button variant="outline" onClick={() => navigate('/donor/tracking')}>
                Track Donation
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setCreatedDonation(null);
                  setStep(0);
                }}
              >
                Add Another
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Progress Indicator */}
            <div className="fl-card p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {STEPS.map((label, idx) => {
                  const done = idx < step;
                  const active = idx === step;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => idx <= step && setStep(idx)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#164B35] text-white'
                          : done
                            ? 'bg-[#EAF2E8] text-[#164B35]'
                            : 'bg-[#F4F6F1] text-[#78847B]'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          active
                            ? 'bg-white text-[#164B35]'
                            : done
                              ? 'bg-[#164B35] text-white'
                              : 'bg-white text-[#78847B]'
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step Panels */}
            <div className="fl-card p-6 sm:p-8 space-y-6">
              {step === 0 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-[#103B2B]">1. Food Information</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Food name"
                      required
                      placeholder="e.g., Steamed Rice & Vegetable Curry"
                      value={values.foodName}
                      onChange={(e) => update('foodName', e.target.value)}
                      error={errors.foodName}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="category" className="text-sm font-medium text-[#202B25]">
                        Food category <span className="text-[#B91C1C]">*</span>
                      </label>
                      <select
                        id="category"
                        value={values.category}
                        onChange={(e) => update('category', e.target.value)}
                        className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
                      >
                        {FOOD_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <label htmlFor="desc" className="text-sm font-medium text-[#202B25]">
                        Description <span className="text-[#B91C1C]">*</span>
                      </label>
                      <textarea
                        id="desc"
                        rows={3}
                        placeholder="Describe dishes, packaging, and serving notes..."
                        value={values.description}
                        onChange={(e) => update('description', e.target.value)}
                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none ${
                          errors.description ? 'border-[#DC2626]' : 'border-[#E5EAE3] focus:border-[#164B35]'
                        }`}
                      />
                      {errors.description && <p className="text-xs text-[#B91C1C]">{errors.description}</p>}
                    </div>
                    <Input
                      label="Food quantity"
                      type="number"
                      min="1"
                      step="0.5"
                      required
                      placeholder="e.g., 25"
                      value={values.quantity}
                      onChange={(e) => update('quantity', e.target.value)}
                      error={errors.quantity}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="unit" className="text-sm font-medium text-[#202B25]">
                        Quantity unit <span className="text-[#B91C1C]">*</span>
                      </label>
                      <select
                        id="unit"
                        value={values.unit}
                        onChange={(e) => update('unit', e.target.value)}
                        className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm focus:border-[#164B35] focus:outline-none"
                      >
                        {QUANTITY_UNITS.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Food preparation date"
                      type="date"
                      required
                      value={values.preparedDate}
                      onChange={(e) => update('preparedDate', e.target.value)}
                      error={errors.preparedDate}
                    />
                    <div>
                      <p className="mb-1.5 text-sm font-medium text-[#202B25]">Dietary type</p>
                      <div className="flex gap-2.5">
                        {[
                          { value: 'veg', label: 'Vegetarian' },
                          { value: 'non-veg', label: 'Non-Vegetarian' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => update('dietaryType', opt.value)}
                            className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                              values.dietaryType === opt.value
                                ? 'border-[#164B35] bg-[#EAF2E8] text-[#164B35]'
                                : 'border-[#E5EAE3] bg-white text-[#5A675E]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-[#103B2B]">2. Food Safety & Availability</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Best-before date"
                      type="date"
                      required
                      value={values.bestBeforeDate}
                      onChange={(e) => update('bestBeforeDate', e.target.value)}
                      error={errors.bestBeforeDate}
                    />
                    <Input
                      label="Best-before time"
                      type="time"
                      required
                      value={values.bestBeforeTime}
                      onChange={(e) => update('bestBeforeTime', e.target.value)}
                      error={errors.bestBeforeTime}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="storage" className="text-sm font-medium text-[#202B25]">
                        Storage conditions
                      </label>
                      <select
                        id="storage"
                        value={values.storageCondition}
                        onChange={(e) => update('storageCondition', e.target.value)}
                        className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm focus:border-[#164B35] focus:outline-none"
                      >
                        {STORAGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Allergen information"
                      placeholder="e.g., Contains dairy, nuts, gluten (or None)"
                      value={values.allergens}
                      onChange={(e) => update('allergens', e.target.value)}
                    />
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <label htmlFor="handling" className="text-sm font-medium text-[#202B25]">
                        Special food handling instructions
                      </label>
                      <textarea
                        id="handling"
                        rows={3}
                        placeholder="e.g., Keep upright, bring insulated boxes, serve warm within 2 hours..."
                        value={values.handlingInstructions}
                        onChange={(e) => update('handlingInstructions', e.target.value)}
                        className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm focus:border-[#164B35] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-[#103B2B]">3. Food Images</h2>
                  <p className="text-xs text-[#78847B]">
                    Drag and drop a photo or browse your device. Validated locally (max 5 MB).
                  </p>
                  {values.imagePreview ? (
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                      <img
                        src={values.imagePreview}
                        alt="Uploaded food preview"
                        className="h-40 w-60 rounded-2xl border border-[#E5EAE3] object-cover"
                      />
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-[#202B25]">{values.imageFileName}</p>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Trash2}
                          onClick={() => {
                            update('imagePreview', '');
                            update('imageFileName', '');
                          }}
                        >
                          Remove image
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        processImageFile(e.dataTransfer.files?.[0]);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                        dragOver
                          ? 'border-[#164B35] bg-[#EAF2E8]'
                          : 'border-[#cdd8ca] bg-[#F7F5EC]/60 hover:border-[#164B35]'
                      }`}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF2E8] text-[#164B35]">
                        <UploadCloud className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#103B2B]">
                        Drag & drop food photo here, or click to browse
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#78847B]">
                        <ImagePlus className="h-3.5 w-3.5" /> PNG, JPG, WEBP up to 5 MB
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => processImageFile(e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {errors.image && <p className="text-xs text-[#B91C1C]">{errors.image}</p>}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-[#103B2B]">4. Pickup Details &amp; Map Location</h2>
                  <LocationPicker
                    coordinates={values.coordinates}
                    address={values.pickupAddress}
                    onChangeLocation={({ coordinates, address, area }) => {
                      update('coordinates', coordinates);
                      update('pickupAddress', address);
                      update('area', area);
                    }}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Input
                        label="Pickup address"
                        required
                        placeholder="Street address, landmark, city, pincode"
                        value={values.pickupAddress}
                        onChange={(e) => update('pickupAddress', e.target.value)}
                        error={errors.pickupAddress}
                      />
                    </div>
                    <Input
                      label="Neighborhood / Locality"
                      value={values.area}
                      onChange={(e) => update('area', e.target.value)}
                    />
                    <Input
                      label="Available pickup time"
                      required
                      placeholder="e.g., Today, 6:00 PM – 8:30 PM"
                      value={values.availablePickupTime}
                      onChange={(e) => update('availablePickupTime', e.target.value)}
                      error={errors.availablePickupTime}
                    />
                    <Input
                      label="Contact person"
                      required
                      value={values.contactPerson}
                      onChange={(e) => update('contactPerson', e.target.value)}
                      error={errors.contactPerson}
                    />
                    <Input
                      label="Contact number"
                      required
                      value={values.contactPhone}
                      onChange={(e) => update('contactPhone', e.target.value)}
                      error={errors.contactPhone}
                    />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#103B2B]">5. Review Summary</h2>
                    <StatusBadge status={values.dietaryType} />
                  </div>
                  <div className="grid gap-4 rounded-2xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-5 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-[#78847B]">Food Item</p>
                      <p className="font-bold text-[#103B2B]">{values.foodName || '—'}</p>
                      <p className="text-xs text-[#5A675E]">{values.category}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#78847B]">Quantity</p>
                      <p className="font-bold text-[#103B2B]">{values.quantity} {values.unit}</p>
                      <p className="text-xs text-[#5A675E]">Prepared: {values.preparedDate || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#78847B]">Safety & Storage</p>
                      <p className="font-semibold text-[#202B25]">{values.storageCondition}</p>
                      <p className="text-xs text-[#5A675E]">
                        Best before: {values.bestBeforeDate} {values.bestBeforeTime}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#78847B]">Pickup</p>
                      <p className="font-semibold text-[#202B25]">{values.area} · {values.availablePickupTime}</p>
                      <p className="text-xs text-[#5A675E]">{values.contactPerson} ({values.contactPhone})</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs text-[#78847B]">Address &amp; Coordinates</p>
                      <p className="text-xs font-medium text-[#202B25]">{values.pickupAddress}</p>
                      {Array.isArray(values.coordinates) && (
                        <p className="mt-0.5 text-[11px] text-[#78847B]">
                          Pin: {Number(values.coordinates[0]).toFixed(5)}, {Number(values.coordinates[1]).toFixed(5)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE3] pt-5">
                <div className="flex gap-2">
                  {step > 0 && (
                    <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                      Back
                    </Button>
                  )}
                  <Button variant="ghost" icon={Save} onClick={handleSaveDraft}>
                    Save Draft
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Button variant="secondary" icon={Eye} onClick={() => setPreviewOpen(true)}>
                    Preview
                  </Button>
                  {step < STEPS.length - 1 ? (
                    <Button onClick={goNext}>Continue</Button>
                  ) : (
                    <Button loading={submitting} onClick={handlePublish}>
                      Publish Donation (Demo)
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={values.foodName || 'Untitled Donation Preview'}
        subtitle={`${values.category} · ${values.area}`}
      >
        <div className="space-y-3 text-sm">
          {values.imagePreview && (
            <img
              src={values.imagePreview}
              alt="Donation preview"
              className="h-44 w-full rounded-xl object-cover"
            />
          )}
          <p className="text-[#4E5C53]">{values.description || 'No description added yet.'}</p>
          <p className="text-xs text-[#5A675E]">
            <strong>Quantity:</strong> {values.quantity || '—'} {values.unit} ·{' '}
            <strong>Pickup:</strong> {values.availablePickupTime}
          </p>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
