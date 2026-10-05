# SvinGott

En svensk Expo-app för att hålla koll på kylskåpet, hitta recept och följa matlagningssteg. Kyl, favoriter och historik sparas lokalt på enheten.

## Kör lokalt

```bash
npm install
npx expo start
```

Skanna QR-koden med Expo Go på en telefon. För en fristående testversion används EAS-profilen `preview`.

## Kontroller

```bash
npm run typecheck
npx expo-doctor
npx expo export --platform ios
npx expo export --platform android
```

`npm audit` rapporterar för närvarande sårbarheter i Expo/Metro-verktygskedjan och Tailwind CSS 3. En kompatibel automatisk fix finns inte utan större versionsbyten; uppdatera dessa paket kontrollerat före publik release.

## Inför App Store och Google Play

- Byt `ios.bundleIdentifier` och `android.package` i `app.json` till identifierare som du äger och har kontrollerat är lediga.
- Ersätt Expo-mallens ikoner i `assets/` med appens slutliga ikoner och splash-material.
- Skapa eller länka ett EAS-projekt med `npx eas-cli init` och kontrollera att projekt-ID:t läggs till i Expo-konfigurationen.
- Skapa butikskonton, fyll i integritetspolicy, supportuppgifter, åldersklassning och butikstexter.
- Bygg med `npx eas-cli build --platform ios --profile production` respektive `npx eas-cli build --platform android --profile production`.
- Skicka in byggen via App Store Connect och Google Play Console. Konton och godkännande behövs från respektive butik.

Receptbilderna hämtas från Unsplash och kräver internetanslutning. Receptdata och appens övriga funktioner fungerar lokalt utan konto eller backend.