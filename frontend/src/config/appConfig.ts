/**
 * Central application configuration for WellBeing Healthcare Service.
 * Change company name, tagline, logo, or defaults here to update the whole app.
 */
export const appConfig = {
  /** Official company name */
  appName: 'WellBeing Healthcare Service',
  /** Official company tagline */
  tagline: 'Healing Hands Caring Hearts',
  /** Official logo stored in public/assets */
  logoPath: '/assets/wellbeing-logo.jpg',
  /** Short subtitle displayed under the name in compact headers */
  workspaceSubtitle: 'Healing Hands Caring Hearts',
  /** Company contact placeholders (editable inside Settings) */
  companyAddress: '12 Healthcare Plaza, Main Road, City - 400001',
  companyPhone: '+91 98000 00000',
  /** Access badge shown on login and sidebar */
  accessLabel: 'ADMIN ONLY',
  /** Default admin display name */
  ownerDisplayName: 'Admin',
  /** Default admin email placeholder */
  ownerEmailPlaceholder: 'admin@wellbeinghealthcare.example',
  /** Auto-generated employee ID prefix & zero-padding length (EMP-0001 format) */
  employeeIdPrefix: 'EMP',
  employeeIdPadding: 4,
  /** Auto-generated client ID prefix & zero-padding length (CLT-0001 format) */
  clientIdPrefix: 'CLT',
  clientIdPadding: 4,
  /** Default percentage of fixed monthly salary when creating a new advance */
  defaultAdvancePercent: 15,
  /** Currency settings */
  currencyCode: 'INR',
  currencySymbol: '₹',
  currencyLocale: 'en-IN',
  /** Backend API base URL (Node.js + Express + MongoDB Atlas) */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  /** Current runtime mode */
  dataMode: 'api' as 'preview' | 'api',
  /** App version label */
  version: '1.0.0',
} as const;

export type AppConfig = typeof appConfig;
