import { useEffect, useMemo, useState } from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import { fetchUserAttributes, type AuthUser } from 'aws-amplify/auth';
import type { Role } from './components/Docket';
import { displayName } from './lib/format';
import { Dashboard } from './pages/Dashboard';
import { NewErrand } from './pages/NewErrand';
import { RunnerConsole } from './pages/RunnerConsole';

/** Tiny hash router: #/  #/new  #/errand/<id>  #/run  #/run/<id> */
function useRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'new') return { page: 'new' as const, id: null };
  if (parts[0] === 'run') return { page: 'run' as const, id: parts[1] ?? null };
  if (parts[0] === 'errand') return { page: 'home' as const, id: parts[1] ?? null };
  return { page: 'home' as const, id: null };
}

const go = (hash: string) => {
  window.location.hash = hash;
};

function Shell({ user, signOut }: { user: AuthUser; signOut?: () => void }) {
  const [name, setName] = useState(user.signInDetails?.loginId?.split('@')[0] ?? 'you');
  useEffect(() => {
    fetchUserAttributes()
      .then((attrs) => setName(displayName(attrs, user.username)))
      .catch(() => undefined);
  }, [user.username]);
  const me = useMemo(() => ({ userId: user.userId, name }), [user.userId, name]);

  const route = useRoute();
  const role: Role = route.page === 'run' ? 'runner' : 'requester';

  function switchRole(next: Role) {
    go(next === 'runner' ? '#/run' : '#/');
  }

  return (
    <div className="shell">
      <header className="topbar">
        <a className="wordmark" href="#/">
          <strong>AlongXide Web</strong>
          <span>errands home, tracked live</span>
        </a>
        <div className="topbar-right">
          <div className="segment" role="group" aria-label="Switch role">
            <button type="button" aria-pressed={role === 'requester'} onClick={() => switchRole('requester')}>
              I'm sending
            </button>
            <button type="button" aria-pressed={role === 'runner'} onClick={() => switchRole('runner')}>
              I'm running
            </button>
          </div>
          <span className="who">{name}</span>
          <button className="btn btn-small" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      {route.page === 'new' && <NewErrand me={me} onCreated={(id) => go(`#/errand/${id}`)} />}
      {route.page === 'home' && <Dashboard me={me} selectedId={route.id} onSelect={(id) => go(`#/errand/${id}`)} />}
      {route.page === 'run' && <RunnerConsole me={me} selectedId={route.id} onSelect={(id) => go(`#/run/${id}`)} />}
    </div>
  );
}

const authComponents = {
  Header() {
    return (
      <div className="auth-intro">
        <h1>AlongXide Web</h1>
        <p>Send an errand home to Nigeria. Pay into escrow. Watch it happen live.</p>
      </div>
    );
  },
  Footer() {
    return <p className="auth-foot">A hackathon prototype built on AWS Amplify Gen 2. Payments are simulated.</p>;
  },
};

export default function App() {
  return (
    <div className="auth-wrap-outer">
      <Authenticator
        loginMechanisms={['email']}
        signUpAttributes={['preferred_username']}
        components={authComponents}
        formFields={{
          signUp: {
            preferred_username: { label: 'Your name', placeholder: 'How family and runners will see you', order: 1, isRequired: true },
            email: { order: 2 },
            password: { order: 3 },
            confirm_password: { order: 4 },
          },
        }}
        variation="default"
      >
        {({ signOut, user }) => (user ? <Shell user={user} signOut={signOut} /> : <p>Signing in</p>)}
      </Authenticator>
    </div>
  );
}
