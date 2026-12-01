import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { signIn, resetPassword } from '../lib/auth';
import { getFamily } from '../lib/db';
import { Link } from 'react-router-dom';

function friendlyAuthError(code?: string) {
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return '電郵、家庭代號或密碼不正確，請再試一次。';
  }
  if (code === 'auth/too-many-requests') return '嘗試次數太多，請稍後再試。';
  if (code === 'auth/network-request-failed') return '網路連線失敗，請檢查連線後再試。';
  return '暫時無法登入，請稍後再試。';
}

export function Login() {
  const navigate = useNavigate();
  const { family } = useParams();
  const location = useLocation();
  const [familyName, setFamilyName] = useState('');
  useEffect(() => { let active = true; setFamilyName(''); if (family) getFamily(family).then((r) => { if (active) setFamilyName(r.data?.name ?? ''); }).catch(() => undefined); return () => { active = false; }; }, [family]);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  async function handleReset() {
    if (!code.includes('@')) { setError('請先填入領隊電郵，再設定密碼。'); return; }
    setError(''); setNotice(''); setSubmitting(true);
    try { await resetPassword(code); setNotice('如電郵已登記，便會收到設定密碼的連結，請同時檢查垃圾郵件。'); }
    catch { setError('未能送出設定密碼連結，請稍後再試。'); }
    finally { setSubmitting(false); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const credential = await signIn(code, password);
      if (family) {
        const record = await getFamily(family);
        if (!record.data?.leaders.includes(credential.user.uid)) { setError('已登入，但這個帳號尚未獲授權為本家庭領隊。家人仍可直接查看行程；新領隊需由管理員完成授權。'); return; }
      }
      const from = (location.state as { from?: string } | null)?.from;
      const home = family ? `/f/${family}/` : '/';
      navigate(from && from !== '/login' && !from.endsWith('/login') && (!family || from.startsWith(home)) ? from : home, { replace: true });
    } catch (caught) {
      const authError = caught as { code?: string };
      setError(friendlyAuthError(authError.code));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page page-narrow">
      <p className="eyebrow">Leader access</p>
      {family && <Link className="back-link" to={`/f/${family}/`}>返回{familyName || '家庭'}行程</Link>}
      <h1>{familyName ? `${familyName}・領隊登入` : '領隊登入'}</h1>
      <p className="lede">家人毋須登入即可看行程。已獲授權的領隊請用電郵或家庭代號登入；新領隊帳號需先由管理員開通。</p>
      <form className="login-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="family-code">領隊電郵或家庭代號</label>
          <input
            id="family-code"
            name="family-code"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">密碼</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <button className="primary-button" disabled={submitting} type="submit">
          {submitting ? '登入中…' : '登入'}
        </button>
        <button className="text-button" type="button" disabled={submitting} onClick={() => void handleReset()}>設定／重設已登記帳號密碼</button>
      </form>
    </main>
  );
}
