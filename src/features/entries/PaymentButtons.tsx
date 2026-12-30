import type { ComponentProps } from 'react'
import { paymentLabels, paymentMethods } from './entrySchema'

type Props = Pick<ComponentProps<'input'>, 'name' | 'onChange' | 'onBlur' | 'ref'> & {
  selected?: string
  allowUnknown?: boolean
}

export function PaymentButtons({ selected, allowUnknown, ...input }: Props) {
  const options = allowUnknown ? [...paymentMethods, '' as const] : paymentMethods
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((method) => (
        <label key={method} className={method ? 'cursor-pointer' : 'col-span-3 cursor-pointer'}>
          <input
            {...input}
            type="radio"
            className="peer sr-only"
            value={method}
            checked={selected === undefined ? undefined : selected === method}
          />
          <span className="flex h-10 items-center justify-center rounded-md border border-input text-sm font-medium peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
            {method ? paymentLabels[method] : 'Não informado'}
          </span>
        </label>
      ))}
    </div>
  )
}
