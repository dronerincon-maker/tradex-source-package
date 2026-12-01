'use client';
import {forwardRef,useRef,type ButtonHTMLAttributes,type AnchorHTMLAttributes} from 'react';
import {motion,useInView,useReducedMotion} from 'motion/react';
import {cn} from '@/lib/utils';
function Border(){const ref=useRef<HTMLElement>(null),visible=useInView(ref),reduced=useReducedMotion();return <i ref={ref} className="button-orbit-border" aria-hidden="true"><motion.i className="button-orbit-light" animate={{offsetDistance:visible&&!reduced?['0%','100%']:'0%'}} transition={visible&&!reduced?{repeat:Infinity,duration:5,ease:'linear'}:{duration:0}}/></i>}
export const Button=forwardRef<HTMLButtonElement,ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'outline'|'default'}>(function Button({className,children,type='button',variant='outline',...props},ref){return <button ref={ref} type={type} className={cn('animated-border-button',className)} data-variant={variant} {...props}>{children}<Border/></button>});
export const ButtonLink=forwardRef<HTMLAnchorElement,AnchorHTMLAttributes<HTMLAnchorElement>>(function ButtonLink({className,children,...props},ref){return <a ref={ref} className={cn('animated-border-button',className)} {...props}>{children}<Border/></a>});
