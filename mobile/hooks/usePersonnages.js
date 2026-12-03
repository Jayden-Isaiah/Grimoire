import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { messageErreur } from '../services/api';
import { listerPersonnagesCampagne } from '../services/campagnesService';

export const usePersonnages = (campagneId) => {
  const [personnages, setPersonnages] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const recharger = useCallback(async () => {
    if (!campagneId) {
      setPersonnages([]);
      setChargement(false);
      return;
    }
    setChargement(true);
    setErreur(null);
    try {
      setPersonnages(await listerPersonnagesCampagne(campagneId));
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setChargement(false);
    }
  }, [campagneId]);

  useFocusEffect(
    useCallback(() => {
      recharger();
    }, [recharger]),
  );

  return { personnages, chargement, erreur, recharger };
};