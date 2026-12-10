import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/themeContext';
import { appliquerDegats, appliquerSoins, calculerMonteeNiveau } from '../utils/pointsDeVie';
import Bouton from './Bouton';
import ChampTexte from './ChampTexte';

export default function GestionPV({ personnage, onModifier, enCours }) {
  const { theme } = useTheme();
  const [montant, setMontant] = useState('');
  const [erreur, setErreur] = useState(null);
  const montee = calculerMonteeNiveau(personnage);

  const lireMontant = () => {
    const valeur = Number(montant);
    if (!Number.isInteger(valeur) || valeur < 1) {
      setErreur('Entrez un nombre entier positif.');
      return null;
    }
    setErreur(null);
    return valeur;
  };

  const subirDegats = async () => {
    const valeur = lireMontant();
    if (valeur === null) return;
    await onModifier({ pvActuels: appliquerDegats(personnage.pvActuels, valeur) });
    setMontant('');
  };

  const recevoirSoins = async () => {
    const valeur = lireMontant();
    if (valeur === null) return;
    await onModifier({ pvActuels: appliquerSoins(personnage.pvActuels, personnage.pvMax, valeur) });
    setMontant('');
  };

  const monterDeNiveau = () => onModifier(montee);

  return (
    <View style={[styles.carte, { backgroundColor: theme.surface, borderColor: theme.bordure }]}>
      <Text style={[styles.titre, { color: theme.texte }]}>Points de vie</Text>
      <ChampTexte
        libelle="Montant"
        valeur={montant}
        onChangeText={setMontant}
        erreur={erreur}
        keyboardType="number-pad"
        placeholder="ex. 7"
      />
      <View style={styles.ligne}>
        <View style={styles.colonne}>
          <Bouton
            titre="Dégâts"
            variante="danger"
            onPress={subirDegats}
            desactive={enCours || personnage.pvActuels === 0}
          />
        </View>
        <View style={styles.colonne}>
          <Bouton
            titre="Soins"
            variante="secondaire"
            onPress={recevoirSoins}
            desactive={enCours || personnage.pvActuels === personnage.pvMax}
          />
        </View>
      </View>
      {montee ? (
        <View style={styles.montee}>
          <Bouton
            titre={`Monter au niveau ${montee.niveau} (+${montee.pvMax - personnage.pvMax} PV max)`}
            onPress={monterDeNiveau}
            chargement={enCours}
          />
        </View>
      ) : (
        <Text style={[styles.aide, { color: theme.texteSecondaire }]}>Niveau maximal atteint.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  titre: {
    fontWeight: '700',
    marginBottom: 8,
  },
  ligne: {
    flexDirection: 'row',
    gap: 8,
  },
  colonne: {
    flex: 1,
  },
  montee: {
    marginTop: 8,
  },
  aide: {
    marginTop: 8,
    textAlign: 'center',
  },
});
