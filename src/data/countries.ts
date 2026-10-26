// Dial-code countries.
// Ported verbatim (order preserved) from the v2 web app:
//   loktore-frontend-v2/src/app/shared/data/countries.ts

export interface DialCountry {
  /** ISO 3166-1 alpha-2 code — also the value the dial picker selects on. */
  code: string;
  flag: string;
  name: string;
  /** International dialling prefix, including the leading `+`. */
  dial: string;
}

export const DIAL_COUNTRIES: DialCountry[] = [
  { code: 'CI', flag: '🇨🇮', name: "Côte d'Ivoire", dial: '+225' },
  { code: 'BF', flag: '🇧🇫', name: 'Burkina Faso', dial: '+226' },
  { code: 'SN', flag: '🇸🇳', name: 'Senegal', dial: '+221' },
  { code: 'ML', flag: '🇲🇱', name: 'Mali', dial: '+223' },
  { code: 'GN', flag: '🇬🇳', name: 'Guinea', dial: '+224' },
  { code: 'TG', flag: '🇹🇬', name: 'Togo', dial: '+228' },
  { code: 'BJ', flag: '🇧🇯', name: 'Benin', dial: '+229' },
  { code: 'CM', flag: '🇨🇲', name: 'Cameroon', dial: '+237' },
  { code: 'NG', flag: '🇳🇬', name: 'Nigeria', dial: '+234' },
  { code: 'GH', flag: '🇬🇭', name: 'Ghana', dial: '+233' },
  { code: 'MA', flag: '🇲🇦', name: 'Morocco', dial: '+212' },
  { code: 'DZ', flag: '🇩🇿', name: 'Algeria', dial: '+213' },
  { code: 'TN', flag: '🇹🇳', name: 'Tunisia', dial: '+216' },
  { code: 'FR', flag: '🇫🇷', name: 'France', dial: '+33' },
  { code: 'BE', flag: '🇧🇪', name: 'Belgium', dial: '+32' },
  { code: 'CH', flag: '🇨🇭', name: 'Switzerland', dial: '+41' },
  { code: 'GB', flag: '🇬🇧', name: 'United Kingdom', dial: '+44' },
  { code: 'US', flag: '🇺🇸', name: 'United States', dial: '+1' },
  { code: 'CA', flag: '🇨🇦', name: 'Canada', dial: '+1' },
  { code: 'DE', flag: '🇩🇪', name: 'Germany', dial: '+49' },
  { code: 'ES', flag: '🇪🇸', name: 'Spain', dial: '+34' },
  { code: 'PT', flag: '🇵🇹', name: 'Portugal', dial: '+351' },
  { code: 'IT', flag: '🇮🇹', name: 'Italy', dial: '+39' },
  { code: 'AE', flag: '🇦🇪', name: 'United Arab Emirates', dial: '+971' },
  { code: 'IN', flag: '🇮🇳', name: 'India', dial: '+91' },
];

export const DEFAULT_DIAL_CODE = 'BF';
