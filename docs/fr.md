# NIU (scooters)

Batterie, autonomie et état de vos scooters électriques NIU, lus depuis le cloud NIU.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **NIU (scooters)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et connectez-vous avec le compte de l'application mobile NIU :

- **Compte NIU** : l'e-mail ou le numéro de téléphone du compte ;
- **Mot de passe** : stocké comme secret, envoyé à NIU haché (MD5), jamais journalisé ;
- **Indicatif téléphonique du pays** : celui du compte (33 France, 49 Allemagne, 34 Espagne) ;
- **Intervalle de rafraîchissement** : fréquence de lecture du cloud NIU (60 s minimum, 300 s par défaut) ;
- **Seuil de batterie faible** : niveau sous lequel le déclencheur _Batterie faible_ se déclenche.

Le bouton **Tester la connexion NIU** vérifie le compte. NIU n'a pas d'API locale : l'intégration passe uniquement par le cloud, Gladys a donc besoin d'un accès à Internet.

## Utilisation

Lancez une recherche dans Gladys : chaque scooter du compte apparaît comme un appareil avec sa **batterie** (%), son état de **charge**, sa **vitesse** (km/h), son **autonomie** estimée (km) et son état **verrouillé**. Ajoutez-les à vos tableaux de bord. Les états sont rafraîchis à l'intervalle configuré.

## Scènes et tableaux de bord

**Déclencheurs** (filtrables sur un scooter ; variables : `scooter_name`, `battery_level`) : _Charge démarrée_, _Charge terminée_, _Batterie faible_, _Scooter hors ligne_. Ils se déclenchent une fois par changement, jamais à la première lecture après un démarrage.

**Action** : _Actualiser les scooters_ lit le cloud tout de suite et renvoie le nombre de scooters lus.

**Widget** _Scooters NIU_ : batterie en direct de chaque scooter, liste d'état (en charge, verrouillé, hors ligne) et bouton actualiser.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-niu-scooters/issues). Cette intégration n'est pas affiliée à NIU ; elle utilise l'API privée de l'application NIU, qui peut changer sans préavis.
