import * as SecureStore from 'expo-secure-store';

const NOM_SESSION = 'grimoire_session';

export const sauvegarderSession = async (session) => {
  await SecureStore.setItemAsync(NOM_SESSION, JSON.stringify(session));
};

export const lireSession = async () => {
  const valeur = await SecureStore.getItemAsync(NOM_SESSION);
  return valeur ? JSON.parse(valeur) : null;
};

export const effacerSession = async () => {
  await SecureStore.deleteItemAsync(NOM_SESSION);
};
