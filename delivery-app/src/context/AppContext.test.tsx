import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';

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

function Probe() {
  const { session, shipments, login } = useApp();
  return (
    <div>
      <button onClick={() => login('edison', '1234')}>login</button>
      <span data-testid="slot">{session?.slotLabel ?? '-'}</span>
      <span data-testid="count">{shipments.length}</span>
    </div>
  );
}

beforeEach(() => localStorage.clear());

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
});
