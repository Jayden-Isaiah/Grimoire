import { AESEncryptionKey } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const NOM_CLE = 'grimoire_cle_aes';

let cleEnCache = null;
let promesseEnCours = null;

const chargerOuCreerCle = async () => {
  const existante = await SecureStore.getItemAsync(NOM_CLE);
  if (existante) {
    return AESEncryptionKey.import(existante, 'base64');
  }

  const nouvelle = await AESEncryptionKey.generate();
  const encodee = await nouvelle.encoded('base64');
  await SecureStore.setItemAsync(NOM_CLE, encodee);
  return nouvelle;
};

export const obtenirCle = async () => {
  if (cleEnCache) return cleEnCache;

  if (!promesseEnCours) {
    promesseEnCours = chargerOuCreerCle()
      .then((cle) => {
        cleEnCache = cle;
        return cle;
      })
      .finally(() => {
        promesseEnCours = null;
      });
  }
  return promesseEnCours;
};