import React from 'react';
import { motion } from 'framer-motion';
import { cardHover } from '../../animations/motionVariants';

export const Card = React.memo(function Card({
  children,
  className = '',
  hover = false,
  padding = 'p-6',
  onClick,
  ...props
}) {
  const Component = hover ? motion.div : 'div';
  const motionProps = hover ? cardHover : {};

  return (
    <Component
      onClick={onClick}
      {...motionProps}
      {...props}
      className={`bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] shadow-soft transition-shadow duration-200 ${
        hover ? 'hover:shadow-elevated cursor-pointer' : ''
      } ${padding} ${className}`}
    >
      {children}
    </Component>
  );
});
