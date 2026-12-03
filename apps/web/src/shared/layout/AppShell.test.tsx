import { buildDashboard, translator, yearSummary } from '@livro-caixa/domain';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { routes } from '@/routes';
import { PREFERENCES_KEY } from '@/shared/i18n/preferences';
import { mockApi, renderRoutes } from '@/test/render';

const USER = { id: 'u1', email: 'maria.silva@casa.dev', name: 'Maria Silva' };

describe('AppShell', () => {
  test('sends signed-out visitors to the login page', async () => {
    mockApi(() => ({ status: 401 }));
    renderRoutes(routes, '/lancamentos');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  test('shows the header with the active section and the account menu', async () => {
    mockApi((url) => {
      if (url === '/api/auth/me') return { status: 200, body: { user: USER } };
      if (url.startsWith('/api/dashboard')) {
        return {
          status: 200,
          body: buildDashboard({
            transactions: [],
            categories: [],
            settings: { partnerName: '', partnerShare: 50 },
            month: '2026-03',
            mode: 'real',
            t: translator('pt-BR'),
          }),
        };
      }
      return { status: 200, body: {} };
    });
    renderRoutes(routes, '/');
    // "/" redirects to Visão geral after the first render.
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Visão geral' })).toHaveAttribute('aria-current', 'page'),
    );
    expect(screen.getByRole('button', { name: 'Conta de Maria Silva' })).toHaveTextContent('MS');
  });

  test('signing out returns to the login page with a notice', async () => {
    let signedIn = true;
    mockApi((url, init) => {
      if (url === '/api/auth/logout' && init.method === 'POST') {
        signedIn = false;
        return { status: 204 };
      }
      return signedIn ? { status: 200, body: { user: USER } } : { status: 401 };
    });
    const { user } = renderRoutes(routes, '/lancamentos');
    await user.click(await screen.findByRole('button', { name: 'Conta de Maria Silva' }));
    expect(screen.getByText('maria.silva@casa.dev')).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Você saiu da sua conta.');
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  test('Resumo mensal follows Lançamentos and is active on its page', async () => {
    mockApi((url) => {
      if (url === '/api/auth/me') return { status: 200, body: { user: USER } };
      return { status: 200, body: yearSummary([], 2026, 'real', 50) };
    });
    renderRoutes(routes, '/resumo?ano=2026');
    const link = await screen.findByRole('link', { name: 'Resumo mensal' });
    expect(link).toHaveAttribute('aria-current', 'page');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((item) => item.textContent),
    ).toEqual(['Visão geral', 'Lançamentos', 'Patrimônio', 'Resumo mensal', 'Configurações']);
  });

  test('opens Configurações from the nav and from the account menu', async () => {
    mockApi((url) => {
      if (url === '/api/auth/me') return { status: 200, body: { user: USER } };
      if (url === '/api/categories') return { status: 200, body: { categories: [], usage: {} } };
      if (url === '/api/settings')
        return { status: 200, body: { settings: { partnerName: '', partnerShare: 50 } } };
      return { status: 200, body: { transactions: [] } };
    });
    const { user, router } = renderRoutes(routes, '/configuracoes');
    expect(await screen.findByRole('link', { name: 'Configurações' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Configurações' })).toBeInTheDocument();

    await router.navigate('/lancamentos');
    await user.click(await screen.findByRole('button', { name: 'Conta de Maria Silva' }));
    await user.click(screen.getByRole('menuitem', { name: 'Configurações' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/configuracoes'));
  });

  test('names the sections and the account menu in English', async () => {
    mockApi((url) => {
      if (url === '/api/auth/me') return { status: 200, body: { user: USER } };
      return { status: 200, body: yearSummary([], 2026, 'real', 50) };
    });
    const { user } = renderRoutes(routes, '/resumo?ano=2026', {
      preferences: { language: 'en', currency: 'USD' },
    });
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((item) => item.textContent),
    ).toEqual(['Overview', 'Entries', 'Net worth', 'Monthly summary', 'Settings']);
    await user.click(screen.getByRole('button', { name: 'Maria Silva’s account' }));
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
  });

  test('keeps the instance language on the sign-in page after signing out', async () => {
    let signedIn = true;
    mockApi((url, init) => {
      if (url === '/api/auth/logout' && init.method === 'POST') {
        signedIn = false;
        return { status: 204 };
      }
      return signedIn ? { status: 200, body: { user: USER } } : { status: 401 };
    });
    const { user, queryClient } = renderRoutes(routes, '/lancamentos', {
      preferences: { language: 'en', currency: 'USD' },
    });
    await user.click(await screen.findByRole('button', { name: 'Maria Silva’s account' }));
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('You signed out of your account.');
    expect(document.documentElement.lang).toBe('en');
    expect(queryClient.getQueryData(PREFERENCES_KEY)).toEqual({ language: 'en', currency: 'USD' });
  });

  describe('Empresa nav item', () => {
    const open = (enabled: boolean) => {
      mockApi((url) => {
        if (url === '/api/auth/me') return { status: 200, body: { user: USER } };
        if (url === '/api/company/settings') return { status: 200, body: { enabled } };
        // The page behind the nav is not under test, so its own requests fail.
        return { status: 500 };
      });
      renderRoutes(routes, '/configuracoes');
    };

    test('shows after Patrimônio while the company is on', async () => {
      open(true);
      const nav = await screen.findByRole('navigation', { name: 'Principal' });
      await within(nav).findByRole('link', { name: 'Empresa' });
      const names = within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent);
      expect(names.indexOf('Empresa')).toBe(names.indexOf('Patrimônio') + 1);
    });

    test('is hidden while the company is off', async () => {
      open(false);
      const nav = await screen.findByRole('navigation', { name: 'Principal' });
      await within(nav).findByRole('link', { name: 'Patrimônio' });
      expect(within(nav).queryByRole('link', { name: 'Empresa' })).not.toBeInTheDocument();
    });
  });
});
