import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import Bouton from '../components/Bouton';
import ChampTexte from '../components/ChampTexte';
import { useAuth } from '../contexts/authContext';
import { useTheme } from '../contexts/themeContext';
import { messageErreur } from '../services/api';
import { validerInscription } from '../utils/validation';

export default function Inscription() {
  const { theme } = useTheme();
  const router = useRouter();
  const { inscrire } = useAuth();
  const [formulaire, setFormulaire] = useState({ nomAffiche: '', courriel: '', motDePasse: '', confirmation: '' });
  const [erreurs, setErreurs] = useState({});
  const [erreurGenerale, setErreurGenerale] = useState(null);
  const [chargement, setChargement] = useState(false);

  const modifier = (champ) => (texte) => setFormulaire((precedent) => ({ ...precedent, [champ]: texte }));

  const soumettre = async () => {
    const validation = validerInscription(formulaire);
    setErreurs(validation.erreurs);
    if (!validation.valide) {
      setErreurGenerale(null);
      return;
    }
    setErreurGenerale(null);
    setChargement(true);
    try {
      await inscrire({
        nomAffiche: formulaire.nomAffiche.trim(),
        courriel: formulaire.courriel.trim().toLowerCase(),
        motDePasse: formulaire.motDePasse,
      });
      router.replace('/campagnes');
    } catch (e) {
      setErreurGenerale(messageErreur(e));
      setChargement(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.conteneur} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: theme.fond }}
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
      >
        <ChampTexte
          libelle="Nom affiché"
          valeur={formulaire.nomAffiche}
          onChangeText={modifier('nomAffiche')}
          erreur={erreurs.nomAffiche}
          maxLength={60}
        />
        <ChampTexte
          libelle="Courriel"
          valeur={formulaire.courriel}
          onChangeText={modifier('courriel')}
          erreur={erreurs.courriel}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <ChampTexte
          libelle="Mot de passe (8 caractères minimum)"
          valeur={formulaire.motDePasse}
          onChangeText={modifier('motDePasse')}
          erreur={erreurs.motDePasse}
          secureTextEntry
        />
        <ChampTexte
          libelle="Confirmer le mot de passe"
          valeur={formulaire.confirmation}
          onChangeText={modifier('confirmation')}
          erreur={erreurs.confirmation}
          secureTextEntry
        />
        {erreurGenerale ? <Text style={[styles.erreur, { color: theme.danger }]}>{erreurGenerale}</Text> : null}
        <Bouton titre="Créer mon compte" onPress={soumettre} chargement={chargement} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
  },
  contenu: {
    padding: 24,
  },
  erreur: {
    marginBottom: 16,
  },
});
