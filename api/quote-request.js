// ZANVROX Studio quote requests: POST { action: 'create' | 'finalize', ... }.
// Separate from api/contact-lead.js (ERP/Workforce leads). Logic and
// configuration: src/server/quote/. Returns 503 until the commercial
// Supabase project and Resend sending are activated (see continuity.md).
import { createQuoteRequestHandler } from '../src/server/quote/quoteRuntime.js';

export default createQuoteRequestHandler();
