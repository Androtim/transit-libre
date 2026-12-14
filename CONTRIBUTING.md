# Contribuer à Transit Libre

Merci pour votre intérêt pour **Transit Libre** ! Voici comment contribuer proprement au projet.

## Prérequis

- **Node.js** 22+ (24 recommandé pour `@capacitor/cli` v9)
- **npm** 10+
- (Optionnel) **Android Studio / JDK** si vous souhaitez compiler l'APK Android

## Workflow Git

1. **Forkez** le dépôt puis clonez votre fork.
2. Créez une branche dédiée depuis `main` :
   - `fix/<nom>` pour un correctif
   - `feat/<nom>` pour une fonctionnalité
   - `chore/<nom>` pour la configuration / CI / documentation
3. Faites des commits clairs et ciblés.
4. Vérifiez localement avant d'ouvrir votre Pull Request :

```bash
npm ci
npm run typecheck
npm test
npm run build
```

5. Ouvrez une **Pull Request** vers `main` en décrivant vos changements et en liant l'Issue associée si applicable.

## Développement local

```bash
npm install
npm run dev
```

## Build Android (Capacitor)

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
