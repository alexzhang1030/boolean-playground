import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders boolean playground title', () => {
    render(<App />);
    expect(screen.getByText(/boolean playground/i)).toBeInTheDocument();
  });
});
