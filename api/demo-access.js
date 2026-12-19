// Passwordless demo access: POST { action: 'request' | 'activate', ... }.
// Answers 503 until the commercial project, Resend and the ERP demo
// provisioner are activated (see docs/demo-erp-integration.md).
import { createDemoAccessHandler } from '../src/server/demo/demoRuntime.js';

export default createDemoAccessHandler();
