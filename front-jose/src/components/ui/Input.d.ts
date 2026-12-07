import type { InputHTMLAttributes, ReactElement, RefAttributes } from 'react';

declare const Input: (
  props: InputHTMLAttributes<HTMLInputElement> & RefAttributes<HTMLInputElement>
) => ReactElement | null;

export default Input;
