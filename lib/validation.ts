/**
 * Input Validation & Sanitization Utilities
 * Ensures data integrity and security
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate and sanitize email
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || typeof email !== "string") {
    return { isValid: false, error: "Email is required" };
  }

  const trimmed = email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: "Invalid email format" };
  }

  if (trimmed.length > 254) {
    return { isValid: false, error: "Email is too long" };
  }

  return { isValid: true };
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): ValidationResult {
  if (!password || typeof password !== "string") {
    return { isValid: false, error: "Password is required" };
  }

  if (password.length < 8) {
    return {
      isValid: false,
      error: "Password must be at least 8 characters",
    };
  }

  if (password.length > 128) {
    return { isValid: false, error: "Password is too long" };
  }

  // Check for complexity (at least 3 of 4: uppercase, lowercase, numbers, special)
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  const complexityCount = [hasUppercase, hasLowercase, hasNumbers, hasSpecial].filter(
    Boolean
  ).length;

  if (complexityCount < 3) {
    return {
      isValid: false,
      error:
        "Password must contain uppercase, lowercase, numbers, and special characters",
    };
  }

  return { isValid: true };
}

/**
 * Validate transaction amount
 */
export function validateAmount(amount: any): ValidationResult {
  if (amount === null || amount === undefined || amount === "") {
    return { isValid: false, error: "Amount is required" };
  }

  const num = typeof amount === "string" ? parseFloat(amount) : amount;

  if (isNaN(num)) {
    return { isValid: false, error: "Amount must be a valid number" };
  }

  if (num < 0) {
    return { isValid: false, error: "Amount cannot be negative" };
  }

  if (num > 999999999) {
    return { isValid: false, error: "Amount is too large" };
  }

  // Maximum 2 decimal places
  if (num.toString().split(".")[1]?.length > 2) {
    return {
      isValid: false,
      error: "Amount can have at most 2 decimal places",
    };
  }

  return { isValid: true };
}

/**
 * Validate transaction description
 */
export function validateDescription(description: any): ValidationResult {
  if (!description || typeof description !== "string") {
    return { isValid: false, error: "Description is required" };
  }

  const trimmed = description.trim();

  if (trimmed.length === 0) {
    return { isValid: false, error: "Description cannot be empty" };
  }

  if (trimmed.length < 2) {
    return { isValid: false, error: "Description must be at least 2 characters" };
  }

  if (trimmed.length > 255) {
    return { isValid: false, error: "Description is too long (max 255 characters)" };
  }

  return { isValid: true };
}

/**
 * Validate date string (YYYY-MM-DD format)
 */
export function validateDate(dateStr: any): ValidationResult {
  if (!dateStr || typeof dateStr !== "string") {
    return { isValid: false, error: "Date is required" };
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateStr)) {
    return { isValid: false, error: "Date must be in YYYY-MM-DD format" };
  }

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return { isValid: false, error: "Invalid date" };
  }

  // Don't allow future dates more than 1 year
  const futureLimit = new Date();
  futureLimit.setFullYear(futureLimit.getFullYear() + 1);

  if (date > futureLimit) {
    return {
      isValid: false,
      error: "Date cannot be more than 1 year in the future",
    };
  }

  return { isValid: true };
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string): string {
  if (typeof input !== "string") return "";

  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Validate budget amount
 */
export function validateBudgetAmount(amount: any): ValidationResult {
  const amountValidation = validateAmount(amount);
  if (!amountValidation.isValid) {
    return amountValidation;
  }

  const num = typeof amount === "string" ? parseFloat(amount) : amount;

  if (num < 100) {
    return {
      isValid: false,
      error: "Budget must be at least ₹100",
    };
  }

  return { isValid: true };
}

/**
 * Validate month string (YYYY-MM format)
 */
export function validateMonth(month: any): ValidationResult {
  if (!month || typeof month !== "string") {
    return { isValid: false, error: "Month is required" };
  }

  const monthRegex = /^\d{4}-\d{2}$/;
  if (!monthRegex.test(month)) {
    return { isValid: false, error: "Month must be in YYYY-MM format" };
  }

  const [yearStr, monthStr] = month.split("-");
  const year = parseInt(yearStr);
  const monthNum = parseInt(monthStr);

  if (monthNum < 1 || monthNum > 12) {
    return { isValid: false, error: "Invalid month (must be 01-12)" };
  }

  // Allow dates within reasonable range
  const now = new Date();
  if (year < 2020 || year > now.getFullYear() + 1) {
    return { isValid: false, error: "Year is out of valid range" };
  }

  return { isValid: true };
}
