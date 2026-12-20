import { useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import Input from '../common/Input';
import Button from '../common/Button';
import { FOOD_CATEGORIES, QUANTITY_UNITS } from '../../data/mockDonations';
import { validateDonationForm } from '../../utils/validators';

const AREA_PRESETS = [
  { label: 'Indiranagar', coords: [12.9716, 77.6412] },
  { label: 'Koramangala', coords: [12.9352, 77.6245] },
  { label: 'MG Road', coords: [12.9756, 77.6066] },
  { label: 'HSR Layout', coords: [12.9121, 77.6446] },
  { label: 'Malleshwaram', coords: [13.0031, 77.5643] },
  { label: 'Jayanagar', coords: [12.925, 77.5938] },
];

const INITIAL_STATE = {
  foodName: '',
  category: 'Cooked Meals',
  description: '',
  quantity: '',
  unit: 'kg',
  preparedAt: '',
  bestBefore: '',
  dietaryType: 'veg',
  pickupAddress: '',
  area: 'Indiranagar',
  contactPerson: '',
  contactPhone: '',
  specialInstructions: '',
  imagePreview: '',
  imageFileName: '',
};

export default function DonationForm({ defaultUser, onSubmit, onCancel, submitting = false }) {
  const [values, setValues] = useState({
    ...INITIAL_STATE,
    contactPerson: defaultUser?.name || '',
    contactPhone: defaultUser?.phone || '',
    pickupAddress: defaultUser?.address || '',
  });
  const [errors, setErrors] = useState({});

  const updateField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateField('imagePreview', reader.result);
      updateField('imageFileName', file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateDonationForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const selectedArea = AREA_PRESETS.find((a) => a.label === values.area);
    await onSubmit({
      ...values,
      coordinates: selectedArea?.coords || [12.9716, 77.5946],
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Section 1: Food Details */}
      <section className="fl-card p-5 sm:p-6">
        <div className="mb-5 border-b border-[#E4E9E2] pb-3">
          <h2 className="text-base font-bold text-[#103B2B]">1. Food Information</h2>
          <p className="text-xs text-[#78847B]">Describe the surplus food clearly for nearby NGOs.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Food name"
            name="foodName"
            required
            placeholder="e.g., Steamed Rice & Vegetable Curry"
            value={values.foodName}
            onChange={(e) => updateField('foodName', e.target.value)}
            error={errors.foodName}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="category" className="text-sm font-medium text-[#202B25]">
              Food category <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="category"
              value={values.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none focus:ring-2 focus:ring-[#164B35]/20"
            >
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-xs text-[#B91C1C]">{errors.category}</p>}
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="description" className="text-sm font-medium text-[#202B25]">
              Food description <span className="text-[#B91C1C]">*</span>
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Include contents, packaging type, allergens, and storage condition..."
              value={values.description}
              onChange={(e) => updateField('description', e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#202B25] placeholder:text-[#98A39B] focus:outline-none focus:ring-2 focus:ring-[#164B35]/20 ${
                errors.description ? 'border-[#DC2626]' : 'border-[#E4E9E2] focus:border-[#164B35]'
              }`}
            />
            {errors.description && <p className="text-xs text-[#B91C1C]">{errors.description}</p>}
          </div>

          <Input
            label="Food quantity"
            name="quantity"
            type="number"
            min="1"
            step="0.5"
            required
            placeholder="e.g., 25"
            value={values.quantity}
            onChange={(e) => updateField('quantity', e.target.value)}
            error={errors.quantity}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="unit" className="text-sm font-medium text-[#202B25]">
              Quantity unit <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="unit"
              value={values.unit}
              onChange={(e) => updateField('unit', e.target.value)}
              className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
            >
              {QUANTITY_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Preparation date & time"
            name="preparedAt"
            type="datetime-local"
            required
            value={values.preparedAt}
            onChange={(e) => updateField('preparedAt', e.target.value)}
            error={errors.preparedAt}
          />

          <Input
            label="Best-before date & time"
            name="bestBefore"
            type="datetime-local"
            required
            value={values.bestBefore}
            onChange={(e) => updateField('bestBefore', e.target.value)}
            error={errors.bestBefore}
          />

          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium text-[#202B25]">Dietary preference</p>
            <div className="flex flex-wrap gap-3">
              {[
                { value: 'veg', label: 'Vegetarian' },
                { value: 'non-veg', label: 'Non-Vegetarian' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateField('dietaryType', opt.value)}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                    values.dietaryType === opt.value
                      ? 'border-[#164B35] bg-[#EAF2E8] text-[#164B35]'
                      : 'border-[#E4E9E2] bg-white text-[#5A675E] hover:bg-[#F7F5EC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Food Image Upload */}
      <section className="fl-card p-5 sm:p-6">
        <div className="mb-4 border-b border-[#E4E9E2] pb-3">
          <h2 className="text-base font-bold text-[#103B2B]">2. Food Image Preview</h2>
          <p className="text-xs text-[#78847B]">Optional photo previewed locally (not uploaded to a server in demo mode).</p>
        </div>

        {values.imagePreview ? (
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <img
              src={values.imagePreview}
              alt="Food upload preview"
              className="h-32 w-48 rounded-2xl border border-[#E4E9E2] object-cover"
            />
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#202B25]">{values.imageFileName}</p>
              <Button
                variant="outline"
                size="sm"
                icon={Trash2}
                onClick={() => {
                  updateField('imagePreview', '');
                  updateField('imageFileName', '');
                }}
              >
                Remove image
              </Button>
            </div>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#cdd8ca] bg-[#F7F5EC]/60 px-6 py-8 text-center transition-colors hover:border-[#164B35] hover:bg-[#EAF2E8]/40">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF2E8] text-[#164B35]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#103B2B]">
              Click to select a food photo
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-[#78847B]">
              <ImagePlus className="h-3.5 w-3.5" /> PNG, JPG, or WEBP previewed in browser
            </p>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="sr-only"
            />
          </label>
        )}
      </section>

      {/* Section 3: Pickup & Contact */}
      <section className="fl-card p-5 sm:p-6">
        <div className="mb-5 border-b border-[#E4E9E2] pb-3">
          <h2 className="text-base font-bold text-[#103B2B]">3. Pickup Location & Contact</h2>
          <p className="text-xs text-[#78847B]">Help the claiming NGO coordinate a smooth collection.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Pickup address"
              name="pickupAddress"
              required
              placeholder="Street address, landmark, city, pincode"
              value={values.pickupAddress}
              onChange={(e) => updateField('pickupAddress', e.target.value)}
              error={errors.pickupAddress}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="area" className="text-sm font-medium text-[#202B25]">
              Neighborhood / Map Area
            </label>
            <select
              id="area"
              value={values.area}
              onChange={(e) => updateField('area', e.target.value)}
              className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
            >
              {AREA_PRESETS.map((a) => (
                <option key={a.label} value={a.label}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Contact person"
            name="contactPerson"
            required
            placeholder="Full name"
            value={values.contactPerson}
            onChange={(e) => updateField('contactPerson', e.target.value)}
            error={errors.contactPerson}
          />

          <Input
            label="Contact number"
            name="contactPhone"
            required
            placeholder="+91 98765 43210"
            value={values.contactPhone}
            onChange={(e) => updateField('contactPhone', e.target.value)}
            error={errors.contactPhone}
          />

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="specialInstructions" className="text-sm font-medium text-[#202B25]">
              Special pickup instructions
            </label>
            <textarea
              id="specialInstructions"
              rows={2}
              placeholder="e.g., Bring thermal crates, use back gate, call 10 mins prior..."
              value={values.specialInstructions}
              onChange={(e) => updateField('specialInstructions', e.target.value)}
              className="w-full rounded-xl border border-[#E4E9E2] bg-white px-3.5 py-2.5 text-sm text-[#202B25] placeholder:text-[#98A39B] focus:border-[#164B35] focus:outline-none focus:ring-2 focus:ring-[#164B35]/20"
            />
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={submitting}>
          Save Donation (Demo)
        </Button>
      </div>
    </form>
  );
}
