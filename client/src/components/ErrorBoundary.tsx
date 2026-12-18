import { Component, type ReactNode } from 'react';
import { Button } from './Button';

/** Évite la page blanche : en cas d'erreur inattendue, un message clair et un bouton pour recharger. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Klima Live — erreur d’affichage', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <div className="w-full max-w-sm rounded-2xl bg-klima-white p-7 text-center shadow-soft">
          <h1 className="text-2xl">Un problème d’affichage est survenu</h1>
          <p className="mt-2 text-sm text-klima-muted">Rechargez la page : vous retrouverez la séance là où elle en est.</p>
          <p className="mt-3 break-words font-mono text-[11px] text-klima-muted">{this.state.error.message}</p>
          <Button className="mt-5 w-full" onClick={() => window.location.reload()}>
            Recharger la page
          </Button>
        </div>
      </div>
    );
  }
}
