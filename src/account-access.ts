import { createRecoveryClient } from './backend';

export async function resetPasswordWithCode(email: string, token: string, password: string) {
  if (!/^\d{6,10}$/.test(token) || password.length < 15 || password.length > 128) throw new Error('Confira o código e use uma senha de 15 a 128 caracteres.');
  const client = createRecoveryClient();
  let updated = false, sessionsRevoked = false;
  try {
    const { data, error } = await client.auth.verifyOtp({ email, token, type: 'recovery' });
    if (error || !data.session) throw new Error('Código inválido ou expirado. Solicite uma nova recuperação.');
    const result = await client.auth.updateUser({ password });
    if (result.error) throw new Error('Não foi possível alterar a senha. Solicite um novo código e tente novamente.');
    updated = true;
  } finally {
    // O cliente mantém tokens apenas em memória. Revoga a sessão temporária
    // mesmo em erro; ao concluir, solicita revogação também das outras sessões.
    try {
      const { error } = await client.auth.signOut({ scope: updated ? 'global' : 'local' });
      sessionsRevoked = !error;
    } catch { /* A mudança de senha já concluída não deve ser apresentada como falha. */ }
    finally { client.auth.stopAutoRefresh(); }
  }
  return { sessionsRevoked };
}
