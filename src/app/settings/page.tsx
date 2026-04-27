'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Alert,
  Divider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import { Save as SaveIcon } from '@mui/icons-material'
import { getAdminSettings, saveAdminSettings } from '@/utils/settings'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const [settings, setSettings] = useState({
    language: 'fr', // French as default
    minDeposit: 10, // Minimum deposit in Euro
    minWithdrawal: 50, // Minimum withdrawal in Euro
    withdrawalFee: 5, // Withdrawal fee in Euro
    euroToNairaRate: 1400, // Exchange rate
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedSettings = getAdminSettings()
    setSettings({
      language: savedSettings.language,
      minDeposit: savedSettings.minDeposit,
      minWithdrawal: savedSettings.minWithdrawal,
      withdrawalFee: savedSettings.withdrawalFee,
      euroToNairaRate: savedSettings.exchangeRate,
    })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      // Change language
      await i18n.changeLanguage(settings.language)

      // Save settings using utility function
      saveAdminSettings({
        language: settings.language,
        minDeposit: settings.minDeposit,
        minWithdrawal: settings.minWithdrawal,
        withdrawalFee: settings.withdrawalFee,
        exchangeRate: settings.euroToNairaRate,
      })

      setMessage({ type: 'success', text: t('settings.settingsSaved') })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: t('common.error') })
    } finally {
      setSaving(false)
    }
  }

  const handleLanguageChange = (language: string) => {
    setSettings(prev => ({ ...prev, language }))
  }

  const handleMinDepositChange = (value: number) => {
    setSettings(prev => ({ ...prev, minDeposit: value }))
  }

  const handleMinWithdrawalChange = (value: number) => {
    setSettings(prev => ({ ...prev, minWithdrawal: value }))
  }

  const handleWithdrawalFeeChange = (value: number) => {
    setSettings(prev => ({ ...prev, withdrawalFee: value }))
  }

  const handleExchangeRateChange = (value: number) => {
    setSettings(prev => ({ ...prev, euroToNairaRate: value }))
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        {t('settings.title')}
      </Typography>

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }}>
          {message.text}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* General Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('settings.generalSettings')}
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {/* Language Settings */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {t('settings.languageSettings')}
                </Typography>
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>{t('settings.selectLanguage')}</InputLabel>
                  <Select
                    value={settings.language}
                    label={t('settings.selectLanguage')}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                  >
                    <MenuItem value="en">{t('settings.english')}</MenuItem>
                    <MenuItem value="fr">{t('settings.french')}</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Financial Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('settings.financialSettings')}
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {/* Minimum Deposit */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {t('settings.minimumDeposit')}
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  value={settings.minDeposit}
                  onChange={(e) => handleMinDepositChange(Number(e.target.value))}
                  InputProps={{
                    startAdornment: '€',
                  }}
                  helperText={t('settings.minimumDepositHelp')}
                  sx={{ mb: 2 }}
                />
              </Box>

              {/* Minimum Withdrawal */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {t('settings.minimumWithdrawal')}
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  value={settings.minWithdrawal}
                  onChange={(e) => handleMinWithdrawalChange(Number(e.target.value))}
                  InputProps={{
                    startAdornment: '€',
                  }}
                  helperText={t('settings.minimumWithdrawalHelp')}
                  sx={{ mb: 2 }}
                />
              </Box>

              {/* Withdrawal Fee */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {t('settings.withdrawalFee')}
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  value={settings.withdrawalFee}
                  onChange={(e) => handleWithdrawalFeeChange(Number(e.target.value))}
                  InputProps={{
                    startAdornment: '€',
                  }}
                  helperText={t('settings.withdrawalFeeHelp')}
                  sx={{ mb: 2 }}
                />
              </Box>

              {/* Exchange Rate */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  {t('settings.exchangeRate')}
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  value={settings.euroToNairaRate}
                  onChange={(e) => handleExchangeRateChange(Number(e.target.value))}
                  helperText={`${t('settings.currentRate')}: 1€ = ${settings.euroToNairaRate}₦`}
                  sx={{ mb: 2 }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* System Information */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('settings.systemInfo')}
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  {t('settings.currencyFixed')}: € (Euro)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('settings.language')}: {settings.language === 'en' ? t('settings.english') : t('settings.french')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('settings.minDeposit')}: €{settings.minDeposit}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('settings.minWithdrawal')}: €{settings.minWithdrawal}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('settings.withdrawalFee')}: €{settings.withdrawalFee}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Save Button */}
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
          size="large"
        >
          {saving ? t('common.loading') : t('settings.saveSettings')}
        </Button>
      </Box>
    </Box>
  )
}