import React from 'react';
import { render, screen } from '@testing-library/react';
import ProductCard from './ProductCard';

test.each([
  ['horizontal', 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="600" height="300"/%3E'],
  ['vertical', 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="600"/%3E'],
  ['cuadrada', 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"/%3E'],
])('mantiene completa la imagen %s en el mismo contenedor', (_proporcion, imagen) => {
  render(<ProductCard producto={{
    id: 'p1', nombre: 'Pizza test', descripcion: 'Prueba', precio: 20, imagen, categoria: 'c1',
  }} agregarProducto={jest.fn()} />);
  const elemento = screen.getByRole('img', { name: 'Imagen de Pizza test del menú Focarela' });
  expect(elemento).toHaveClass('object-contain', 'object-center');
  expect(elemento).not.toHaveClass('object-cover');
  expect(elemento.parentElement).toHaveClass('h-52');
});
