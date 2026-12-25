import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const styles = cva('inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition cursor-pointer active:scale-95 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand', {
  variants: {
    variant: { default: 'bg-brand text-white hover:bg-brand-dark', outline: 'border border-line bg-white hover:bg-brand-light', ghost: 'hover:bg-brand-light', danger: 'text-red-600 hover:bg-red-50' },
    size: { default: 'h-10 px-4', sm: 'h-8 px-3', icon: 'h-9 w-9' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof styles> & { asChild?: boolean };
export function Button({ className, variant, size, asChild, ...props }: Props) {
  const C = asChild ? Slot : 'button';
  return <C className={cn(styles({ variant, size }), className)} {...props} />;
}
