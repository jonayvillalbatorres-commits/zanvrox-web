// Daily maintenance for quote requests and demo access (Vercel Cron).
// Requires CRON_SECRET. See src/server/commercial/maintenance.js.
import { createCommercialMaintenanceHandler } from '../src/server/commercial/maintenance.js';

export default createCommercialMaintenanceHandler();
