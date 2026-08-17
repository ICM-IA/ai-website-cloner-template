import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShipmentCard } from './ShipmentCard';
import type { Shipment } from '../types';

const s: Shipment = {
  contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '111', amount: 2500, orderId: 'O1',
};

describe('ShipmentCard', () => {
  it('muestra los datos del envío', () => {
    render(<ShipmentCard shipment={s} status={undefined} onConfirm={() => {}} />);
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Calle 1')).toBeInTheDocument();
    expect(screen.getByText(/2500/)).toBeInTheDocument();
  });

  it('llama onConfirm con entregado', () => {
    const onConfirm = vi.fn();
    render(<ShipmentCard shipment={s} status={undefined} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Entregado' }));
    expect(onConfirm).toHaveBeenCalledWith('entregado');
  });

  it('oculta los botones y muestra el estado cuando ya está confirmado', () => {
    render(<ShipmentCard shipment={s} status="entregado" onConfirm={() => {}} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('✓ Entregado')).toBeInTheDocument();
  });
});
