export const choisirVersion = (versionLocale, versionServeur) => {
    return versionLocale > versionServeur ? versionLocale : versionServeur;
};