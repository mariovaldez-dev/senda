import { setWorkerUrl } from 'maplibre-gl';

export const OPENFREEMAP_DARK_STYLE =
  'https://tiles.openfreemap.org/styles/liberty';

let workerConfigured = false;

/**
 * Points MapLibre GL to the static worker in /public so Next.js Turbopack
 * never fails to resolve the bundled WebWorker URL.
 */
export function ensureMapLibreWorker(): void {
  if (workerConfigured || typeof window === 'undefined') {
    return;
  }
  setWorkerUrl('/maplibre-gl-worker.mjs');
  workerConfigured = true;
}
