export const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const isValidPassword = (password: string): boolean => {
  return password.length >= 8;
};

export const isValidName = (name: string): boolean => {
  return name.trim().length >= 2;
};

export const getPasswordStrength = (password: string): 'weak' | 'fair' | 'strong' => {
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[!@#$%^&*]/.test(password);
  const score = [hasUpper, hasLower, hasNumber, hasSymbol, password.length >= 12].filter(
    Boolean,
  ).length;
  if (score <= 2) return 'weak';
  if (score <= 3) return 'fair';
  return 'strong';
};
