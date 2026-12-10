import { createContext, useContext, useEffect, useState } from 'react';
import { viderBaseLocale } from '../database/baseLocale';
import { effacerSession, lireSession, sauvegarderSession } from '../securite/sessionSecurisee';
import { definirJeton } from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [chargement, setChargement] = useState(true);

  const restaurerSession = async () => {
    try {
      const sessionSauvegardee = await lireSession();
      if (sessionSauvegardee) {
        definirJeton(sessionSauvegardee.jeton);
        setSession(sessionSauvegardee);
      }
    } catch {
      await effacerSession();
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => {
    restaurerSession();
  }, []);

  const connecter = async (courriel, motDePasse) => {
    const nouvelleSession = await authService.connexion(courriel, motDePasse);
    definirJeton(nouvelleSession.jeton);
    await sauvegarderSession(nouvelleSession);
    setSession(nouvelleSession);
  };

  const inscrire = async ({ courriel, motDePasse, nomAffiche }) => {
    await authService.inscription({ courriel, motDePasse, nomAffiche });
    await connecter(courriel, motDePasse);
  };

  const deconnecter = async () => {
    try {
      await authService.deconnexion();
    } catch {
    }
    definirJeton(null);
    await effacerSession();
    try {
      await viderBaseLocale();
    } catch {
    }
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ session, chargement, restaurerSession, connecter, inscrire, deconnecter }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
