/**
 * Client-side form validation helpers.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s-]{10,14}$/;

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return PHONE_RE.test(String(phone || '').trim()) && digits.length >= 10 && digits.length <= 12;
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export function validateRegisterForm(values) {
  const errors = {};
  if (!values.fullName?.trim() || values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!values.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.phone?.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(values.phone)) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }
  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (values.role === 'ngo' && !values.organizationName?.trim()) {
    errors.organizationName = 'Organization name is required for NGO accounts.';
  }
  if (!values.address?.trim() || values.address.trim().length < 6) {
    errors.address = 'Please enter a complete pickup or office address.';
  }
  if (!values.acceptTerms) {
    errors.acceptTerms = 'You must accept the Terms of Service to continue.';
  }
  return errors;
}

export function validateDonationForm(values) {
  const errors = {};
  if (!values.foodName?.trim()) {
    errors.foodName = 'Food name is required.';
  }
  if (!values.category) {
    errors.category = 'Select a food category.';
  }
  if (!values.description?.trim() || values.description.trim().length < 10) {
    errors.description = 'Add a short description (at least 10 characters).';
  }
  if (!values.quantity || Number(values.quantity) <= 0) {
    errors.quantity = 'Enter a valid positive quantity.';
  }
  if (!values.unit) {
    errors.unit = 'Select a unit.';
  }
  if (!values.preparedAt) {
    errors.preparedAt = 'Preparation date is required.';
  }
  if (!values.bestBefore) {
    errors.bestBefore = 'Best-before date and time are required.';
  } else if (values.preparedAt && new Date(values.bestBefore) <= new Date(values.preparedAt)) {
    errors.bestBefore = 'Best-before time must be after the preparation date.';
  }
  if (!values.pickupAddress?.trim() || values.pickupAddress.trim().length < 8) {
    errors.pickupAddress = 'Please enter a complete pickup address.';
  }
  if (!values.contactPerson?.trim()) {
    errors.contactPerson = 'Contact person name is required.';
  }
  if (!values.contactPhone?.trim() || !isValidPhone(values.contactPhone)) {
    errors.contactPhone = 'Enter a valid 10-digit contact number.';
  }
  return errors;
}
