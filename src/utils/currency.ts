/**
 * Currency Utility — Admin Dashboard
 * Platform base currency: EUR (€)
 * Paystack charges in NGN — shown only during deposit flow
 */

/**
 * Format amount as EUR (platform currency)
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount || 0)
}

/**
 * Format amount as NGN (shown only for Paystack deposit amounts)
 */
export const formatNgn = (amount: number): string => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(amount || 0)
}

/** Alias for formatCurrency — use in pages that have a local `fmt` */
export const fmt = formatCurrency
