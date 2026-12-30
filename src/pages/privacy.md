---
layout: ../layouts/Text.astro
locale: fr
page: privacy
title: Politique de confidentialité
description: Ce que Planar garde sur ton téléphone, ce qui peut en sortir, et ce que mesure le site flyplanar.app.
updated: 2026-12-30
---

## En bref

Planar ne crée pas de compte. Le seul serveur que nous exploitons est le relais du partage entre amis : l’app ne le contacte que si tu partages tes vols ou suis ceux d’un ami, et il ne peut pas lire ces vols. Par défaut, les vols, traces GNSS, réglages, relevés de capteurs et cartes téléchargées restent sur le téléphone. Quand tu connectes une instance Planar, la sauvegarde automatique s’active par défaut et les vols et traces terminés sont envoyés à l’instance que tu as choisie. Tu peux la désactiver dans Réglages → Instance Planar. La position GNSS en direct reste sur le téléphone.

Le site flyplanar.app, lui, compte ses visites, sans cookie.

## Données conservées sur le téléphone

L’application conserve les vols et les aéroports que tu ajoutes, les traces et leurs statistiques, les réglages, les cartes téléchargées et, si tu l’actives, les relevés bruts des capteurs. Chaque trace garde ses positions et, si le téléphone la mesure, la pression cabine. Les cartes d’embarquement sont lues localement depuis la caméra, une image ou Wallet ; leur contenu n’est pas envoyé par Planar. Les données restent jusqu’à leur suppression dans l’application. Les sauvegardes iCloud ou Google du téléphone peuvent aussi en contenir si tu as activé la sauvegarde système.

Les logos de compagnies sont inclus dans l’app. Leur affichage se fait depuis les données locales et n’envoie aucune donnée. Les vols sauvegardés comprennent leur ligne locale complète, notamment les dates, aéroports, numéro, siège et champs de carnet disponibles. Les traces terminées comprennent leurs points enregistrés, leur résumé et les échantillons de batterie. Les traces simulées et le suivi en cours sont exclus.

La localisation sert à afficher et enregistrer la trace quand tu démarres le suivi. Les fichiers exportés ne quittent le téléphone que lorsque tu choisis une destination dans la feuille de partage.

## Requêtes réseau facultatives

Les fournisseurs et serveurs choisis reçoivent les informations nécessaires à la fonctionnalité demandée. Comme toute destination réseau, ils voient l’adresse IP de la connexion.

| Fonction | Informations envoyées |
|---|---|
| Recherche de trajet habituel | Numéro de vol vers adsbdb |
| Statut d’un vol | Numéro, date et aéroports vers le fournisseur configuré (AeroDataBox, FlightAware, AirLabs ou ton instance Planar) ; les clés AeroDataBox et FlightAware passent dans les en-têtes, tandis que l’API AirLabs exige sa clé dans l’URL |
| METAR et TAF | Codes d’aéroport vers AviationWeather.gov |
| Position ADS-B de l’avion suivi ou entrant | Immatriculation ou indicatif ICAO exact vers adsb.lol. Si un statut récent ne fournit ni l’un ni l’autre, les indicatifs possibles sont construits à partir du code compagnie et du numéro du vol ; adsbdb reçoit seulement le code compagnie, et uniquement s’il faut le convertir d’IATA en ICAO. Un statut FlightAware désactive cette recherche. La comparaison entre la position du téléphone et la position ADS-B se fait sur l’appareil. Les positions ADS-B peuvent manquer ou être anciennes ; elles restent uniquement dans la mémoire de l’app, ne sont jamais enregistrées et sont réutilisées au plus 90 secondes. |
| Photos d’avions (désactivées par défaut) | Immatriculation de l’avion des vols que tu ouvres vers Planespotters.net ; l’image est chargée directement depuis ses serveurs et n’est pas enregistrée sur le téléphone. Réglable dans Réglages → Affichage. |
| Plans d’aéroport | Coordonnées de l’aéroport vers le serveur Overpass configuré, quand tu prépares un vol ou zoomes sur un aéroport |
| Carte détaillée, en ligne | Index de la carte à l’ouverture des cartes des vols, des amis ou du carnet, puis coordonnées des zones que tu regardes en zoomant, vers OpenFreeMap ; jamais ta position GNSS |
| Cartes et relief | Requêtes vers la source de données configurée ; les coordonnées des tuiles de relief choisies à partir de la route enregistrée figurent dans les URL, mais la position GNSS courante n’est pas envoyée |
| Surveillance par notifications | Jeton Expo et détails du vol vers l’instance Planar que tu as configurée, puis le service Expo Push pour l’envoi. Automatique pour chaque vol que tu ajoutes et pour ceux des 7 prochains jours dès qu’une instance est connectée et que les notifications sont autorisées, même sans sauvegarde automatique ; pour l’arrêter, coupe les notifications de Planar ou déconnecte l’instance |
| Partage entre amis | Vols chiffrés sur le téléphone, jetons aléatoires et identifiant aléatoire du partage, vers le relais indiqué dans le lien (`relay.flyplanar.app`, sauf si tu en choisis un autre) |
| Statut du vol d’un ami | Numéro, date et aéroports de ce vol vers ton propre fournisseur de statut ou ton instance. L’instance garde la réponse 7 jours, puis dans ses copies quotidiennes jusqu’à leur remplacement (3 jours par défaut). Elle compte les demandes de chaque compte par jour, sans noter pour quel vol, et n’ajoute pas ce vol aux tiens |
| Sauvegarde Planar | Lignes complètes des vols et tracés terminés, avec leurs points, résumé et échantillons de batterie, vers l’instance Planar que tu as choisie |

Les numéros, dates et aéroports d’un vol ainsi que les immatriculations peuvent révéler un contexte de voyage et être considérés comme des données personnelles lorsqu’ils sont reliés à une personne. Les API de statut utilisées par l’application exigent ces valeurs dans des URL GET ; Planar ne transmet pas de nom, d’adresse e-mail ni de position GNSS courante dans ces requêtes. Lorsqu’une surveillance distante est activée, Expo Notifications envoie aussi au service Expo l’identifiant de l’appareil, les identifiants de l’application et du projet, et le jeton natif nécessaires à l’inscription aux notifications.

Ces services tiers traitent les requêtes selon leurs propres conditions et règles de conservation. Planar ne contrôle pas les journaux réseau qu’ils peuvent garder.

Les fournisseurs intégrés utilisent des connexions HTTPS. Ton instance Planar aussi, sauf si tu acceptes, après un avertissement, de la joindre en HTTP ou avec un certificat que ton téléphone ne reconnaît pas. En HTTP, ce que tu échanges avec elle n’est pas chiffré par l’app. Si tu remplaces la source des cartes par une URL personnalisée, vérifie la sécurité du service choisi. Les clés de fournisseur, le jeton d’accès et l’adresse de ton instance Planar sont conservés dans le stockage sécurisé du système d’exploitation via Expo SecureStore : trousseau iOS ou stockage Android chiffré par Android Keystore. Ils sont envoyés uniquement au service configuré quand la fonctionnalité correspondante le demande. Sur iOS, les éléments du trousseau peuvent survivre à la désinstallation puis à la réinstallation de l’app avec le même identifiant ; efface-les dans Réglages → Statut des vols et Réglages → Instance Planar.

## Partage entre amis

Le partage est facultatif et commence seulement quand tu crées un lien ou que tu touches « Suivre ».

**Ce que ton ami reçoit :** tes vols passés et à venir avec leur date, leur numéro, leurs aéroports et, s’ils sont enregistrés, l’heure de départ et la durée. Tu peux garder un vol privé. Ton siège, ta réservation, ta position, tes tracés et les statuts reçus d’un fournisseur ne sont pas partagés. Le prénom que tu donnes à un ami reste sur ton téléphone.

**Ce que le relais garde :** des paquets chiffrés, l’identifiant aléatoire du partage, les empreintes SHA-256 des jetons et de l’invitation, la date d’expiration du lien tant qu’il n’a pas servi, le jour où ton ami a rejoint le partage, le jour du dernier passage de chacun et le nombre de mises à jour des paquets. La clé de lecture est dans le lien que tu envoies, dans une partie que les navigateurs ne transmettent pas : ni le relais ni son hébergement ne peuvent lire tes vols. Il ne connaît ni ton nom, ni ton adresse e-mail.

**Adresse IP :** le relais l’utilise en mémoire, sous forme d’empreinte, pour limiter les abus. Il ne l’enregistre pas et ne l’écrit dans aucun journal. Le relais est derrière Cloudflare, notre sous-traitant, qui voit l’adresse IP, l’heure, la taille des échanges et les jetons, et peut traiter ces données hors de l’Union européenne selon ses [engagements de protection des données](https://www.cloudflare.com/cloudflare-customer-dpa/).

**Durées :** un lien non utilisé expire après 7 jours. Quand l’un de vous arrête, les paquets sont effacés dès que le relais reçoit la demande (tout de suite, ou au retour du réseau) ; un partage dont l’un des deux téléphones n’est pas venu depuis un an s’arrête aussi. Dans tous les cas, l’identifiant, les empreintes et les dates du partage restent encore 60 jours pour prévenir l’autre téléphone. Sur le téléphone de ton ami, tes vols disparaissent à sa prochaine connexion, ou après 30 jours sans nouvelles du relais. Une capture d’écran faite avant ne peut pas être reprise.

**Les vols de tes amis** restent à part sur ton téléphone : ils n’entrent ni dans ton carnet, ni dans l’export, ni dans la sauvegarde sur une instance. La sauvegarde système du téléphone peut les contenir.

**Pour arrêter :** Vols → Amis → l’ami → « Retirer cet ami », ou Réglages → Mes données → tout effacer. Sans réseau, la demande est gardée et envoyée dès que possible. Si tu désinstalles l’app avant, l’accès de ton ami n’est pas coupé ; réinstalle Planar sur le même iPhone pour que l’app termine ces partages. Si tu changes de téléphone, les clés des partages peuvent ne pas suivre : l’app te le dit, et seul ton ami peut alors couper l’accès, en te retirant de ses amis.

Si toi ou ton ami choisissez un autre relais, c’est la personne qui l’héberge qui en est responsable.

## Le site flyplanar.app

**Mesure d’audience :** nous comptons les visites avec Cloudflare Web Analytics. Cet outil relève la page ouverte, le site d’où tu viens, ton pays, le type d’appareil, le système, le navigateur et le temps d’affichage. Il n’utilise pas de cookie, n’enregistre rien sur ton appareil et ne te suit pas d’une visite à l’autre. Il nous dit si la page est lue et si elle s’affiche vite (intérêt légitime). Un bloqueur de publicité suffit à l’arrêter, et le site marche pareil.

**Hébergement :** les pages sont servies par Cloudflare, notre sous-traitant, qui voit ton adresse IP comme tout hébergeur. Il peut traiter ces données hors de l’Union européenne selon ses [engagements de protection des données](https://www.cloudflare.com/cloudflare-customer-dpa/).

**Sur ton appareil :** le navigateur garde une copie des pages, pour qu’elles s’ouvrent sans réseau. Elle disparaît quand tu effaces les données du site.

## Conservation et suppression

Les traces restent dans le Carnet jusqu’à leur suppression. Les réponses de statut de vol sont conservées au plus 7 jours et les plans d’aéroport téléchargés peuvent être réutilisés pendant 30 jours. Quand tu supprimes un vol ou une trace précis, l’app met la demande en attente sur le téléphone et l’envoie à la prochaine synchronisation ; l’instance place alors l’élément dans sa corbeille, 30 jours par défaut selon sa configuration. Le reset « supprimer les vols et les traces » ou « tout effacer » vide la file locale sans supprimer les sauvegardes de l’instance. Les données déjà sauvegardées restent disponibles pour une récupération après reconnexion.

Une surveillance sur une instance Planar est supprimée quand l’instance reçoit un statut terminal ou une demande de suppression de l’app ; sans l’un ni l’autre, elle reste au plus 24 heures après l’heure d’arrivée prévue. Si le téléphone est hors ligne au moment de la suppression, Planar n’enregistre pas la demande de suppression de surveillance pour plus tard : l’instance peut garder la surveillance jusqu’à son expiration, au plus 24 heures après l’arrivée prévue. L’instance effectue au plus trois contrôles complémentaires, environ 30 minutes, 90 minutes et 3 heures après l’arrivée estimée, ou prévue si l’estimation manque.

Dans Réglages → Mes données, tu peux exporter un fichier JSON lisible contenant les vols, les tracés avec leurs points, les réglages non secrets et la version du format. La feuille de partage permet de choisir une destination ; Planar supprime son fichier temporaire après le partage. Les clés des fournisseurs ne sont jamais incluses.

Le même écran permet de supprimer les cartes hors ligne téléchargées sans supprimer les vols, de supprimer les vols, tracés et points sans supprimer les réglages ni la carte du monde intégrée, ou de tout effacer. L’effacement complet supprime aussi les réglages persistés, les clés du stockage sécurisé, les cartes téléchargées, les fichiers de suivi bruts et temporaires, le rapport de crash local, les notifications programmées et les données locales du widget et d’une activité en direct restante. Les bases de données de référence intégrées à l’app restent. Les sauvegardes de l’instance ne sont pas supprimées et peuvent être récupérées après une nouvelle connexion. Chaque suppression est définitive localement et ne peut pas commencer pendant un suivi en cours. Il termine aussi tes partages entre amis ; si le relais est injoignable, seuls l’adresse du relais, l’identifiant aléatoire et le jeton de chaque partage restent sur le téléphone, sans la clé de lecture, le temps de transmettre la demande.

L’effacement complet demande aussi à l’instance Planar configurée de supprimer les surveillances distantes, mais ne supprime pas les vols et les traces déjà sauvegardés. Si le réseau est indisponible, la demande de suppression de surveillance n’est pas mise en attente et l’instance peut garder la surveillance jusqu’à son expiration, au plus 24 heures après l’arrivée prévue ; l’administrateur de l’instance contrôle ses sauvegardes et journaux. Les données déjà copiées vers une destination de partage et les sauvegardes iCloud ou Google du téléphone ne sont pas supprimées par Planar. La suppression ou désinstallation de l’application ne supprime pas automatiquement les données sauvegardées sur l’instance distante ni les sauvegardes du système d’exploitation.

## Tes droits

MetrixMedia est responsable du traitement pour le relais `relay.flyplanar.app` et pour le site flyplanar.app. Le relais sert à fournir le partage que tu demandes et, pour les adresses IP, à protéger le service contre les abus (intérêt légitime). Nous ne vendons aucune donnée et n’en utilisons aucune pour la publicité.

Tu peux demander l’accès à tes données, leur rectification, leur effacement ou leur limitation, ou t’opposer à leur traitement, à l’adresse ci-dessous. Le relais ne sait pas qui tu es : pour retrouver un partage, il faut son identifiant, que seuls vos deux téléphones possèdent. Le plus rapide est de l’effacer depuis l’app. Tu peux aussi saisir la [CNIL](https://www.cnil.fr/fr/plaintes) ou l’autorité de ton pays.

Pour une instance Planar, c’est la personne qui l’héberge qui est responsable des données qu’elle contient.

## Permissions, publicité et contact

La localisation est utilisée pour le suivi que tu démarres. La caméra ou une image servent à lire une carte d’embarquement. Les notifications servent aux rappels locaux et, si une instance Planar est connectée, aux changements de tes vols à venir. Planar n’inclut pas de publicité ciblée ni d’outil d’analyse d’audience dans son code applicatif.

**Éditeur :** MetrixMedia.  
**Contact confidentialité :** [app@metrixmedia.fr](mailto:app@metrixmedia.fr)
