'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import {cn} from '@/lib/utils';

// shadcn/ui composition, using the project's installed Radix and Tailwind.
export const Tabs = TabsPrimitive.Root;
export const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  ({className, ...props}, ref) => <TabsPrimitive.List ref={ref} className={cn('inline-flex items-center gap-1 rounded-full p-1', className)} {...props}/>);
TabsList.displayName = 'TabsList';
export const TabsTrigger = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Trigger>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(
  ({className, ...props}, ref) => <TabsPrimitive.Trigger ref={ref} className={cn('inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:pointer-events-none disabled:opacity-50', className)} {...props}/>);
TabsTrigger.displayName = 'TabsTrigger';
export const TabsContent = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Content>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  ({className, ...props}, ref) => <TabsPrimitive.Content ref={ref} className={cn('outline-none focus-visible:ring-2', className)} {...props}/>);
TabsContent.displayName = 'TabsContent';
