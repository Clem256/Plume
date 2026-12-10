# Plume

**Plume** est un éditeur Markdown de bureau léger, pensé d’abord pour Linux. Il doit permettre d’ouvrir un fichier `.md` au double-clic, de le lire confortablement, de le modifier et de l’enregistrer sans fonctionnalités superflues.

> Projet en démarrage : les fonctionnalités ci-dessous décrivent la cible du MVP et ne sont pas encore nécessairement implémentées.

## Objectifs

- Rester léger et rapide au lancement.
- Fonctionner sur CachyOS, Arch Linux et, à terme, les principales distributions Linux.
- S’intégrer au bureau Linux pour ouvrir les fichiers Markdown depuis le gestionnaire de fichiers.
- Garder une interface simple, centrée sur le document.

## Stack envisagée

- **Tauri 2** pour l’application de bureau et le pont avec le système.
- **Rust** pour la logique native et les opérations sur les fichiers.
- **HTML, CSS et TypeScript sans framework** pour l’interface initiale.
- **`pulldown-cmark`** pour convertir le Markdown en HTML côté Rust.
- Pas de CodeMirror pour le MVP : commencer avec une zone d’édition native simple. Un éditeur spécialisé pourra être évalué plus tard si nécessaire.

Sous Linux, Tauri s’appuie sur **WebKitGTK**. Son installation peut être requise pour le développement ou selon le format de distribution choisi.

## Fonctionnalités du MVP

- [ ] Ouvrir un fichier `.md` ou `.markdown` passé à l’application, notamment depuis un double-clic.
- [ ] Créer un nouveau document Markdown, notamment avec `Ctrl+N`.
- [ ] Éditer le contenu dans une zone de texte simple.
- [ ] Afficher un aperçu Markdown lisible, avec possibilité de basculer entre édition et aperçu.
- [ ] Enregistrer un document existant avec `Ctrl+S`.
- [ ] Proposer « Enregistrer sous… » pour enregistrer un nouveau document, avec `.md` comme extension par défaut.
- [ ] Afficher l’état non enregistré du document.
- [ ] Avertir avant de quitter ou de fermer le document si des modifications ne sont pas enregistrées.
- [ ] Gérer proprement les erreurs de lecture et d’écriture, avec un message compréhensible.
- [ ] Ajouter l’intégration Linux (`.desktop` et association MIME) pour proposer Plume comme application pour les fichiers Markdown.

## Hors périmètre du MVP

- Édition collaborative ou synchronisation cloud.
- Gestion avancée de bibliothèques et de dossiers de notes.
- Extensions, plugins ou fonctionnalités de type wiki.
- Éditeur enrichi complexe.
- Mise en forme personnalisée du Markdown au-delà d’un aperçu lisible.

## Sécurité de l’aperçu

L’aperçu ne doit pas exécuter de contenu actif provenant du document. Le HTML brut intégré au Markdown doit être désactivé ou nettoyé avant affichage. Les liens et images locaux devront être traités avec prudence et ne pas permettre l’accès arbitraire au système de fichiers.

## TODO

### Mise en place

- [ ] Créer le squelette Tauri 2 + Rust avec une interface TypeScript minimale.
- [ ] Définir les commandes Tauri strictement nécessaires et leurs permissions.
- [ ] Choisir et documenter les commandes de développement et de build.

### Édition et aperçu

- [ ] Ajouter l’ouverture d’un fichier transmis au lancement.
- [ ] Ajouter l’édition du texte et le suivi des modifications.
- [ ] Générer l’aperçu avec `pulldown-cmark`.
- [ ] Désactiver ou sécuriser le HTML brut dans les documents.
- [ ] Ajouter la sauvegarde et le raccourci `Ctrl+S`.
- [ ] Prévenir les pertes de modifications non enregistrées.

### Intégration et distribution Linux

- [ ] Enregistrer l’application comme gestionnaire de fichiers Markdown (`.desktop` et MIME).
- [ ] Vérifier le lancement par double-clic avec un chemin contenant des espaces et des caractères accentués.
- [ ] Tester sur CachyOS/Arch Linux.
- [ ] Documenter les dépendances Linux, dont WebKitGTK.
- [ ] Évaluer les formats de distribution : paquet Arch/AUR, AppImage ou Flatpak.

### Qualité

- [ ] Ajouter des tests pour le rendu Markdown et les opérations sur les fichiers.
- [ ] Tester les fichiers vides, volumineux, illisibles et en lecture seule.
- [ ] Documenter l’installation, l’utilisation et les limites connues.

## Développement

Le projet est en phase de cadrage ; les instructions de compilation seront ajoutées avec le squelette de l’application.

## Licence

Aucune licence n’a encore été choisie. Le dépôt étant privé, les conditions de réutilisation restent à définir.
