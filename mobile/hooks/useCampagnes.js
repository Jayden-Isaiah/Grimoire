import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { listerCampagnesLocales } from '../database/campagnesLocales';
import { synchroniser } from '../sync/serviceSync';

export const useCampagnes = () => {
  const [campagnes, setCampagnes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const recharger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const locaux = await listerCampagnesLocales();
      setCampagnes(locaux);
      if (locaux.length > 0) setChargement(false);
      const resultat = await synchroniser();
      if (resultat.ok) setCampagnes(await listerCampagnesLocales());
    } catch {
      setErreur('Impossible de lire les campagnes enregistrées sur le téléphone.');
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
