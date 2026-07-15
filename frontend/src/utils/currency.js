/**
 * Format a number as Indian Rupees
 * @param {number} amount - The amount to format
 * @returns {string} - Formatted currency string (e.g., "₹1,234.56")
 */
export const formatCurrency = (amount) => {
  const numAmount = Number(amount);
  if (isNaN(numAmount)) return '₹0.00';
  return `₹${numAmount.toFixed(2)}`;
};

/**
 * Format a number as Indian Rupees with Indian numbering system (lakhs, crores)
 * @param {number} amount - The amount to format
 * @returns {string} - Formatted currency string with Indian numbering
 */
export const formatIndianCurrency = (amount) => {
  const numAmount = Number(amount);
  if (isNaN(numAmount)) return '₹0.00';
  
  return numAmount.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};
