import React from 'react';

/** Table shell that preserves native table semantics and feature styling. */
export default function DataTable({ children, ...props }) {
  return <table {...props}>{children}</table>;
}
