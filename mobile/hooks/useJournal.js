import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { listerEntreesLocales } from '../database/journalLocal';

export const useJournal = (personnageIds) => {
  const [entrees, setEntrees] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const cle = personnageIds.join(',');

  const recharger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      setEntrees(await listerEntreesLocales(cle ? cle.split(',') : []));
    } catch {
      setErreur('Impossible de lire le journal sur le téléphone.');
    } finally {
      setChargement(false);
    }
  }, [cle]);

  useFocusEffect(
    useCallback(() => {
      recharger();
    }, [recharger]),
  );

  return { entrees, chargement, erreur, recharger };
};
