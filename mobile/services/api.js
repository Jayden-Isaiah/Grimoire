import axios from 'axios';
import { URL_API } from '../constants';

const api = axios.create({
  baseURL: URL_API,
  timeout: 8000,
});

export const definirJeton = (jeton) => {
  if (jeton) {
    api.defaults.headers.common.Authorization = `Bearer ${jeton}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export const estErreurReseau = (erreur) => Boolean(erreur.request) && !erreur.response;

export const messageErreur = (erreur) => {
  if (erreur.response) {
    return erreur.response.data?.erreur ?? 'Erreur du serveur.';
  }
  if (erreur.request) {
    return 'Serveur injoignable. Vérifiez votre connexion.';
  }
  return erreur.message ?? 'Erreur inattendue.';
};

export default api;
