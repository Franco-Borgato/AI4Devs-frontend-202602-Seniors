import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Positions from '../components/Positions';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Positions — T-01: Navegación a detalle de posición', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  test('renderiza el listado de posiciones con título', () => {
    render(<Positions />);
    expect(screen.getByText('Posiciones')).toBeInTheDocument();
  });

  test('muestra las tarjetas de posiciones con sus datos', () => {
    render(<Positions />);
    expect(screen.getByText('Senior Full-Stack Engineer')).toBeInTheDocument();
    expect(screen.getByText('Data Scientist')).toBeInTheDocument();
  });

  test('botón "Ver proceso" navega a /position/1', async () => {
    render(<Positions />);
    const buttons = screen.getAllByText('Ver proceso');
    await userEvent.click(buttons[0]);
    expect(mockNavigate).toHaveBeenCalledWith('/position/1');
  });

  test('cada posición tiene su propio id de navegación', async () => {
    render(<Positions />);
    const buttons = screen.getAllByText('Ver proceso');

    await userEvent.click(buttons[1]);
    expect(mockNavigate).toHaveBeenCalledWith('/position/2');
  });

  test('renderiza los filtros de búsqueda', () => {
    render(<Positions />);
    expect(screen.getByPlaceholderText('Buscar por título')).toBeInTheDocument();
    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(screen.getByText('Manager')).toBeInTheDocument();
  });
});
