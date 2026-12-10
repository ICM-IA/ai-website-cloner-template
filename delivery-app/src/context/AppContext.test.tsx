import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';
import { dbDel } from '../lib/db';
import type { Shipment } from '../types';

vi.mock('../lib/api', () => ({
  claimSession: vi.fn().mockResolvedValue({
    deliveryTag: 'dely_1', slotLabel: 'Dely 1', localTag: 'local_edison', localName: 'Edison', date: '2026-08-12',
  }),
  fetchShipments: vi.fn().mockResolvedValue([
    { contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '1' },
  ]),
  sendConfirmation: vi.fn().mockResolvedValue(undefined),
  releaseSession: vi.fn().mockResolvedValue(undefined),
}));

const shipment: Shipment = { contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '1' };

function Probe() {
  const { session, shipments, confirmed, pending, login, confirm } = useApp();
  return (
    <div>
      <button onClick={() => login('edison', '1234')}>login</button>
      <button onClick={() => confirm(shipment, 'entregado')}>confirm</button>
      <span data-testid="slot">{session?.slotLabel ?? '-'}</span>
      <span data-testid="count">{shipments.length}</span>
      <span data-testid="status">{confirmed['c1'] ?? '-'}</span>
      <span data-testid="pending">{pending}</span>
    </div>
  );
}

beforeEach(async () => {
  localStorage.clear();
  await dbDel('outbox');
});

describe('AppContext', () => {
  it('login guarda sesión y carga envíos', async () => {
    render(
      <AppProvider>
        <Probe />
      </AppProvider>,
    );
    await act(async () => {
      screen.getByText('login').click();
    });
    expect(screen.getByTestId('slot').textContent).toBe('Dely 1');
    expect(screen.getByTestId('count').textContent).toBe('1');
  });

  it('confirm envío exitoso marca el estado y no deja pendientes', async () => {
    render(
      <AppProvider>
        <Probe />
      </AppProvider>,
    );
    await act(async () => {
      screen.getByText('login').click();
    });
    await act(async () => {
      screen.getByText('confirm').click();
    });
    // Estado optimista visible.
    expect(screen.getByTestId('status').textContent).toBe('entregado');
    // Tras enviar OK el item queda 'synced' => 0 pendientes (no se reenvía al reconectar).
    expect(screen.getByTestId('pending').textContent).toBe('0');
  });
});
