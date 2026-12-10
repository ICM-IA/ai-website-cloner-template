import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginScreen } from './LoginScreen';

const login = vi.fn().mockResolvedValue(undefined);
vi.mock('../context/AppContext', () => ({
  useApp: () => ({ login, error: null, loading: false }),
}));

describe('LoginScreen', () => {
  it('envía local y código al hacer submit', () => {
    render(<LoginScreen />);
    fireEvent.change(screen.getByLabelText(/local/i), { target: { value: 'edison' } });
    fireEvent.change(screen.getByLabelText(/código/i), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }));
    expect(login).toHaveBeenCalledWith('edison', '1234');
  });
});
