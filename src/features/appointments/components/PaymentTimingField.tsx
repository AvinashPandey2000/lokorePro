import { Icon } from '@/components/Icon';
import { Select } from '@/components/Select';
import { useLocale } from '@/core/i18n/useLocale';

import { paymentTimings } from './VisitFacts';

type Timing = keyof typeof paymentTimings;

const options = [
  { value: 'none', icon: 'wallet' },
  { value: 'pre', icon: 'clockStart' },
  { value: 'post', icon: 'clockEnd' },
] as const;

interface Props {
  value: Timing;
  onChange: (value: Timing) => void;
  disabled?: boolean;
  inline?: boolean;
}

export function PaymentTimingField({ value, onChange, disabled, inline }: Props) {
  const { pick } = useLocale();
  return (
    <Select<Timing>
      label={pick(['Moment du paiement', 'Payment timing'])}
      placeholder={pick(paymentTimings.none)}
      searchable={false}
      inline={inline}
      highlightSelection
      disabled={disabled}
      value={value}
      options={options.map(option => ({
        value: option.value,
        label: pick(paymentTimings[option.value]),
        leading: (
          <Icon
            name={option.icon}
            color={option.value === value && value !== 'none' ? 'primaryStrong' : 'textMuted'}
          />
        ),
      }))}
      onChange={onChange}
    />
  );
}
