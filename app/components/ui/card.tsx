import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Card({className,...props},ref) {return <div ref={ref} className={cn('ui-card',className)} {...props}/>});
export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function CardContent({className,...props},ref) {return <div ref={ref} className={cn('ui-card-content',className)} {...props}/>});
