import api from './api';

export const listerCampagnes = async () => {
  const { data } = await api.get('/campagnes');
  return data;
};

export const creerCampagne = async (campagne) => {
  const { data } = await api.post('/campagnes', campagne);
  return data;
};

export const listerPersonnagesCampagne = async (campagneId) => {
  const { data } = await api.get(`/campagnes/${campagneId}/personnages`);
  return data;
};

export const obtenirResume = async (campagneId) => {
  const { data } = await api.get(`/campagnes/${campagneId}/resume`);
  return data;
};
