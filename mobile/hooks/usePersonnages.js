import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { listerPersonnagesLocaux } from '../database/personnagesLocaux';
import { synchroniser } from '../sync/serviceSync';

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
      const locaux = await listerPersonnagesLocaux(campagneId);
      setPersonnages(locaux);
      if (locaux.length > 0) setChargement(false);
      const resultat = await synchroniser();
      if (resultat.ok) setPersonnages(await listerPersonnagesLocaux(campagneId));
    } catch {
      setErreur('Impossible de lire les personnages enregistrés sur le téléphone.');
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
