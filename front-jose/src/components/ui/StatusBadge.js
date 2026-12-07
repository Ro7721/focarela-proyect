import React from 'react';

/** Status label wrapper that keeps the caller's existing class and content. */
export default function StatusBadge({ children, className = '', ...props }) {
  return <span className={className} {...props}>{children}</span>;
}
