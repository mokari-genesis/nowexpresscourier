# Prime Now Express (mobile)

Expo (React Native) app for iOS and Android with two kinds of users:

- **Bodega** (warehouse staff): photograph the label, review the extracted data, and add
  the package to the active manifest.
- **Cliente**: the client portal from prime-web. Mi cuenta (casillero, Miami address,
  counters), Mis paquetes (pending/delivered, charges, documents), Pre-alertar paquete,
  and Perfil (account and delivery settings).

The signed-in user's `role` decides which part of the app is reachable (`Stack.Protected`
in `src/app/_layout.tsx`). It comes from `usuarios.type` (the same value as the Cognito
`profile` attribute), mapped in `src/features/auth/roles.ts`: `warehousemiami` opens the
warehouse app and `cliente` the client portal. Everyone else is rejected at sign-in.

## Login

`EXPO_PUBLIC_AUTH_MODE` picks how login works. Both variables are read when the bundle is
built, so restart Metro (or republish) after changing them.

- **`cognito`**: signs in against the legacy "prime" user pool (shared with prime-web)
  through the `primeMobile` app client, then calls `GET /api/users/me` on
  `server/services/api` to get the role and casillero. Tokens are kept in
  `expo-secure-store` and the ID token is renewed automatically. Requires
  `EXPO_PUBLIC_API_URL`, the API base URL including the stage (e.g.
  `https://xxxx.execute-api.us-east-1.amazonaws.com/dev`).
- **anything else (default)**: the demo accounts below, so the app works in Expo Go
  without a backend.

```bash
EXPO_PUBLIC_AUTH_MODE=cognito EXPO_PUBLIC_API_URL=https://…/dev pnpm start
```

Package and client data still come from in-memory mocks in `src/features/packages/api.ts`
and `src/features/client/api.ts`. Demo accounts:

| Email                               | Password      | Profile          | Result          |
| ----------------------------------- | ------------- | ---------------- | --------------- |
| `kevin.morales@primenowexpress.com` | `bodega2026`  | `warehousemiami` | Warehouse app   |
| `andrea.lopez@gmail.com`            | `cliente2026` | `cliente`        | Client portal   |
| `laura.mejia@primenowexpress.com`   | `admin2026`   | `admin`          | Access rejected |

## Run it

```bash
pnpm install
pnpm start        # then press i (iOS simulator), a (Android emulator) or scan the QR code
```

The iOS simulator has no camera. Pressing the shutter still runs the mocked label reader,
and the review screen shows a sample label instead of a photo. Use a physical device to
test the real camera.

In development builds the camera screen shows a **Simular error de lectura** toggle to
exercise the unreadable-label flow.

## Checks

```bash
pnpm typecheck
pnpm lint
npx expo-doctor
```

## Structure

```
src/
  app/                 Expo Router screens (one file per route)
    _layout.tsx        Providers + auth-gated stack
    login.tsx
    index.tsx          Home: active manifest, counters, recent packages
    manifests.tsx      Manifest picker (modal)
    scan.tsx           Camera + label reading
    review.tsx         Editable extracted fields
    success.tsx
    read-error.tsx
    client/            Client portal (role = client)
      (tabs)/          Mi cuenta, Mis paquetes, Pre-alertar, Perfil
      package/[id].tsx Package detail, charges and documents
  features/
    auth/              Session (mock; to be replaced by Cognito)
    intake/            In-progress scan state and review field rules
    packages/          Warehouse types, mock API and TanStack Query hooks
    client/            Client types, mock API and TanStack Query hooks
  shared/              Theme, formatting helpers, UI primitives
```

To connect the real backend, replace the functions in `src/features/packages/api.ts` and
`src/features/client/api.ts`; the screens only depend on the hooks in `queries.ts`.

## Sharing a test version (Expo Go)

The project lives on Expo as
[`@mokari/prime-now-express`](https://expo.dev/accounts/mokari/projects/prime-now-express).
Testers open it in **Expo Go** on iPhone; no Apple Developer account is needed.

1. Testers create a free account at expo.dev and you invite them to the `mokari`
   organization (expo.dev → mokari → Settings → Members). On iOS, Expo Go only opens
   projects of organizations the signed-in user belongs to.
2. Testers install Expo Go from the App Store and sign in with that account.
3. They open the project from the Expo Go home screen, or scan the QR code on the update
   page in the EAS dashboard.

Publish a new version after changes (testers get it the next time they open the app):

```bash
pnpm share:preview "Qué cambió"
```

The iOS `runtimeVersion` uses the `sdkVersion` policy so Expo Go can load the updates. Switch
it to `appVersion` or `fingerprint` once there are real EAS builds.

## Builds

Use EAS (`npx eas-cli@latest build`) for store and internal builds. Bundle identifiers are
`com.primenowexpress.registro` on both platforms (see `app.json`).
