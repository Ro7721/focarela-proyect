import React from 'react';

/** Button wrapper that preserves native button props and feature-specific styling. */
export default function Button({ className = '', children, ...props }) {
  return <button className={className} {...props}>{children}</button>;
}
