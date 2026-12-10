import { useCallback, useEffect, useRef, useState } from 'react';
import { compterOperations } from '../sync/fileSync';
import { synchroniser } from '../sync/serviceSync';
import { useReseau } from './useReseau';

export const useSynchronisation = () => {
  const { horsLigne } = useReseau();
  const [enCours, setEnCours] = useState(false);
  const [derniereSync, setDerniereSync] = useState(null);
  const [operationsEnAttente, setOperationsEnAttente] = useState(0);
  const etaitHorsLigne = useRef(horsLigne);

  const mettreAJourCompteur = useCallback(async () => {
    try {
      setOperationsEnAttente(await compterOperations());
    } catch {
      setOperationsEnAttente(0);
    }
  }, []);

  const synchroniserMaintenant = useCallback(async () => {
    setEnCours(true);
    const resultat = await synchroniser();
    if (resultat.ok) setDerniereSync(new Date());
    await mettreAJourCompteur();
    setEnCours(false);
    return resultat;
  }, [mettreAJourCompteur]);

  useEffect(() => {
    mettreAJourCompteur();
  }, [mettreAJourCompteur]);

  useEffect(() => {
    if (etaitHorsLigne.current && !horsLigne) {
      synchroniserMaintenant();
    }
    etaitHorsLigne.current = horsLigne;
  }, [horsLigne, synchroniserMaintenant]);

  return { enCours, derniereSync, operationsEnAttente, synchroniserMaintenant };
};
