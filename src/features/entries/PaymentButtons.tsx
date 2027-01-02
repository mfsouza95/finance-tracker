import type { ComponentProps } from 'react'
import { CreditCard, Landmark, QrCode } from 'lucide-react'
import { paymentLabels, paymentMethods } from './entrySchema'

type Props = Pick<ComponentProps<'input'>, 'name' | 'onChange' | 'onBlur' | 'ref'> & {
  selected?: string
  allowUnknown?: boolean
  showIcons?: boolean
}

const icons = { pix: QrCode, debit: Landmark, credit: CreditCard }

export function PaymentButtons({ selected, allowUnknown, showIcons, ...input }: Props) {
  const options = allowUnknown ? [...paymentMethods, '' as const] : paymentMethods
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((method) => {
        const Icon = showIcons && method ? icons[method] : null
        return (
          <label key={method} className={method ? undefined : 'col-span-3'}>
            <input
              {...input}
              type="radio"
              className="peer sr-only"
              value={method}
              checked={selected === undefined ? undefined : selected === method}
            />
            <span className={`flex items-center justify-center gap-1.5 rounded-md border border-control-border bg-control hover:bg-control-hover peer-disabled:opacity-50 text-sm font-medium peer-checked:border-primary peer-checked:bg-primary peer-checked:hover:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-popover ${Icon ? 'flex-col py-3' : 'h-10'}`}>
              {Icon && <Icon aria-hidden="true" className="size-5 shrink-0" />}
              {method ? paymentLabels[method] : 'Não informado'}
            </span>
          </label>
        )
      })}
    </div>
  )
}
