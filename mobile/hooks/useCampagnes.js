import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { messageErreur } from '../services/api';
import { listerCampagnes } from '../services/campagnesService';

export const useCampagnes = () => {
  const [campagnes, setCampagnes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const recharger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      setCampagnes(await listerCampagnes());
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setChargement(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      recharger();
    }, [recharger]),
  );

  return { campagnes, chargement, erreur, recharger };
};