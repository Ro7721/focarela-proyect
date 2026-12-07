import React from 'react';

/** Loading message shell with native status semantics supplied by each caller. */
export default function Loader({ as: Element = 'div', children, ...props }) {
  return <Element {...props}>{children}</Element>;
}
