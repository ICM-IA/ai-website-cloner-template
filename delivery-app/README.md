# Delivery Confirm

App mobile-first para que los deliveries confirmen entregas contra GoHighLevel.

## Desarrollo

```bash
npm install
cp .env.example .env   # completar valores
npm run dev            # front en :5173
```

Para probar las funciones `/api/*` localmente, usar `vercel dev`.

## Tests

```bash
npm run test
npm run typecheck
```

## Deploy (Vercel)

1. Importar `delivery-app/` como proyecto en Vercel.
2. Crear un store de Vercel KV y vincularlo (crea `KV_REST_API_*`).
3. Cargar las variables de entorno de `.env.example`.
4. Deploy.

## Configuración de negocio

- Locales y slots: `src/config/locales.ts` (ajustar tags a los de GHL).
- Códigos de acceso: env `CODE_ENTRE_RIOS`, `CODE_EDISON`.
- Edison asigna `dely 1` / `dely 2` por orden de llegada del día (reinicia a
  medianoche según `APP_TIMEZONE`). Entre Ríos usa siempre `dely 1`.
- El tag de local (`local edison` / `local entre rios`) se combina con el de
  slot y con `en camino` para filtrar los envíos de cada delivery.
