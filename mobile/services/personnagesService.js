import api from './api';

const versFormatServeur = ({ statutSync, ...personnage }) => personnage;

export const obtenirPersonnage = async (id) => {
  const { data } = await api.get(`/personnages/${id}`);
  return data;
};

export const creerPersonnage = async (personnage) => {
  const { data } = await api.post('/personnages', versFormatServeur(personnage));
  return data;
};

export const modifierPersonnage = async (id, changements) => {
  const { data } = await api.patch(`/personnages/${id}`, versFormatServeur(changements));
  return data;
};
