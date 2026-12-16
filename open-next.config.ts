// Configuration de l'adaptateur Cloudflare (OpenNext).
// Le site n'utilise pas de revalidation (ISR) : les pages pré-générées sont servies
// depuis les fichiers statiques du Worker, sans base de cache supplémentaire.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
