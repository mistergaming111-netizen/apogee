import { Component, type ReactNode } from 'react';
import { L } from '../lib/i18n';

/** Filet de sécurité : si une page plante ou ne se télécharge pas, on le dit et on propose d'en sortir. */
export class Filet extends Component<{ page: string; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false };
  static getDerivedStateFromError() { return { erreur: true }; }
  componentDidUpdate(avant: { page: string }) { if (avant.page !== this.props.page && this.state.erreur) this.setState({ erreur: false }); }
  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center gap-4 px-5" role="alert">
        <h1 className="text-4xl leading-tight">{L('Cette page n’a pas pu s’ouvrir', 'This page could not open')}</h1>
        <p className="text-xl leading-snug">{L('La connexion a peut-être coupé pendant le chargement. Ta progression est intacte.', 'The connection may have dropped while loading. Your progress is safe.')}</p>
        <div className="flex flex-wrap gap-3"><button className="ap-btn" onClick={() => window.location.reload()}>{L('Recharger', 'Reload')}</button><a className="ap-ghost" href="#/">{L('Retour à l’accueil', 'Back to home')}</a></div>
      </div>
    );
  }
}
