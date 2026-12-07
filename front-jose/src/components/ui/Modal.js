import React, { forwardRef } from 'react';

/** Neutral dialog shell; callers keep control of existing semantics and a11y. */
const Modal = forwardRef(function Modal({ as: Element = 'div', children, ...props }, ref) {
  return <Element ref={ref} {...props}>{children}</Element>;
});

export default Modal;
