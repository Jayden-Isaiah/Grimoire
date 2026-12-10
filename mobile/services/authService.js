import api from './api';

export const connexion = async (courriel, motDePasse) => {
  const { data } = await api.post('/auth/connexion', { courriel, motDePasse });
  return data;
};

export const deconnexion = async () => {
  await api.post('/auth/deconnexion');
};

export const inscription = async ({ courriel, motDePasse, nomAffiche }) => {
  const { data } = await api.post('/auth/inscription', { courriel, motDePasse, nomAffiche });
  return data;
};
