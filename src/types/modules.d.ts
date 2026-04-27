// Global module declarations for packages without type definitions

declare module '@mui/icons-material' {
  import { SvgIconComponent } from '@mui/material'
  const content: { [key: string]: SvgIconComponent }
  export = content
  export const Dashboard: SvgIconComponent
  export const People: SvgIconComponent
  export const AccountBalance: SvgIconComponent
  export const Assessment: SvgIconComponent
  export const Security: SvgIconComponent
  export const Settings: SvgIconComponent
  export const Logout: SvgIconComponent
  export const ChevronLeft: SvgIconComponent
  export const Person: SvgIconComponent
  export const Shield: SvgIconComponent
  export const TrendingUp: SvgIconComponent
  export const Article: SvgIconComponent
  export const CardGiftcard: SvgIconComponent
  export const Notifications: SvgIconComponent
  export const SupportAgent: SvgIconComponent
  export const Science: SvgIconComponent
  export const MonitorHeart: SvgIconComponent
  export const VerifiedUser: SvgIconComponent
  export const Menu: SvgIconComponent
  export const Block: SvgIconComponent
  export const Search: SvgIconComponent
  export const Add: SvgIconComponent
  export const Edit: SvgIconComponent
  export const Delete: SvgIconComponent
  export const Save: SvgIconComponent
  export const Download: SvgIconComponent
  export const CheckCircle: SvgIconComponent
  export const Cancel: SvgIconComponent
  export const MoreVert: SvgIconComponent
  export const Refresh: SvgIconComponent
  export const FilterList: SvgIconComponent
  export const Visibility: SvgIconComponent
  export const AttachMoney: SvgIconComponent
  export const Schedule: SvgIconComponent
  export const Warning: SvgIconComponent
  export const ExpandMore: SvgIconComponent
  export const ExpandLess: SvgIconComponent
  export const Send: SvgIconComponent
  export const Email: SvgIconComponent
  export const Sms: SvgIconComponent
  export const Payment: SvgIconComponent
  export const Public: SvgIconComponent
  export const GetApp: SvgIconComponent
  export const BarChart: SvgIconComponent
  export const CreditCard: SvgIconComponent
  export const ContentCopy: SvgIconComponent
  export const QrCode: SvgIconComponent
  export const PhoneAndroid: SvgIconComponent
  export const Computer: SvgIconComponent
  export const Info: SvgIconComponent
  export const Reply: SvgIconComponent
  export const Assignment: SvgIconComponent
  export const Close: SvgIconComponent
  export const PriorityHigh: SvgIconComponent
  export const Message: SvgIconComponent
  export const Label: SvgIconComponent
  export const Users: SvgIconComponent
  export const AlertTriangle: SvgIconComponent
  export const TrendingDown: SvgIconComponent
  export const ShowChart: SvgIconComponent
  export const ArrowUpward: SvgIconComponent
  export const ArrowDownward: SvgIconComponent
  export const Language: SvgIconComponent
  export const AccountBalanceWallet: SvgIconComponent
  export const SwapHoriz: SvgIconComponent
  export const AutoGraph: SvgIconComponent
  export const Gavel: SvgIconComponent
  export const AdminPanelSettings: SvgIconComponent
  export const BugReport: SvgIconComponent
  export const Backup: SvgIconComponent
  export const Api: SvgIconComponent
}

declare module 'react-i18next' {
  export function useTranslation(): { t: (key: string) => string; i18n: any }
  export function initReactI18next(): any
  export const Trans: any
  export const I18nextProvider: any
}

declare module 'i18next' {
  const i18n: any
  export default i18n
}

declare module 'i18next-browser-languagedetector' {
  const LanguageDetector: any
  export default LanguageDetector
}
