import React from 'react';

/** Error message shell; role and visual treatment remain controlled by the caller. */
export default function ErrorMessage({ as: Element = 'div', children, ...props }) {
  return <Element {...props}>{children}</Element>;
}
