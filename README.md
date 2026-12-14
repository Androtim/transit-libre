# Transit Libre

Application mobile de transports en commun (bus, métro, tramway) inspirée de **Transit**, **100 % gratuite et sans abonnement** (toutes les lignes, horaires complets, itinéraires, mode GO et thèmes personnalisés débloqués).

## Télécharger l'application Android (APK)

👉 [**Télécharger la dernière version (`Transit-Libre.apk`)**](https://github.com/RUIZ-Enrique-25002136/transit-libre/releases/latest)

## Fonctionnalités

- **Carte interactive OpenStreetMap** avec véhicules animés en direct et géolocalisation GPS
- **Toutes les lignes à proximité débloquées** avec comptes à rebours en temps réel et changement de direction en un tap
- **Horaires complets** (05h–00h, semaine et week-end) et liste complète des arrêts
- **Calculateur d'itinéraire multimodal** (marche + bus/métro/tram + correspondances)
- **Navigation étape par étape (Mode GO)** avec alertes de descente
- **Découverte automatique des arrêts & lignes** via OpenStreetMap (Overpass API) + réseaux intégrés hors-ligne (Paris, Lyon, Marseille, Toulouse, Montréal)
- **Personnalisation complète** : modes Clair / Sombre / OLED, 5 couleurs d'accent, 6 icônes

## Développement local (PWA)

```bash
npm install
npm run dev
```

Build de production :

```bash
npm run build
```

## Compiler l'APK Android (Capacitor)

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
