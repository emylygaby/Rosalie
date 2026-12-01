import { test, expect, type Page } from '@playwright/test';
import { demoData } from '../../src/seed';
test.use({ viewport: { width: 390, height: 844 } });

async function fakeAuth(page: Page, invalidCode = false) {
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'synthetic@example.test', aud: 'authenticated', role: 'authenticated', user_metadata: {}, app_metadata: { provider: 'email' }, created_at: new Date().toISOString() };
  const enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const token = `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ sub: user.id, role: user.role, aud: user.aud, exp: Math.floor(Date.now()/1000)+3600 })}.c3ludGhldGlj`;
  const session = { access_token: token, refresh_token: 'synthetic-refresh', expires_in: 3600, token_type: 'bearer', user };
  const calls: { path: string; query: string; method: string; body: Record<string, unknown> | null }[] = [];
  await page.route('https://rosalie-test.supabase.co/**', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname;
    let body = null; try { body = request.postDataJSON(); } catch { /* Sem JSON. */ }
    calls.push({ path, query: url.search, method: request.method(), body });
    if (path === '/auth/v1/signup') return route.fulfill({ json: { user, session: null } });
    if (path === '/auth/v1/recover' || path === '/auth/v1/resend') return route.fulfill({ json: {} });
    if (path === '/auth/v1/verify') return invalidCode ? route.fulfill({ status: 403, json: { code: 'otp_expired', msg: 'Token has expired or is invalid' } }) : route.fulfill({ json: session });
    if (path === '/auth/v1/token') return route.fulfill({ json: session });
    if (path === '/auth/v1/user') return route.fulfill({ json: user });
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204 });
    if (path.endsWith('/rosalie_initialize')) return route.fulfill({ json: null });
    if (path.endsWith('/rosalie_load')) return route.fulfill({ json: { user_id: user.id, revision: 0, payload: demoData() } });
    return route.fulfill({ status: 503, json: { message: 'Serviço simulado indisponível' } });
  });
  return calls;
}

test('cadastro confirma código dentro do app, sem redirect de site', async ({ page }) => {
  const calls = await fakeAuth(page); await page.goto('/login');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByLabel('Como você quer ser chamada?').fill('Teste');
  await page.getByLabel('E-mail', { exact: true }).fill('synthetic@example.test');
  await page.getByLabel('Senha', { exact: true }).fill('uma senha sintética para testes');
  await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirme seu e-mail', exact: true })).toBeVisible();
  expect(calls.find(c => c.path.endsWith('/signup'))?.query).not.toContain('redirect_to');
  await page.getByLabel('Código recebido por e-mail').fill('123456');
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  await expect(page.locator('.balance')).toBeVisible();
  expect(calls.find(c => c.path.endsWith('/verify'))?.body).toMatchObject({ type: 'email', email: 'synthetic@example.test', token: '123456' });
});

async function fillRecovery(page: Page) {
  await page.goto('/login'); await page.getByRole('button', { name: 'Esqueceu sua senha?' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('synthetic@example.test');
  await page.getByRole('button', { name: 'Enviar código', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Escolha sua nova senha', exact: true })).toBeVisible();
  await page.getByLabel('Código recebido por e-mail').fill('123456');
  await page.getByLabel('Nova senha', { exact: true }).fill('uma senha sintética para testes');
  await page.getByLabel('Confirmar nova senha', { exact: true }).fill('uma senha sintética para testes');
  await page.getByRole('button', { name: 'Salvar nova senha', exact: true }).click();
}

test('recuperação troca senha e encerra sessão temporária sem carregar dados financeiros', async ({ page }) => {
  const calls = await fakeAuth(page); await fillRecovery(page);
  await expect(page.getByRole('status')).toContainText('Senha atualizada');
  await expect(page.getByRole('heading', { name: 'Acesse sua conta', exact: true })).toBeVisible();
  expect(calls.find(c => c.path.endsWith('/verify'))?.body).toMatchObject({ type: 'recovery' });
  expect(calls.find(c => c.path.endsWith('/user') && c.method === 'PUT')).toBeTruthy();
  expect(calls.some(c => c.path.endsWith('/logout') && c.query.includes('scope=global'))).toBe(true);
  expect(calls.some(c => c.path.startsWith('/rest/'))).toBe(false);
  expect(calls.find(c => c.path.endsWith('/recover'))?.query).not.toContain('redirect_to');
  expect(await page.evaluate(() => sessionStorage.getItem('rosalie.auth.v2'))).toBeNull();
  expect(await page.evaluate(() => Object.keys(localStorage).some(k => k.includes('auth') || k.includes('recovery')))).toBe(false);
});

test('código de recuperação recusado não altera senha nem abre a conta', async ({ page }) => {
  const calls = await fakeAuth(page, true); await fillRecovery(page);
  await expect(page.getByRole('alert')).toContainText('Código inválido ou expirado');
  expect(calls.some(c => c.path.endsWith('/user') && c.method === 'PUT')).toBe(false);
  expect(calls.some(c => c.path.startsWith('/rest/'))).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem('rosalie.auth.v2'))).toBeNull();
});
