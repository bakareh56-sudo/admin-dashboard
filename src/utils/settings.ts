// Admin settings utilities
export const getAdminSettings = () => {
  if (typeof window === 'undefined') {
    return {
      language: 'fr',
      minDeposit: 10,
      minWithdrawal: 50,
      withdrawalFee: 5,
      exchangeRate: 1400,
    }
  }

  return {
    language: localStorage.getItem('admin_language') || 'fr',
    minDeposit: parseFloat(localStorage.getItem('admin_min_deposit') || '10'),
    minWithdrawal: parseFloat(localStorage.getItem('admin_min_withdrawal') || '50'),
    withdrawalFee: parseFloat(localStorage.getItem('admin_withdrawal_fee') || '5'),
    exchangeRate: parseFloat(localStorage.getItem('admin_exchange_rate') || '1400'),
  }
}

export const saveAdminSettings = (settings: {
  language: string
  minDeposit: number
  minWithdrawal: number
  withdrawalFee: number
  exchangeRate: number
}) => {
  if (typeof window === 'undefined') return

  localStorage.setItem('admin_language', settings.language)
  localStorage.setItem('admin_min_deposit', settings.minDeposit.toString())
  localStorage.setItem('admin_min_withdrawal', settings.minWithdrawal.toString())
  localStorage.setItem('admin_withdrawal_fee', settings.withdrawalFee.toString())
  localStorage.setItem('admin_exchange_rate', settings.exchangeRate.toString())
}