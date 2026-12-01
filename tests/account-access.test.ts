import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({ verifyOtp: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(), stopAutoRefresh: vi.fn() }));
vi.mock('../src/backend', () => ({ createRecoveryClient: () => ({ auth: fake }) }));
import { resetPasswordWithCode } from '../src/account-access';
beforeEach(() => {
  fake.verifyOtp.mockResolvedValue({ data: { session: { access_token: 'synthetic' } }, error: null });
  fake.updateUser.mockResolvedValue({ error: null }); fake.signOut.mockResolvedValue({ error: null });
});
afterEach(() => vi.resetAllMocks());
describe('recuperação por código sem sessão financeira', () => {
  it('não troca senha quando o código não foi aceito pelo servidor', async () => {
    fake.verifyOtp.mockResolvedValue({ data: { session: null }, error: { message: 'expired' } });
    await expect(resetPasswordWithCode('synthetic@example.test', '123456', 'Senha sintética longa')).rejects.toThrow('Código inválido ou expirado');
    expect(fake.updateUser).not.toHaveBeenCalled(); expect(fake.signOut).toHaveBeenCalledWith({ scope: 'local' }); expect(fake.stopAutoRefresh).toHaveBeenCalled();
  });
  it('altera a senha com código de recovery e encerra as sessões após sucesso', async () => {
    await expect(resetPasswordWithCode('synthetic@example.test', '123456', 'Senha sintética longa')).resolves.toEqual({ sessionsRevoked: true });
    expect(fake.verifyOtp).toHaveBeenCalledWith({ email: 'synthetic@example.test', token: '123456', type: 'recovery' });
    expect(fake.signOut).toHaveBeenCalledWith({ scope: 'global' }); expect(fake.stopAutoRefresh).toHaveBeenCalled();
  });
  it('descarta a sessão temporária se o servidor recusa a senha', async () => {
    fake.updateUser.mockResolvedValue({ error: { message: 'weak_password' } });
    await expect(resetPasswordWithCode('synthetic@example.test', '123456', 'Senha sintética longa')).rejects.toThrow('Não foi possível alterar a senha');
    expect(fake.signOut).toHaveBeenCalledWith({ scope: 'local' }); expect(fake.stopAutoRefresh).toHaveBeenCalled();
  });
  it('informa revogação pendente sem dizer que uma senha já alterada falhou', async () => {
    fake.signOut.mockRejectedValue(new Error('offline'));
    await expect(resetPasswordWithCode('synthetic@example.test', '123456', 'Senha sintética longa')).resolves.toEqual({ sessionsRevoked: false });
    expect(fake.stopAutoRefresh).toHaveBeenCalled();
  });
});
