import { demoEnabled } from './runtime';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { greeting } from './domain';
import { Button, Loading } from './components';
import { supabase } from './backend';
import { resetPasswordWithCode } from './account-access';
import { useStore } from './store';

type Mode = 'login' | 'signup' | 'confirm' | 'recover' | 'recover-code';
const titles: Record<Mode, string> = { login: 'Acesse sua conta', signup: 'Crie sua conta', confirm: 'Confirme seu e-mail', recover: 'Recupere seu acesso', 'recover-code': 'Escolha sua nova senha' };
const buttons: Record<Mode, string> = { login: 'Entrar', signup: 'Criar minha conta', confirm: 'Confirmar e entrar', recover: 'Enviar código', 'recover-code': 'Salvar nova senha' };

export function Login({ initialMode = 'login' }: { initialMode?: Mode }) {
  const { authenticated, loading, enterDemo, hasVisited, authenticate } = useStore();
  const [visible, setVisible] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>(initialMode), [email, setEmail] = useState('');
  function changeMode(next: Mode) { setMode(next); setError(''); setMessage(''); setVisible(false); }
  async function resendConfirmation() {
    if (!supabase || busy) return;
    if (!email.trim()) { setError('Informe seu e-mail antes de reenviar.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
      if (error) throw new Error('Não foi possível reenviar agora. Aguarde um minuto e tente novamente.');
      setMessage('Se houver um cadastro pendente, um novo código será enviado. Confira também o spam.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível reenviar o código.'); }
    finally { setBusy(false); }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setMessage('');
    if (!supabase) { setError(demoEnabled ? 'O acesso por conta ainda não está disponível. Use a demonstração abaixo para conhecer o Rosalie.' : 'O acesso por conta está indisponível. Tente novamente mais tarde.'); return; }
    setBusy(true);
    const form = new FormData(e.currentTarget), address = email.trim(), password = String(form.get('password') ?? ''), token = String(form.get('token') ?? '').trim();
    try {
      if (mode === 'login') await authenticate(async () => {
        const { data, error } = await supabase!.auth.signInWithPassword({ email: address, password });
        if (error) throw new Error('Não foi possível entrar. Confira e-mail e senha e confirme seu cadastro.');
        return data.session;
      });
      if (mode === 'signup') await authenticate(async () => {
        const { data, error } = await supabase!.auth.signUp({ email: address, password, options: { data: { display_name: String(form.get('display_name')).trim() } } });
        if (error) throw new Error('Não foi possível criar a conta. Verifique os dados ou tente entrar.');
        if (!data.session) { changeMode('confirm'); setMessage('Confira seu e-mail e digite o código recebido para confirmar o cadastro.'); }
        return data.session;
      });
      if (mode === 'confirm') await authenticate(async () => {
        const { data, error } = await supabase!.auth.verifyOtp({ email: address, token, type: 'email' });
        if (error || !data.session) throw new Error('Código inválido ou expirado. Confira os dados ou solicite um novo código.');
        return data.session;
      });
      if (mode === 'recover') {
        const { error } = await supabase.auth.resetPasswordForEmail(address);
        if (error) throw new Error('Não foi possível enviar o código. Aguarde um minuto e tente novamente.');
        changeMode('recover-code'); setMessage('Se houver uma conta para este e-mail, você receberá um código de recuperação.');
      }
      if (mode === 'recover-code') {
        if (password !== form.get('confirm')) throw new Error('As senhas precisam ser iguais.');
        const result = await resetPasswordWithCode(address, token, password);
        changeMode('login'); setMessage(result.sessionsRevoked ? 'Senha atualizada. Entre com a nova senha.' : 'Senha atualizada. Entre com a nova senha. Não foi possível confirmar o encerramento das outras sessões; revise seus acessos.');
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir. Confira sua conexão e tente novamente.'); }
    finally { setBusy(false); }
  }
  if (loading) return <Loading/>;
  if (authenticated) return <Navigate to="/" replace/>;
  const codeMode = mode === 'confirm' || mode === 'recover-code', passwordMode = mode === 'login' || mode === 'signup' || mode === 'recover-code';
  return <main className="login-page figma-login">
    <div className="auth-layout">
      <header className="auth-brand" aria-label="Rosalie">
        <div className="auth-emblem"><img src="/figma/rose.svg" width="58" height="58" alt=""/></div>
        <span className="auth-wordmark">ROSALIE</span><p>seus dias, seus planos, seus sonhos</p>
      </header>
      <div className="auth-welcome">
        <h1>{mode === 'login' ? hasVisited ? 'Bem-vinda de volta ♡' : 'Bem-vinda ♡' : mode === 'signup' || mode === 'confirm' ? 'Um novo começo ♡' : 'Vamos recomeçar? ♡'}</h1>
        <p>{greeting()}! Seu planner financeiro pessoal,</p><p>delicado e inteligente.</p>
      </div>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-heading"><h2 id="auth-title">{titles[mode]}</h2><p>{codeMode ? 'Digite aqui o código enviado ao seu e-mail.' : mode === 'recover' ? 'Você receberá um código para usar neste aplicativo.' : 'Organize o que importa, com carinho.'}</p></div>
        <form key={mode} onSubmit={submit}>
          {mode === 'signup' && <label className="field"><span>Como você quer ser chamada?</span><input name="display_name" required maxLength={80} pattern=".*\S.*" autoComplete="nickname" placeholder="Seu nome ou apelido" disabled={busy}/></label>}
          <label className="field"><span>E-mail</span><div className="auth-input"><img src="/figma/mail.svg" width="19" height="19" alt=""/><input name="email" type="email" autoComplete="email" placeholder="Digite seu e-mail" required disabled={busy} value={email} onChange={e => setEmail(e.target.value)}/></div></label>
          {codeMode && <label className="field"><span>Código recebido por e-mail</span><input name="token" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" minLength={6} maxLength={10} required placeholder="Digite o código" disabled={busy}/></label>}
          {passwordMode && <label className="field"><span>{mode === 'recover-code' ? 'Nova senha' : 'Senha'}</span><div className="auth-input"><img src="/figma/lock.svg" width="19" height="19" alt=""/><input name="password" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'recover-code' ? 'Crie sua nova senha' : 'Digite sua senha'} minLength={mode === 'login' ? 8 : 15} maxLength={128} required disabled={busy}/><button type="button" className="password-visibility" aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>}
          {mode === 'recover-code' && <label className="field"><span>Confirmar nova senha</span><input name="confirm" type="password" autoComplete="new-password" minLength={15} maxLength={128} required disabled={busy}/></label>}
          {mode === 'login' && <button type="button" className="auth-forgot" disabled={busy} onClick={() => changeMode('recover')}>Esqueceu sua senha?</button>}
          {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-note" role="status">{message}</p>}
          <Button type="submit" disabled={busy} className="auth-submit full-width">{busy ? 'Aguarde…' : buttons[mode]}</Button>
        </form>
        {mode === 'confirm' && <button type="button" className="auth-forgot" disabled={busy} onClick={() => void resendConfirmation()}>Reenviar código de confirmação</button>}
        {mode === 'recover-code' && <button type="button" className="auth-forgot" disabled={busy} onClick={() => changeMode('recover')}>Solicitar novo código</button>}
        {mode === 'login' && <button type="button" className="auth-forgot" disabled={busy} onClick={() => changeMode('confirm')}>Já tenho um código de confirmação</button>}
        <div className="auth-divider">ou</div>
        <Button secondary className="auth-alternate full-width" disabled={busy} onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Criar conta' : 'Voltar para entrar'}</Button>
      </section>
      {mode === 'signup' && <p className="signup-privacy">No cadastro, pedimos apenas e-mail, nome ou apelido e a senha de acesso. Não solicitamos CPF, idade ou gênero. A foto e o acompanhamento do ciclo são opcionais. Ao criar a conta, solicitamos os dados necessários ao serviço descrito no aviso. Use uma senha única de pelo menos 15 caracteres.</p>}
      <p className="auth-privacy-link"><Link to="/privacidade">Aviso de privacidade e seus direitos</Link></p><p className="auth-privacy"><img src="/figma/security.svg" width="17" height="17" alt=""/>Seus dados e seus planos merecem cuidado.</p>
      <p className="auth-signature">✦ &nbsp;feito para organizar o que importa&nbsp; ✦</p>
      {demoEnabled && <section className="demo-access" aria-label="Explorar sem conta"><Button secondary className="full-width" onClick={enterDemo}><Sparkles size={16}/>Conhecer a demonstração</Button><p>Dados fictícios, salvos apenas neste navegador.<br/>A demonstração dispensa conta e não protege dados pessoais.</p></section>}
    </div>
  </main>;
}

export function ResetPassword() { return <Login initialMode="recover"/>; }
