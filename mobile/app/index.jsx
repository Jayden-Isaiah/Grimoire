import { Redirect } from 'expo-router';
import EtatChargement from '../components/EtatChargement';
import { useAuth } from '../contexts/authContext';

export default function Index() {
  const { session, chargement } = useAuth();

  if (chargement) {
    return <EtatChargement message="Ouverture du grimoire…" />;
  }

  return <Redirect href={session ? '/campagnes' : '/connexion'} />;
}
