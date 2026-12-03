import { AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { obtenirCle } from './cleChiffrement';

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();

export const chiffrer = async (donnees) => {
  const cle = await obtenirCle();
  const octets = encodeur.encode(JSON.stringify(donnees));
  const scelle = await aesEncryptAsync(octets, cle);
  return scelle.combined('base64');
};

export const dechiffrer = async (donneesChiffrees) => {
  const cle = await obtenirCle();
  const scelle = AESSealedData.fromCombined(donneesChiffrees);
  const octets = await aesDecryptAsync(scelle, cle);
  return JSON.parse(decodeur.decode(octets));
};