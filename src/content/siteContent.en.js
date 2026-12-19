const siteContentEn = {
  locale: 'en',
  localeLabel: 'English',
  labels: {
    menu: 'Menu',
    bookDemo: 'Guided walkthrough',
    tryDemo: 'Try ZANVROX',
    getTechnicalBrief: 'Contact team',
    reviewResources: 'View resources',
    language: 'Language',
    requestQuote: 'Talk to sales',
    login: 'Log in',
    requestBeta: 'Request beta',
    support: 'Support',
  },
  navItems: [
    { label: 'Home', path: '/' },
    { label: 'ERP', path: '/erp' },
    { label: 'Workforce', path: '/workforce' },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Resources', path: '/resources' },
    { label: 'Security', path: '/security' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ],
  // Used only on the workforce.zanvrox.com host (see src/utils/workforceHost.js).
  // Keeps Workforce navigation from being crowded by ERP-only links while
  // staying on the same build/brand as zanvrox.com.
  workforceNav: {
    items: [
      { label: 'Workforce', path: '/workforce' },
      { label: 'Features', path: '/workforce#features' },
      { label: 'Restaurants', path: '/workforce/restaurants' },
      { label: 'Pricing', path: '/workforce/pricing' },
      { label: 'Beta', path: '/workforce/beta' },
      { label: 'Security', path: '/security' },
    ],
    erpLink: { label: 'ZANVROX ERP', path: '/erp' },
  },
  brand: {
    name: 'ZANVROX',
    tagline: 'Canadian operations ERP for growing SMBs',
    oneLiner:
      'Finance, inventory, payroll workflows, and operational control in one ERP built for Canadian SMB teams.',
  },
  pages: {
    home: {
      heroKicker: 'Built for Canadian small businesses',
      heroTitle:
        'Your whole business. Finally in one place.',
      heroSubtitle:
        'Finance, employees, inventory, schedules and operations — connected in one simple system so you can spend less time managing software and more time running your business.',
      heroPrimaryCta: { label: 'See how ZANVROX works', path: '/#product-overview' },
      heroSecondaryCta: { label: 'Try ZANVROX', path: '/resources#demo-environment' },
      heroPreview: {
        title: 'Your business at a glance',
        caption: 'One connected workspace',
        callouts: [
          { status: 'ready', text: 'Finance ready' },
          { status: 'ready', text: 'Operations connected' },
        ],
      },
      video: {
        title: 'See your business come together',
        subtitle:
          'A short walkthrough of finance, operations, Canadian tax flows, and payroll readiness.',
        windowLabel: 'Product video',
        duration: '90 sec',
        overlayLabel: 'Watch ZANVROX in action',
        fallbackLabel: 'Poster preview available',
        hasRealVideo: true,
        chapters: [
          'Accounting and invoicing',
          'Inventory and warehouse',
          'Production planning',
          'Tax dashboard',
          'Payroll workbench',
          'Reports and approvals',
        ],
        primaryCta: { label: 'Explore ZANVROX', path: '/erp' },
        secondaryCta: { label: 'Try it yourself', path: '/resources#demo-environment' },
      },
      trustSignals: [
        'Provider-backed official workflows remain intact where required.',
        'Governed changes with approvals and audit trails.',
        'Self-setup path for smaller teams with optional guided implementation.',
        'Built for Canadian operational requirements without overclaiming compliance.',
      ],
      statusBadges: [
        { status: 'ready', text: 'Accounting, invoicing, expenses, and reporting' },
        { status: 'ready', text: 'Inventory, warehouse, and BOM workflows' },
        { status: 'ready', text: 'Canadian tax workflow support' },
        { status: 'ready', text: 'Payroll add-on with year-end workbench' },
        { status: 'locked', text: 'Governance and auditability controls' },
        { status: 'ready', text: 'Self-setup onboarding path' },
      ],
      productLines: {
        eyebrow: 'One platform, two ways to start',
        title: 'Two ways to run your business with ZANVROX',
        subtitle:
          'Start with Workforce for frontline shift operations, ZANVROX ERP for finance and business operations, or both together.',
        cards: [
          {
            name: 'ZANVROX ERP',
            headline: 'Finance, inventory, purchasing and operations in one connected platform.',
            cta: { label: 'Explore ERP', path: '/erp' },
          },
          {
            name: 'ZANVROX Workforce',
            headline: 'Clock in, schedules, tasks and timesheets for frontline teams.',
            cta: { label: 'Explore Workforce', path: '/workforce' },
          },
        ],
        note: 'Start with Workforce. Add the ERP when you need it. Already running your business on ZANVROX? Workforce comes included with Operations.',
      },
      evaluationPath: {
        eyebrow: 'See it. Try it. Decide.',
        title: 'No sales call required to see if it fits.',
        subtitle: 'Explore the product on your own. Ask for help only when you want it.',
        cards: [
          {
            title: '1. See it in action',
            body: 'Start with the product video to understand how finance, operations, tax, and payroll fit together.',
          },
          {
            title: '2. Explore what you need',
            body: 'Review feature groups, screenshots, and governance controls by module and business process.',
          },
          {
            title: '3. Try ZANVROX yourself',
            body: 'Use the browser-based workspace with fictional data to validate navigation, role fit, and workflow coverage.',
          },
          {
            title: '4. Talk to us when you are ready',
            body: 'Use the optional contact or demo form once your team has a concrete evaluation question.',
          },
        ],
      },
      screenshots: {
        eyebrow: 'Screens and workflows',
        title: 'Screens designed to show real operational coverage',
        subtitle:
          'Each section below is ready for real screenshots and uses product previews when a final screenshot is not available yet.',
        items: [
          {
            title: 'Canadian tax dashboard',
            body: 'Track filing readiness, tax families, and close controls from one finance view.',
            previewType: 'reports',
            imageKey: 'taxDashboard',
            imageAlt: 'Canadian tax dashboard inside ZANVROX ERP',
          },
          {
            title: 'Inventory management',
            body: 'See stock positions, warehouse movement, and lot-aware visibility without leaving the ERP.',
            previewType: 'inventory',
          },
          {
            title: 'Production planning',
            body: 'Review BOM-linked production orders, material consumption, and execution progress in one surface.',
            previewType: 'production',
          },
          {
            title: 'Financial reporting',
            body: 'Move from operational activity into management reporting without stitching tools together.',
            previewType: 'accounting',
          },
        ],
      },
      howItWorks: {
        eyebrow: 'Self-setup onboarding',
        title: 'Start in six guided steps',
        subtitle:
          'The product is designed so a founder-led team can get oriented without a heavy onboarding project.',
        steps: [
          {
            icon: '1',
            title: 'Create organization',
            bullets: ['Start your workspace', 'Define legal entity basics'],
          },
          {
            icon: '2',
            title: 'Select country',
            bullets: ['Choose Canada', 'Load country-specific defaults'],
          },
          {
            icon: '3',
            title: 'Choose industry template',
            bullets: ['Pick a starting model', 'Reduce setup friction'],
          },
          {
            icon: '4',
            title: 'Configure taxes',
            bullets: ['Set tax families', 'Confirm province logic and defaults'],
          },
          {
            icon: '5',
            title: 'Import clients and vendors',
            bullets: ['Bring in master data', 'Use templates and validation'],
          },
          {
            icon: '6',
            title: 'Create first invoice',
            bullets: ['Validate operational flow', 'Move into day-to-day usage'],
          },
        ],
      },
      compliance: {
        eyebrow: 'Canadian posture',
        title: 'Built for credibility, not hype',
        subtitle:
          'The website explains what is controlled, what is automated, and what still requires review.',
        bullets: [
          'Canadian tax workflows are handled with explicit filing posture and auditability.',
          'Payroll is positioned as a separate add-on with clear scope and readiness by jurisdiction.',
          'Approvals, governance, and support expectations are stated directly instead of buried in sales calls.',
        ],
        coverageLabel: 'Current commercial posture',
        coverage: 'Best fit for Canadian SMB teams with 10-50 employees',
        note: 'Provider-backed official workflows remain available where enterprise official is not the right claim.',
        provinces: ['ON', 'QC', 'AB', 'BC', 'MB', 'SK', 'NS', 'NB'],
      },
      included: {
        eyebrow: 'What is integrated',
        title: 'One stack across finance and operations',
        subtitle:
          'The point is not more features on paper. The point is fewer fractured workflows in practice.',
        items: [
          'Accounting, invoicing, expenses, and financial reporting',
          'Purchasing, inventory, warehouse, and production basics',
          'Approvals, governance, and operational audit trail',
          'Canadian tax workflow support and payroll add-on support',
          'Multi-location and advanced governance when teams need custom rollout',
          'ERP intelligence and AI assistance with controlled posture',
        ],
      },
      executiveSnapshot: {
        badge: 'Operating model',
        title: 'Designed for self-evaluation first, human help second',
        subtitle:
          'This is a product-led site for a serious ERP, not a brochure that forces every prospect into a call.',
        metrics: [
          { label: 'Primary ICP', value: '10-50', note: 'Canadian SMB employees' },
          { label: 'Support posture', value: 'Email-first', note: 'Clear response times by plan' },
          {
            label: 'Onboarding posture',
            value: 'Self-setup',
            note: 'Optional guided implementation available',
          },
        ],
      },
      positioning: {
        eyebrow: 'Why teams switch',
        title: 'Reduce fragmentation across finance, operations, and tax workflows',
        subtitle: 'The value proposition is control, visibility, and fewer system handoffs.',
        cards: [
          {
            role: 'Finance',
            headline: 'Close with fewer disconnected systems.',
            points: [
              'Accounting, invoicing, expenses, and reports in one system.',
              'Clear support boundaries and period-aware controls.',
              'Canadian tax workflow support without overclaiming automation.',
            ],
          },
          {
            role: 'Operations',
            headline: 'Keep stock, purchasing, and production in sync.',
            points: [
              'Inventory and warehouse workflows connected to finance.',
              'BOM and production basics without extra middleware.',
              'Operational review signals and governance where needed.',
            ],
          },
          {
            role: 'Management',
            headline: 'Get clearer decision support.',
            points: [
              'Fewer manual reconciliations across tools.',
              'Support expectations and onboarding scope made explicit.',
              'Better lead qualification before internal time is spent.',
            ],
          },
          {
            role: 'IT / Ops',
            headline: 'Adopt with disciplined scope.',
            points: [
              'Clear implementation sequencing for small teams.',
              'Governed changes and auditable workflows.',
              'Static-site compatible marketing layer with structured metadata.',
            ],
          },
        ],
      },
      technical: {
        eyebrow: 'Support and onboarding model',
        title: 'Self-service by default, guided help when it matters',
        subtitle:
          'The site sets expectations upfront so small teams know what happens after signup.',
        items: [
          'Finance includes self-setup onboarding and email support with 48h response.',
          'Business and Operations add priority email support with 24h response.',
          'Operations includes ZANVROX Workforce for covered employees and locations.',
          'Enterprise includes onboarding assistance and direct support channel.',
        ],
      },
      supportModel: {
        title: 'Support expectations by plan',
        subtitle: 'Support is defined directly so evaluation stays realistic.',
        tiers: [
          {
            name: 'Finance',
            body: 'Email support, 48h response, self-setup onboarding guidance.',
          },
          {
            name: 'Business',
            body: 'Priority email support, 24h response, 50% off Workforce standalone.',
          },
          {
            name: 'Operations',
            body: 'Priority email support, 24h response, ZANVROX Workforce included.',
          },
          {
            name: 'Enterprise',
            body: 'Dedicated onboarding, direct support channel, scoped rollout assistance.',
          },
        ],
      },
      demoEnvironment: {
        title: 'Try ZANVROX for yourself',
        subtitle:
          'Use a browser-based workspace with fictional data before requesting a guided walkthrough.',
        emailLabel: 'Demo user',
        emailValue: 'Use your work email',
        passwordLabel: 'Password',
        passwordValue: 'Set during signup',
        note: 'Browser-based evaluation only. This workspace stays separate from implementation planning and production expectations.',
        cta: { label: 'Open the demo', path: '/resources#demo-environment' },
      },
      restaurantBetaBanner: {
        eyebrow: 'Ontario restaurants',
        title: 'Join the ZANVROX Workforce private beta',
        body: '14-day test. 6 months free after launch.',
        cta: { label: 'Learn more', path: '/workforce/beta' },
      },
      faq: {
        eyebrow: 'FAQ',
        title: 'Questions teams ask before they commit time',
        items: [
          {
            question: 'Can we evaluate ZANVROX without booking a demo first?',
            answer:
              'Yes. The intended path is watch the overview, explore the product, open the evaluation workspace, and request help only if your team needs it.',
          },
          {
            question: 'Is payroll included in the base plans?',
            answer:
              'No. Payroll is a separate add-on priced independently so finance-only teams do not pay for it by default.',
          },
          {
            question: 'Do we need a paid onboarding project?',
            answer:
              'No. Self-setup is the default path. Guided Implementation is available as an optional paid package when your team wants help with setup and data import.',
          },
          {
            question: 'What support should we expect?',
            answer:
              'Finance includes 48h email support, Business and Operations include 24h priority email support, and Enterprise includes onboarding assistance plus a direct support channel.',
          },
        ],
      },
      cta: {
        title: 'Start with the product, not with a sales call',
        subtitle:
          'Explore the product and pricing first. Contact the team when you have a concrete rollout, payroll, or integration question.',
        primary: { label: 'Explore product', path: '/erp' },
        secondary: { label: 'View pricing', path: '/pricing' },
      },
    },
    product: {
      heroKicker: 'ZANVROX ERP',
      heroTitle: 'Run your business from one connected system.',
      heroSubtitle:
        'Finance, inventory, purchasing, employees, reporting and operations — connected so your team can see what is happening without jumping between tools.',
      heroPrimaryCta: { label: 'See pricing', path: '/pricing' },
      heroSecondaryCta: { label: 'Try ZANVROX', path: '/resources#demo-environment' },
      heroPreview: {
        title: 'Operations preview',
        type: 'inventory',
        caption: 'One operational data layer',
        callouts: [
          { status: 'ready', text: 'Inventory, warehouse, BOM, production' },
          { status: 'ready', text: 'Governance and approvals' },
        ],
      },
      pillars: {
        title: 'Product pillars',
        subtitle:
          'The website explains the product around workflows, not disconnected feature bullets.',
        items: [
          {
            title: 'Finance core',
            body: 'Accounting, invoicing, expenses, customers, vendors, banking visibility, and reporting.',
          },
          {
            title: 'Operations',
            body: 'Purchasing, inventory, locations, warehouse, BOM, production basics, and approvals.',
          },
          {
            title: 'Canadian workflow support',
            body: 'Tax workflows, payroll add-on, remittance support, and year-end records to support review.',
          },
          {
            title: 'Governance',
            body: 'Auditability, approvals, control boundaries, and multi-company expansion path.',
          },
          {
            title: 'ZANVROX Workforce',
            body: 'Clock in/out, schedules, tasks and timesheets for frontline teams, included with eligible ERP plans or available standalone.',
          },
        ],
      },
      showcase: {
        title: 'Product areas worth evaluating visually',
        subtitle:
          'These are the screens most teams want to inspect before they invest time in deeper sales conversations.',
        items: [
          {
            title: 'Tax dashboard',
            body: 'Shows filing posture, compliance progress, and supporting workflow visibility.',
            previewType: 'reports',
            imageKey: 'taxDashboard',
            imageAlt: 'Tax dashboard in ZANVROX ERP',
          },
          {
            title: 'Inventory control',
            body: 'Shows stock visibility, warehouse routing, and operational readiness signals.',
            previewType: 'inventory',
          },
          {
            title: 'Production planning',
            body: 'Shows BOM-linked operational planning and execution progress.',
            previewType: 'production',
          },
          {
            title: 'Financial reporting',
            body: 'Shows connected reporting from operational activity back into finance.',
            previewType: 'reports',
          },
        ],
      },
      stacks: [
        {
          title: 'Integrated finance and operations',
          subtitle: 'Designed to reduce cross-tool handoffs in the 10-50 employee segment.',
          items: [
            'Accounting and invoicing live in the same system as purchasing and expenses.',
            'Inventory, warehouse, locations, and BOM data stay linked to the financial record.',
            'Approvals and governance can be layered without separate operational tools.',
            'ZANVROX Workforce connects frontline clock-in, schedule, and timesheet data back into the same platform.',
          ],
        },
        {
          title: 'Canadian control posture',
          subtitle: 'Designed to be credible in a Canadian operating context.',
          items: [
            'Canadian tax support is explained with practical workflow language.',
            'Payroll remains an add-on with explicit support scope and pricing.',
            'Claims are aligned with actual governance, readiness, and review posture.',
          ],
        },
      ],
      onboarding: {
        title: 'How self-setup works in practice',
        subtitle:
          'The product page reinforces that onboarding is guided inside the product, not hidden behind consulting by default.',
        steps: [
          {
            number: '1',
            title: 'Create organization',
            body: 'Create your workspace and start from a clean operating base.',
          },
          {
            number: '2',
            title: 'Select Canada',
            body: 'Apply country-specific defaults and compliance assumptions.',
          },
          {
            number: '3',
            title: 'Choose industry template',
            body: 'Start from a practical baseline instead of configuring from zero.',
          },
          {
            number: '4',
            title: 'Configure taxes',
            body: 'Confirm tax routing, registrations, and finance controls.',
          },
          {
            number: '5',
            title: 'Import master data',
            body: 'Bring in clients, vendors, and key operational records.',
          },
          {
            number: '6',
            title: 'Run first transaction',
            body: 'Create the first invoice and validate the operational path end to end.',
          },
        ],
        note: 'Guided Implementation is available when your team wants help with setup, chart of accounts review, data import, and training.',
      },
      cta: {
        title: 'See whether the product scope matches your company now',
        subtitle:
          'Use pricing and resources to decide if you need self-setup, guided implementation, or a custom rollout conversation.',
        primary: { label: 'View pricing', path: '/pricing' },
        secondary: { label: 'Contact team', path: '/contact' },
      },
    },
    platform: {
      heroTitle: 'Platform architecture for controlled scale.',
      availableLabel: 'Available now',
      heroSubtitle: 'A modular ERP foundation that keeps finance and operations synchronized.',
      heading: {
        title: 'Platform layers',
        subtitle:
          'Each layer is designed for auditability, extensibility, and multi-company operations.',
      },
      sections: [
        {
          title: 'Operational data model',
          status: 'available',
          statusLabel: 'Available now',
          points: [
            'Core entities for invoices, items, lots, purchases, expenses, and clients.',
            'Journal-linked accounting boundaries and controls.',
            'Document generation pipeline for customer-facing outputs.',
          ],
        },
        {
          title: 'Application architecture',
          status: 'available',
          statusLabel: 'Available now',
          points: [
            'React + Vite frontend for fast interaction.',
            'Supabase/PostgreSQL backend with SQL-first logic.',
            'Edge functions for secure orchestration workflows.',
          ],
        },
        {
          title: 'Enterprise controls',
          status: 'available',
          statusLabel: 'Available now',
          points: [
            'Period lock controls and audit logs.',
            'Tax return snapshots and filing confirmations.',
            'Role-aware access with organization isolation.',
          ],
        },
      ],
    },
    solutions: {
      kicker: 'Solutions',
      manufacturing: {
        title: 'Manufacturing',
        subtitle: 'From BOM to production output with transaction-level visibility.',
        scopeTitle: 'Manufacturing scope',
        scopeSubtitle: 'Production-ready capabilities available now.',
        included: [
          'BOM and production execution linked to inventory movements.',
          'Lot-aware traceability across input and output stock.',
          'Accounting-aligned operational events for reconciliation.',
        ],
        cta: 'Book manufacturing demo',
        secondaryCta: { label: 'Food Distribution', path: '/solutions/food-distribution' },
      },
      foodDistribution: {
        title: 'Food Distribution',
        subtitle: 'Lot-driven distribution workflows for traceability-heavy operations.',
        scopeTitle: 'Distribution scope',
        scopeSubtitle: 'Operational coverage available now.',
        included: [
          'Inventory and lot controls for traceability-heavy operations.',
          'Purchases, stock updates, and invoicing in one operational chain.',
          'Portal-ready tax workflow support for Canadian teams.',
        ],
        cta: 'Book distribution demo',
        secondaryCta: { label: 'Manufacturing', path: '/solutions/manufacturing' },
      },
    },
    modules: {
      heroTitle: 'Modules that work as one system.',
      heroSubtitle:
        'Each module is independently usable and connected through one controlled data foundation.',
      activeLabel: 'Active',
      includedTitle: 'Included',
      modules: [
        {
          name: 'Finance',
          included: ['Journal controls', 'Expense capture', 'Invoice-linked accounting events'],
        },
        {
          name: 'Inventory',
          included: ['Lot tracking', 'Stock locations', 'Inventory adjustments'],
        },
        {
          name: 'Warehouse',
          included: ['Shipments', 'Picking support', 'Delivery-ready movement flow'],
        },
        { name: 'BOM', included: ['Bill of materials setup', 'Material linkage to production'] },
        {
          name: 'Production',
          included: ['Production transactions', 'Inventory impact traceability'],
        },
        {
          name: 'Invoicing',
          included: [
            'Invoice creation and editing',
            'Custom PDF output',
            'Client-level billing defaults',
          ],
        },
        {
          name: 'Purchasing',
          included: ['Vendor purchasing flows', 'Cost capture tied to inventory'],
        },
        {
          name: 'Taxes',
          included: [
            'GST/HST + PST/QST reporting',
            'Return snapshots',
            'Portal-ready filing workflow',
          ],
        },
      ],
    },
    security: {
      heroTitle: 'Security you can understand.',
      heroSubtitle:
        'Clear controls for access, tenant isolation, sensitive actions and auditability — explained without vague claims.',
      overview: {
        title: 'Security overview',
        subtitle:
          'A conservative summary of the controls currently visible in the product and delivery workflow.',
        description:
          'ZANVROX is built around tenant isolation, role-aware access, and server-enforced handling for sensitive operations. Public security statements are limited to controls that are implemented today and intentionally avoid certification or coverage claims that are not yet in place.',
        bullets: [
          'Security posture is centered on least-privilege access, organization scoping, and auditable operational behavior.',
          'Sensitive areas can require stronger authentication before access is granted.',
          'Infrastructure and delivery rely on managed platform providers rather than self-managed server operations.',
        ],
      },
      matrix: {
        title: 'Control matrix',
        subtitle: 'Every control statement is tied to an implementation mechanism.',
      },
      controls: [
        {
          control: 'Tenant isolation',
          support: 'PostgreSQL RLS policies scoped by org_id across operational tables.',
        },
        {
          control: 'Access control',
          support: 'Org membership and role-gated write paths for critical operations.',
        },
        {
          control: 'Change traceability',
          support: 'Transaction-level IDs, timestamps, and filing confirmation records.',
        },
        {
          control: 'Server-side enforcement',
          support: 'Critical accounting and tax actions executed through SQL/Edge controls.',
        },
      ],
      sections: [
        {
          title: 'Access Control & Authentication',
          items: [
            'Role-based access control is enforced through organization membership, module permissions, and role-gated write paths.',
            'MFA is available through authenticator-app TOTP factors.',
            'Sensitive ERP areas can require step-up authentication at AAL2 before access is granted.',
          ],
        },
        {
          title: 'Data Isolation',
          items: [
            'Tenant-level isolation is scoped by organization identifiers and database security policies.',
            'Operational reads and writes are tied to the active organization context.',
            'Data separation is logical within the shared application environment rather than based on per-tenant application stacks.',
          ],
        },
        {
          title: 'Hosting & Infrastructure',
          items: [
            'Backend services are managed through Supabase.',
            'The public frontend is delivered through Vercel.',
            'Transport encryption uses HTTPS/TLS in transit.',
            'Underlying cloud infrastructure is provider-managed rather than operated directly by ZANVROX.',
          ],
        },
        {
          title: 'Operational Security',
          items: [
            'Release gates include linting, unit tests, web tests, builds, and release validation scripts before deployment decisions.',
            'Playwright E2E coverage and hosted smoke checks are used for critical workflow validation.',
            'Dependency monitoring includes npm audit in CI for high-severity package review.',
            'Application logs are sanitized to reduce accidental exposure of emails, tokens, and other sensitive fields.',
          ],
        },
      ],
      subprocessors: {
        title: 'Subprocessors',
        subtitle:
          'Current public summary of third-party service providers used to operate the service.',
        items: [
          {
            name: 'Supabase',
            support:
              'Managed backend platform for database, authentication, storage, and server-side workflows.',
          },
          {
            name: 'Vercel',
            support: 'Managed frontend hosting and delivery for the public web experience.',
          },
          {
            name: 'Resend',
            support:
              'Transactional email delivery for limited communication and website lead routing.',
          },
        ],
        note: 'These providers are used only where needed for service operation, delivery, or transactional communication.',
      },
      disclosures: {
        title: 'Transparency & current limitations',
        subtitle: 'Conservative statements that reflect the controls currently available today.',
        items: [
          'No auto-filing claims: portal-ready workflow support only.',
          'No hidden feature flags for public capabilities.',
          'Production behavior backed by auditable logs and snapshots.',
          'MFA currently relies on authenticator-app TOTP and is not phishing-resistant.',
          'Step-up authentication is enforced on sensitive routes rather than as a global requirement for every session.',
          'WebAuthn and passkey-based authentication are not available yet.',
        ],
      },
      cta: {
        title: 'Security contact',
        subtitle:
          'Use the existing contact path for security overview requests or security/compliance follow-up.',
        primary: { label: 'Request Security Overview', path: '/contact' },
        secondary: { label: 'Contact for security/compliance inquiries', path: '/contact' },
      },
    },
    integrations: {
      heroTitle: 'Integrations and API for controlled interoperability.',
      heroSubtitle: 'Expose data and workflows without bypassing business rules.',
      posture: {
        title: 'Integration posture',
        subtitle: 'Current interoperability capabilities.',
        items: [
          'PostgREST API surface over controlled schema.',
          'Edge functions for orchestrated integration workflows.',
          'SQL functions for atomic high-risk writes.',
        ],
      },
      publication: {
        title: 'Integration standards',
        subtitle: 'Public implementation posture for launch readiness.',
        items: [
          'API-first structure with explicit route ownership.',
          'Tenant-aware access boundaries for all integration flows.',
          'Operational exports in CSV/PDF for portal and audit workflows.',
        ],
      },
    },
    ai: {
      heroTitle: 'Operational AI with controlled guardrails.',
      heroSubtitle: 'AI support is available for assistance workflows with human control.',
      scope: {
        title: 'AI scope',
        subtitle: 'Available now for controlled assistance use-cases.',
        items: [
          'Contextual AI assistance in operational interfaces.',
          'Internal collaboration support through chat workflows.',
          'Human review preserved for compliance-sensitive actions.',
        ],
      },
      note: 'AI recommendations are assistive. Final operational and compliance actions remain user-confirmed.',
    },
    pricingHub: {
      heroTitle: 'Two products. Two independent price lists.',
      heroSubtitle:
        'Pick ZANVROX Workforce for frontline shift operations, ZANVROX ERP for finance and business operations, or both. Each has its own dedicated pricing page.',
      erpCard: {
        eyebrow: 'ZANVROX ERP',
        title: 'Finance and business operations',
        body: 'Accounting, invoicing, purchasing, inventory, and reporting for Canadian SMB teams.',
        bullets: ['Finance', 'Business', 'Operations', 'Enterprise'],
        cta: { label: 'View ERP pricing', path: '/erp/pricing' },
      },
      workforceCard: {
        eyebrow: 'ZANVROX Workforce',
        title: 'Frontline shift management',
        body: 'Clock in/out, schedules, tasks and timesheets, priced per location.',
        bullets: ['Starter', 'Team', 'Business', 'Multi-location'],
        cta: { label: 'View Workforce pricing', path: '/workforce/pricing' },
      },
      differenceNote:
        'ZANVROX ERP and ZANVROX Workforce are sold and priced independently. Eligible ERP plans include a Workforce discount or inclusion — see ERP pricing for bundle details.',
    },
    pricing: {
      heroTitle: 'Simple pricing. Start with what you need.',
      heroSubtitle:
        'Choose Workforce, ERP, or both. Clear CAD pricing, no hidden setup path, and room to grow when your business needs more.',
      pricingNote:
        'Prices in Canadian dollars. Taxes not included. Pricing may vary for enterprise or high-volume deployments. Payroll is a separate add-on. ZANVROX helps organize financial, payroll, and workforce workflows, but it does not replace accounting, legal, or tax advice.',
      upgradePath: {
        eyebrow: 'Start where your business is today',
        title: 'One platform as your business grows',
        subtitle:
          'This is not a required sequence. A business can contract directly whichever plan fits today.',
        steps: [
          { name: 'Workforce', body: 'CAD 19.99-69.99 per location' },
          { name: 'Finance', body: 'CAD 49 / month' },
          { name: 'Business', body: 'CAD 99 / month' },
          { name: 'Operations', body: 'CAD 189 / month, Workforce included' },
          { name: 'Enterprise', body: 'Custom' },
        ],
        note: 'Already running your business on ZANVROX? Workforce comes included with Operations.',
      },
      bundleOffers: {
        operationsIncluded: {
          title: 'Operations includes ZANVROX Workforce',
          body: 'ZANVROX Workforce included for the employees and locations covered by your ERP subscription. No separate Workforce fee for that scope.',
        },
        businessDiscount: {
          title: '50% off Workforce with Business',
          body: 'Business ERP customers receive 50% off their eligible ZANVROX Workforce standalone plan.',
        },
        financeStandalone: {
          title: 'Finance and Workforce, independently',
          body: 'Finance does not include Workforce or a Workforce discount. You can buy Finance plus ZANVROX Workforce at standard standalone pricing, with no obligation to upgrade to Business or Operations.',
        },
      },
      workforce: {
        title: 'ZANVROX Workforce',
        subtitle:
          'Clock in and out, schedules, tasks and timesheets for frontline teams, priced per location.',
        launchBadge: 'Annual billing available',
        launchOfferLabel: 'Annual Workforce plans include two months free when billed yearly.',
        launchOfferNote:
          'Pricing shown here is informational; billing is confirmed when you start.',
        popularLabel: 'Most popular',
        priceSuffixMonthly: '/month per location',
        priceSuffixAnnual: '/year per location',
        annualDisplayMode: 'total',
        billedMonthlyLabel: 'Monthly billing',
        billedAnnuallyLabel: 'Annual billing',
        fromLabel: 'From',
        customLabel: 'Custom pricing',
        includesLabel: 'Included',
        entitiesIncludedLabel: 'Billing scope',
        usersIncludedLabel: 'Employees included',
        billingToggle: {
          monthly: 'Monthly',
          annual: 'Annual',
          annualBadge: '2 months free',
          helper:
            'Annual billing changes only the base subscription term and equals 10 months of the monthly rate.',
        },
        tiers: [
          {
            slug: 'workforce-starter',
            name: 'Starter',
            summary:
              'For a single location that needs clock-ins, schedules, and timesheets in one app.',
            entitiesLabel: 'Priced per location',
            usersLabel: 'Up to 10 employees',
            monthly: { kind: 'fixed', amount: 19.99, note: 'Billed per location, per month.' },
            annual: {
              kind: 'fixed',
              amount: 19.99,
              totalAmount: 199.9,
              badge: '2 months free',
              note: 'Equivalent to 10 months of monthly billing. 2 months free.',
            },
            included: [
              'Clock in / out',
              'Location verification',
              'Timesheets',
              'Schedules',
              'Tasks',
            ],
            ctaLabel: 'Start with Starter',
          },
          {
            slug: 'workforce-team',
            name: 'Team',
            isPopular: true,
            summary:
              'For locations that need manager controls, shift requests, and stronger reporting.',
            entitiesLabel: 'Priced per location',
            usersLabel: 'Up to 25 employees',
            monthly: { kind: 'fixed', amount: 39.99, note: 'Billed per location, per month.' },
            annual: {
              kind: 'fixed',
              amount: 39.99,
              totalAmount: 399.9,
              badge: '2 months free',
              note: 'Equivalent to 10 months of monthly billing. 2 months free.',
            },
            included: [
              'Everything in Starter',
              'Manager controls',
              'Open shifts and shift requests',
              'Team communication',
              'Enhanced reporting',
              'More operational controls',
            ],
            ctaLabel: 'Start with Team',
          },
          {
            slug: 'workforce-business',
            name: 'Business',
            summary:
              'For larger locations that need advanced manager controls and multiple managers.',
            entitiesLabel: 'Priced per location',
            usersLabel: 'Up to 50 employees',
            monthly: { kind: 'fixed', amount: 69.99, note: 'Billed per location, per month.' },
            annual: {
              kind: 'fixed',
              amount: 69.99,
              totalAmount: 699.9,
              badge: '2 months free',
              note: 'Equivalent to 10 months of monthly billing. 2 months free.',
            },
            included: [
              'Everything in Team',
              'Advanced manager controls',
              'More reporting',
              'Multiple managers',
              'Advanced workforce operations',
            ],
            ctaLabel: 'Start with Business',
          },
          {
            slug: 'workforce-multi-location',
            name: 'Multi-location',
            summary: 'For chains, multi-location groups, and locations with 50+ employees.',
            entitiesLabel: 'Custom multi-location pricing',
            usersLabel: '50+ employees per location',
            monthly: {
              kind: 'custom',
              label: 'Custom pricing',
              note: 'Scoped for chains, multi-location groups, and special operational needs.',
            },
            annual: {
              kind: 'custom',
              label: 'Custom pricing',
              note: 'Scoped directly based on the number of locations and employees.',
            },
            included: [
              '50+ employees per location',
              'Multi-location and chain support',
              'Special operational needs',
              'Custom rollout and support',
            ],
            ctaLabel: 'Request multi-location pricing',
          },
        ],
        comparison: {
          title: 'Workforce plan comparison',
          subtitle: 'Compare Starter, Team, and Business for a single location.',
          featureLabel: 'Capability',
          rows: [
            { label: 'Clock in / out', values: [true, true, true] },
            { label: 'Location verification', values: [true, true, true] },
            { label: 'Timesheets', values: [true, true, true] },
            { label: 'Schedules', values: [true, true, true] },
            { label: 'Tasks', values: [true, true, true] },
            { label: 'Manager controls', values: [false, true, true] },
            { label: 'Open shifts / shift requests', values: [false, true, true] },
            { label: 'Team communication', values: [false, true, true] },
            { label: 'Enhanced reporting', values: [false, true, true] },
            { label: 'Advanced manager controls', values: [false, false, true] },
            { label: 'Multiple managers', values: [false, false, true] },
            { label: 'Employees included', values: ['10', '25', '50'] },
          ],
          notesTitle: 'Commercial notes',
          notes: [
            'Priced per location, per month.',
            'Multi-location and 50+ employee locations use custom pricing.',
            'Annual billing includes two months free (10 months of the monthly rate).',
          ],
          annualNote: 'Annual Workforce plans include two months free.',
        },
        betaBanner: {
          eyebrow: 'Ontario restaurants',
          title: 'Try Workforce free for 14 days before you buy',
          body: 'Ontario restaurants can apply for the private beta: no purchase commitment, and 6 months free after public launch.',
          cta: { label: 'Apply for the free beta', path: '/workforce/beta' },
        },
        faq: {
          title: 'Workforce pricing questions',
          items: [
            {
              question: 'Can I buy Workforce without the ERP?',
              answer:
                'Yes. ZANVROX Workforce is available as a standalone plan, priced per location, with no requirement to purchase or upgrade to any ERP plan.',
            },
            {
              question: 'Already using ZANVROX ERP?',
              answer:
                'Operations includes ZANVROX Workforce for the employees and locations covered by that ERP subscription. Business qualifies for 50% off an eligible Workforce standalone plan. See ERP pricing for details.',
            },
          ],
        },
      },
      erp: {
        title: 'ZANVROX ERP',
        subtitle:
          'Financial control, business operations, and connected workflows for Canadian SMB teams.',
        launchBadge: 'Annual billing available',
        launchOfferLabel: 'Annual base subscriptions include two months free when billed yearly.',
        launchOfferNote:
          'Payroll pricing remains usage-based, and Guided Implementation is available when a more structured rollout is needed.',
        popularLabel: 'Most popular',
        priceSuffixMonthly: '/month',
        billedMonthlyLabel: 'Monthly billing',
        billedAnnuallyLabel: 'Annual billing',
        fromLabel: 'From',
        customLabel: 'Custom',
        includesLabel: 'Included',
        entitiesIncludedLabel: 'Commercial scope',
        usersIncludedLabel: 'Included users',
        billingToggle: {
          monthly: 'Monthly',
          annual: 'Annual',
          annualBadge: '2 months free',
          helper:
            'Annual billing changes only the base subscription term. Payroll remains priced by base fee plus employee count.',
        },
        tiers: [
          {
            slug: 'finance',
            name: 'Finance',
            summary:
              'Financial control for growing businesses: invoicing, expenses, and reporting.',
            entitiesLabel: 'Single company scope',
            usersLabel: 'Up to 3 users',
            monthly: {
              kind: 'fixed',
              amount: 49,
              note: 'Includes self-directed setup guidance, controlled finance workflows, and email support with 48h response.',
            },
            annual: {
              kind: 'fixed',
              amount: 49,
              badge: '2 months free',
              note: 'Billed annually at CAD 490 for the base subscription.',
              secondaryNote: 'Workforce and broader operational scope remain separate when needed.',
            },
            included: [
              'Invoicing',
              'Customers and vendors',
              'Expenses',
              'Receivables and payables',
              'Accounting',
              'Taxes',
              'Financial reporting',
              'Email support (48h response)',
            ],
            ctaLabel: 'Review Finance',
          },
          {
            slug: 'business',
            name: 'Business',
            isPopular: true,
            summary:
              'Finance plus day-to-day business operations: purchasing, suppliers, and inventory.',
            entitiesLabel: 'Single company scope',
            usersLabel: 'Up to 6 users',
            monthly: {
              kind: 'fixed',
              amount: 99,
              badge: '50% off Workforce',
              note: 'Includes priority email support with 24h response.',
            },
            annual: {
              kind: 'fixed',
              amount: 99,
              badge: '50% off Workforce',
              note: 'Billed annually at CAD 990 for the base subscription.',
              secondaryNote:
                'Business ERP customers receive 50% off their eligible Workforce standalone plan.',
            },
            included: [
              'Everything in Finance',
              'Purchasing',
              'Suppliers',
              'Inventory',
              'Locations',
              'Operational dashboards',
              'Standard operational management',
              '50% off ZANVROX Workforce (standalone plan)',
              'Priority email support (24h)',
            ],
            ctaLabel: 'Review Business',
          },
          {
            slug: 'operations',
            name: 'Operations',
            summary: 'The complete ZANVROX business operations platform, with Workforce included.',
            entitiesLabel: 'Single company scope',
            usersLabel: 'Up to 10 users',
            monthly: {
              kind: 'fixed',
              amount: 189,
              badge: 'Workforce included',
              note: 'Includes priority email support with 24h response for more operationally active teams.',
            },
            annual: {
              kind: 'fixed',
              amount: 189,
              badge: 'Workforce included',
              note: 'Billed annually at CAD 1,890 for the base subscription.',
              secondaryNote:
                'ZANVROX Workforce included for the employees and locations covered by your ERP subscription.',
            },
            included: [
              'Everything in Business',
              'Advanced inventory',
              'Advanced purchasing',
              'Multi-location operations',
              'Advanced operational controls',
              'Production (BOM)',
              'Advanced reporting',
              'Management controls',
              'ZANVROX Workforce included',
              'Priority email support (24h)',
            ],
            ctaLabel: 'Review Operations',
          },
          {
            slug: 'enterprise',
            name: 'Enterprise',
            summary:
              'For large organizations, complex groups, many locations, high volumes, and custom requirements.',
            entitiesLabel: 'Multi-location or custom scope',
            usersLabel: 'Custom user scope',
            monthly: {
              kind: 'custom',
              label: 'Custom',
              note: 'Scoped review for multi-location rollout, guided setup, integrations, governance needs, and security review.',
            },
            annual: {
              kind: 'custom',
              label: 'Custom',
              note: 'Custom pricing is scoped directly based on operating structure, rollout needs, and implementation context.',
            },
            included: [
              'Multi-location rollout',
              'Advanced governance',
              'Integrations',
              'Security review path',
              'Special contracts',
              'Guided implementation and rollout support',
            ],
            ctaLabel: 'Contact us',
          },
        ],
        comparison: {
          title: 'ERP plan comparison',
          subtitle:
            'Use this to decide whether you need financial control, day-to-day operations, or the complete operations platform.',
          featureLabel: 'Capability',
          rows: [
            { label: 'Accounting', values: [true, true, true, true] },
            { label: 'Invoicing', values: [true, true, true, true] },
            { label: 'Expenses', values: [true, true, true, true] },
            { label: 'Financial reports', values: [true, true, true, true] },
            { label: 'Purchasing', values: [false, true, true, true] },
            { label: 'Inventory', values: [false, true, true, true] },
            { label: 'Locations', values: [false, true, true, true] },
            { label: 'Warehouse', values: [false, false, true, true] },
            { label: 'Production (BOM)', values: [false, false, true, true] },
            { label: 'Approvals and governance', values: [false, true, true, true] },
            { label: 'Multi-location rollout', values: [false, false, true, true] },
            { label: 'Integrations', values: [false, false, false, true] },
            { label: 'ZANVROX Workforce', values: ['Add-on', '50% off', 'Included', 'Custom'] },
            {
              label: 'Support tier',
              values: [
                'Email / 48h',
                'Priority email / 24h',
                'Priority email / 24h',
                'Direct channel',
              ],
            },
            {
              label: 'Onboarding assistance',
              values: ['Self-setup', 'Self-setup', 'Self-setup', 'Included'],
            },
            { label: 'Users included', values: ['3', '6', '10', 'Custom'] },
          ],
          notesTitle: 'Commercial notes',
          notes: [
            'Payroll is a separate add-on for every ERP plan.',
            'Guided Implementation is optional and priced separately for teams that want a more structured rollout.',
            'Enterprise is the path for multi-location scope, integrations, security review, and guided implementation context.',
            'The commercial model is designed to preserve transparency while supporting controlled workflows and auditability as requirements grow.',
          ],
          annualNote: 'Annual base plans include two months free.',
        },
      },
      payrollAddon: {
        title: 'Payroll add-on',
        summary:
          'Separate payroll pricing keeps the base ERP commercially clear while preserving Canadian payroll workflow support for teams that need it.',
        priceLabel: 'CAD 59 / month + CAD 6 / employee / month',
        annualPriceLabel: 'CAD 59 / month + CAD 6 / employee / month',
        monthlyNote:
          'Includes Canadian payroll runs, remittance workflow support, pay stubs, records and exports to support year-end review, and accounting integration. Monthly minimum may apply during rollout. Payroll is not included with ZANVROX Workforce.',
        annualNote:
          'The payroll add-on keeps the same base plus employee pricing structure when billed annually unless scoped otherwise.',
        included: [
          'Canadian payroll runs',
          'Remittance workflow support',
          'Pay stubs',
          'Records and exports to support review',
          'Accounting integration',
        ],
        ctaLabel: 'Ask about payroll',
      },
      onboardingPackage: {
        title: 'Guided Implementation',
        summary:
          'Optional one-time guided setup for teams that want operational alignment, assisted rollout, and a more structured implementation start.',
        priceLabel: 'CAD 3,500 to 7,500 one-time',
        included: [
          'Guided system setup',
          'Operational alignment review',
          'Chart of accounts review',
          'Tax configuration',
          'Data import guidance',
          'Assisted rollout training session',
        ],
        note: 'Optional guided implementation for organizations that want hands-on migration, configuration and launch support. Standard plans can still start with self-directed setup when a lighter rollout is appropriate.',
        ctaLabel: 'Request guided setup',
      },
      supportTiers: {
        title: 'Support structure',
        subtitle:
          'Support is stated publicly so teams can evaluate operating coverage, response expectations, and rollout posture upfront.',
        items: [
          { name: 'Finance', body: 'Email support with 48h response time.' },
          { name: 'Business', body: 'Priority email support with 24h response time.' },
          {
            name: 'Operations',
            body: 'Priority email support with 24h response time, including Workforce for covered locations.',
          },
          {
            name: 'Enterprise',
            body: 'Guided rollout support, direct support channel, and scoped implementation discussion.',
          },
        ],
      },
      faq: {
        title: 'Pricing FAQ',
        subtitle: 'Answers for teams that want to self-qualify before a call.',
        items: [
          {
            question: 'Do I need a demo before I can start?',
            answer:
              'No. The intended path is self-evaluation first: watch the overview, explore the product, review pricing, and use the browser-based evaluation workspace before requesting a guided session.',
          },
          {
            question: 'Is Workforce included in the ERP plans?',
            answer:
              'Operations includes ZANVROX Workforce for the employees and locations covered by that ERP subscription. Business does not include Workforce but qualifies for 50% off an eligible Workforce standalone plan. Finance does not include Workforce.',
          },
          {
            question: 'Can I buy Workforce without the ERP?',
            answer:
              'Yes. ZANVROX Workforce is available as a standalone plan, priced per location, with no requirement to purchase or upgrade to any ERP plan.',
          },
          {
            question: 'Is payroll included in the base ERP plans or in Workforce?',
            answer:
              'No. Payroll is sold as a separate add-on with a monthly base fee plus per-employee pricing. It is not included with ZANVROX Workforce.',
          },
          {
            question: 'Is Guided Implementation required?',
            answer:
              'No. It is optional. Finance, Business, and Operations can start with self-directed setup, while Guided Implementation is available for teams that want a more structured rollout.',
          },
          {
            question: 'What support comes with each plan?',
            answer:
              'Finance includes 48h email support, Business and Operations include 24h priority email support, and Enterprise includes guided rollout discussion plus a direct support channel.',
          },
        ],
      },
      ctaPrimary: { label: 'Open evaluation workspace', path: '/resources#demo-environment' },
      ctaSecondary: { label: 'Contact for custom rollout', path: '/contact' },
    },
    workforce: {
      heroKicker: 'ZANVROX WORKFORCE',
      heroTitle: 'Run every shift with less chaos.',
      heroSubtitle:
        'Clock in & out, schedules, tasks and timesheets for frontline teams — all connected in one simple workplace app.',
      heroPrimaryCta: { label: 'Start with Workforce', path: '/workforce/pricing' },
      heroSecondaryCta: { label: 'Join the Ontario Restaurant Beta', path: '/workforce/beta' },
      heroPreview: {
        title: 'Shift preview',
        type: 'workforce',
        caption: 'Built for frontline teams',
        callouts: [
          { status: 'ready', text: 'Clock in / out' },
          { status: 'ready', text: 'Schedules and timesheets' },
        ],
      },
      existingCustomer: {
        title: 'Already using ZANVROX ERP?',
        body: 'Workforce is included with eligible ERP plans.',
        cta: { label: 'See ERP plans with Workforce included', path: '/erp/pricing' },
      },
      sections: {
        eyebrow: 'What Workforce covers',
        title: 'Everything a shift needs, connected',
        subtitle:
          'ZANVROX Workforce covers the parts of a shift that usually live in spreadsheets, paper timesheets, and group chats.',
        items: [
          {
            eyebrow: 'Clock in & clock out',
            title: 'Employees clock in and out from their phone with location-aware verification.',
            body: 'Clock events are tied to authorized work moments, not continuous tracking of a person.',
            bullets: [
              'Clock in and clock out from a phone in seconds',
              'Breaks tracked in the same flow',
              'Location-aware verification at clock in/out, where geofencing is enabled for a location',
              'Offline resilience so a shift can start even with a weak connection',
            ],
          },
          {
            eyebrow: 'Schedules & shifts',
            title: 'Schedules the whole team can see, from any phone.',
            body: 'Managers publish schedules; employees see their shifts in one place.',
            bullets: [
              'Schedules',
              'Upcoming shifts',
              'Open shifts, where enabled',
              'Shift changes and shift requests, where enabled',
            ],
          },
          {
            eyebrow: 'Timesheets',
            title: 'Worked hours become a timesheet automatically.',
            body: 'Clock events roll up into timesheets that managers can review.',
            bullets: [
              'Worked hours',
              'Employee timesheets',
              'Corrections',
              'Manager review and approval, where enabled',
            ],
          },
          {
            eyebrow: 'Tasks & checklists',
            title: 'Daily tasks and checklists, done from the floor.',
            body: 'Opening and closing routines become trackable checklists instead of memory.',
            bullets: [
              'Daily tasks',
              'Opening tasks',
              'Closing tasks',
              'Operational checklists',
              'Comments and evidence, where enabled',
            ],
          },
          {
            eyebrow: 'Team operations',
            title: 'Keep the team aligned between shifts.',
            body: 'Shared context for the team without a separate messaging tool.',
            bullets: ['Announcements', 'Shift notes', 'Handoffs', 'Requests', 'Team communication'],
          },
          {
            eyebrow: 'Manager control',
            title: 'One place for managers to see how a shift is going.',
            body: 'Oversight for the people running the day-to-day operation.',
            bullets: [
              'Timesheet review',
              'Schedule management',
              'Tasks',
              'Anomalies',
              'Location-aware clock events',
              'Team oversight',
            ],
          },
        ],
      },
      industries: {
        title: 'Built for frontline and shift-based teams',
        subtitle: 'ZANVROX Workforce is not built only for restaurants.',
        items: [
          'Restaurants',
          'Cafés',
          'Retail',
          'Hospitality',
          'Services',
          'Warehouses',
          'Multi-location businesses',
        ],
      },
      cta: {
        title: 'Start with Workforce',
        subtitle: 'Add the ERP when you need it.',
        accessNote:
          'Managers manage the company, team, and schedules. Employees get their own Workforce access to clock in, view schedules, and manage their workday.',
        primary: { label: 'Start with Workforce', path: '/workforce/pricing' },
        secondary: { label: 'Workforce for Restaurants', path: '/workforce/restaurants' },
      },
    },
    workforceRestaurants: {
      heroKicker: 'ZANVROX WORKFORCE FOR RESTAURANTS',
      heroTitle: 'Built for the reality of restaurant shifts.',
      heroSubtitle:
        'Clock-ins, schedules, timesheets and daily tasks without spreadsheets, paper timesheets or disconnected tools.',
      // During the Ontario Restaurant Beta, the beta CTA leads (the commercial
      // goal right now is testers, not checkout) and pricing is secondary.
      heroPrimaryCta: { label: 'Apply for the free beta', path: '/workforce/beta' },
      heroSecondaryCta: { label: 'See Workforce pricing', path: '/workforce/pricing' },
      heroPreview: {
        title: 'Shift preview',
        type: 'workforce',
        caption: 'Built for restaurant teams',
        callouts: [
          { status: 'ready', text: 'Clock in / out' },
          { status: 'ready', text: 'Daily tasks and checklists' },
        ],
      },
      timeline: {
        eyebrow: 'A restaurant shift, start to finish',
        title: 'Before, during, and after every shift',
        subtitle: 'The same app follows the shift from schedule to timesheet.',
        stages: [
          {
            name: 'Before the shift',
            items: ['Schedule', 'Open shifts', 'Employee visibility'],
          },
          {
            name: 'During the shift',
            items: ['Location-aware clock-in', 'Breaks', 'Tasks', 'Checklists', 'Shift notes'],
          },
          {
            name: 'After the shift',
            items: ['Clock-out', 'Worked hours', 'Timesheet', 'Manager review'],
          },
          {
            name: 'Manager',
            items: [
              'Who is working',
              'Worked hours',
              'Outstanding tasks',
              'Corrections',
              'Timesheet approval',
            ],
          },
        ],
      },
      crossSell: {
        title: 'Need more than workforce management?',
        body: 'Connect Workforce with the full ZANVROX ERP for finance, inventory, purchasing and business operations.',
        cta: { label: 'Explore ZANVROX ERP', path: '/erp' },
      },
      cta: {
        title: 'Bring Workforce to your restaurant',
        subtitle: 'Apply for the free Ontario Restaurant Beta, or start with Workforce today.',
        primary: { label: 'Apply for the free beta', path: '/workforce/beta' },
        secondary: { label: 'See Workforce pricing', path: '/workforce/pricing' },
      },
    },
    workforceBeta: {
      heroKicker: 'ONTARIO RESTAURANT BETA',
      heroTitle: 'Test ZANVROX Workforce with your real team before our public launch.',
      heroSubtitle:
        'We’re inviting a limited group of Ontario restaurants to test ZANVROX Workforce during real shifts.',
      badges: ['14-day beta', 'No purchase commitment', '6 months free after launch'],
      intro: {
        title: 'How the beta works',
        paragraphs: [
          'We’re inviting a limited group of Ontario restaurants to test ZANVROX Workforce during real shifts.',
          'Use the app with a manager and employees, tell us what works and what needs improvement, and help us prepare for public launch.',
          'Restaurants that complete the beta receive six months of ZANVROX Workforce free after launch.',
        ],
      },
      terms: {
        title: 'Beta terms',
        subtitle: 'Commercial terms for the Ontario Restaurant Beta, stated plainly.',
        items: [
          '14-day beta period',
          'No cost during the beta',
          'No purchase commitment',
          'Restaurants that complete the beta receive 6 months of ZANVROX Workforce free after public launch',
          'After the 6 free months, you choose a Workforce plan',
          'No automatic renewal or charge from the beta without your consent',
        ],
      },
      form: {
        title: 'Apply for the beta',
        helper:
          'Tell us about your restaurant. We will review your application and follow up by email.',
        fields: {
          restaurantName: 'Restaurant name',
          contactName: 'Contact name',
          email: 'Business email',
          city: 'City',
          employeeCount: 'Number of employees',
          locationCount: 'Number of locations',
          currentMethod: 'Current time tracking method',
          participantCount: 'How many employees could participate?',
          message: 'Optional message',
          consent: 'I agree to be contacted by ZANVROX regarding the Workforce beta.',
        },
        placeholders: {
          restaurantName: 'e.g. Maple Street Kitchen',
          contactName: 'Your full name',
          email: 'you@yourrestaurant.com',
          city: 'e.g. Toronto',
          employeeCount: 'e.g. 12',
          locationCount: 'e.g. 1',
          currentMethod: 'e.g. Paper timesheets, spreadsheet, POS built-in',
          participantCount: 'e.g. 5',
          message: 'Anything else we should know?',
        },
        errors: {
          restaurantName: 'Enter your restaurant name (2-120 characters).',
          contactName: 'Enter a contact name (2-120 characters).',
          email: 'Enter a valid business email.',
          city: 'Enter your city (2-120 characters).',
          employeeCount: 'Enter a valid number of employees (1-10000).',
          locationCount: 'Enter a valid number of locations (1-1000).',
          currentMethod: 'Tell us your current time tracking method.',
          participantCount: 'Enter a valid number of participating employees.',
          participantCountExceedsEmployees:
            'The number of participants cannot exceed the number of employees.',
          message: 'Keep the message under 2000 characters.',
          consent: 'Consent is required to apply for the beta.',
          website: 'Spam protection triggered.',
          startedAt: 'Please take a moment before submitting.',
        },
        consentPrivacyLabel: 'Privacy Policy',
        consentPrivacyPath: '/legal/privacy',
        cta: 'Apply for the beta',
        submittingCta: 'Submitting...',
        confirmation:
          'Thank you. We’ll review your application and contact you with the private testing instructions if your restaurant is selected.',
        submitError: 'We could not submit your application. Please try again.',
      },
    },
    resources: {
      heroTitle: 'Everything you need to evaluate ZANVROX.',
      heroSubtitle:
        'See the product, review security, explore the demo, and decide if ZANVROX fits your business — without booking a call first.',
      sections: [
        {
          title: 'Product overview and evaluation resources',
          description:
            'Review the product overview, workflow coverage, and onboarding model before investing time in a deeper evaluation.',
          cta: 'Review product',
          path: '/erp',
        },
        {
          title: 'Security Overview',
          description:
            'Review tenant isolation, access controls, subprocessors, and current security limitations in one public overview.',
          cta: 'Review security',
          path: '/security',
        },
        {
          title: 'Evaluation workspace and guided product review',
          description:
            'Start with the shared evaluation workspace for initial review, then contact the team if you need a more structured product discussion.',
          cta: 'Open evaluation workspace',
          path: '/resources#demo-environment',
        },
        {
          title: 'Contact and additional documentation',
          description:
            'Use the contact path for security or compliance inquiries, guided review requests, or additional evaluation detail.',
          cta: 'Contact team',
          path: '/contact',
        },
      ],
      demoEnvironment: {
        title: 'Evaluation workspace',
        subtitle:
          'A browser-based workspace for initial product review with fictional sample data.',
        accessTitle: 'Guided demo access',
        accessIntro:
          'Open the workspace, create a buyer account, and the guided demo workspace will be provisioned automatically.',
        emailLabel: 'Workspace user',
        emailValue: 'Use your work email',
        passwordLabel: 'Access code',
        passwordValue: 'Set during signup',
        note: 'No install is required. This workspace is for evaluation only, uses fictional sample data, and is not intended for real company, employee, customer, payroll, or financial data.',
        guidance: [
          'Use the workspace for an initial review of navigation, workflow coverage, and general product fit.',
          'Treat the environment as a shared evaluation surface rather than a production, pilot, or data migration workspace.',
          'For a deeper review, security/compliance questions, or additional documentation, use the contact path after initial evaluation.',
        ],
        cta: { label: 'Open evaluation workspace', path: '/resources#demo-environment' },
      },
      sitemap: {
        title: 'Evaluation materials',
        subtitle:
          'The public site is intentionally compact and focused on the materials most useful during early evaluation.',
        items: [
          'Product overview and workflow coverage',
          'Public pricing and onboarding model',
          'Security Overview and current control posture',
          'Evaluation workspace with fictional sample data',
          'Contact path for guided review and follow-up questions',
          'Legal terms and privacy information',
        ],
      },
      design: {
        title: 'How to use these resources',
        subtitle:
          'A simple evaluation path for teams that want to review product fit first and involve the team only when more detail is needed.',
        directionTitle: 'Initial product review',
        componentsTitle: 'Security and compliance review',
        statesTitle: 'When to contact the team',
        direction: [
          'Start with Product, Pricing, and Resources to understand scope, onboarding posture, and commercial fit.',
          'Use the evaluation workspace for early hands-on review with fictional data only.',
          'Treat the public materials as an initial qualification layer before requesting a deeper discussion.',
        ],
        components: [
          'Use the Security Overview for tenant isolation, access control, subprocessors, and current limitations.',
          'Use the contact path for security/compliance inquiries or to request additional documentation.',
          'Keep evaluation questions tied to currently published scope and claims.',
        ],
        states: [
          'Request a guided product review when your team has concrete workflow or rollout questions.',
          'Contact the team if you need additional detail beyond the public evaluation materials.',
          'Use the existing contact path for security overview requests and security/compliance follow-up.',
        ],
      },
    },
    about: {
      heroKicker: 'About ZANVROX',
      heroTitle: 'Built to make running a business feel simpler.',
      heroSubtitle:
        'ZANVROX brings finance, people and operations together for Canadian SMB teams that want less software clutter and more control.',
      heroPrimaryCta: { label: 'Explore ZANVROX', path: '/erp' },
      heroSecondaryCta: { label: 'Contact us', path: '/contact' },
      heroPreview: {
        title: 'Positioning snapshot',
        type: 'reports',
        caption: 'Operational control over software sprawl',
        callouts: [
          { status: 'ready', text: 'Clear support posture' },
          { status: 'ready', text: 'Product-led evaluation path' },
        ],
      },
      principles: {
        title: 'Three principles behind the site',
        subtitle:
          'The public positioning is optimized for a founder-led operating reality without lowering product standards.',
        items: [
          {
            title: 'Clarity',
            body: 'State what the product does, what it supports, and where review is still required.',
          },
          {
            title: 'Control',
            body: 'Focus on auditability, governance, and operational visibility instead of inflated SaaS hype.',
          },
          {
            title: 'Practical rollout',
            body: 'Make self-setup viable while keeping optional expert help available when complexity increases.',
          },
        ],
      },
      operatingModel: [
        {
          title: 'Built for Canadian SMB teams',
          subtitle:
            'The public website targets companies that need credible ERP control without enterprise consulting overhead on day one.',
          items: [
            'Best fit around 10-50 employees',
            'Strong value where finance and operations are split across too many tools',
            'Clear path from finance core into operations and payroll add-on scope',
          ],
        },
        {
          title: 'Commercially disciplined',
          subtitle:
            'The site is designed to reduce low-quality meetings and make expectations explicit before the first conversation.',
          items: [
            'Optional demo instead of demo-first funnel',
            'Public pricing with support tiers and onboarding expectations',
            'Security and governance claims aligned with actual product posture',
          ],
        },
      ],
      cta: {
        title: 'See if the operating model fits your team',
        subtitle: 'Use Product, Pricing, and Resources to qualify fit before reaching out.',
        primary: { label: 'View pricing', path: '/pricing' },
        secondary: { label: 'Go to contact', path: '/contact' },
      },
    },
    contact: {
      heroTitle: 'Need help deciding? Start here.',
      heroSubtitle:
        'Try the product first, check pricing, or send us a focused question. A guided walkthrough is available when you want one.',
      conversion: {
        title: 'Choose the next step that fits you.',
        subtitle:
          'You can explore ZANVROX on your own or ask for help at any point. No unnecessary sales call.',
        cards: [
          {
            title: 'Watch product overview',
            body: 'Start with the video to understand the operating model and product posture.',
          },
          {
            title: 'Explore features',
            body: 'Use Product, Pricing, and Security pages to evaluate the stack without a call.',
          },
          {
            title: 'Open the evaluation workspace',
            body: 'Validate the UI with fictional data before requesting a guided session.',
          },
          {
            title: 'Request help if needed',
            body: 'Use the forms below for an optional demo or a focused product question.',
          },
        ],
      },
      supportBlock: {
        title: 'Support expectations',
        subtitle: 'All website contact flows route to support@zanvrox.com.',
        items: [
          'Finance: email support with 48h response time',
          'Business and Operations: priority email support with 24h response time',
          'Enterprise: direct support channel plus onboarding assistance',
        ],
      },
      pricingContext: {
        title: 'Selected pricing context',
        subtitle:
          'Pricing context stays attached to your request so follow-up remains grounded in the setup you selected.',
        labels: {
          plan: 'Plan',
          billing: 'Billing',
          payroll: 'Payroll',
          offer: 'Offer',
          notSelected: 'Not selected',
          payrollInterested: 'Payroll add-on selected',
          payrollNotSelected: 'No payroll add-on selected',
        },
      },
      demoForm: {
        title: 'Request guided walkthrough',
        helper: 'Use this after your team has reviewed the product and wants a guided walkthrough.',
        confirmation:
          'Your guided walkthrough request was sent successfully. We will follow up by email.',
        submittingCta: 'Sending...',
        submitError: 'We could not submit your request. Please try again.',
        messageHint:
          'Optional. Use this to describe your current stack, rollout timing, or payroll question.',
        fields: {
          name: 'Name*',
          company: 'Company*',
          email: 'Work email*',
          companySize: 'Company size*',
          interestArea: 'Interest area*',
          message: 'Optional message',
          consent:
            'I agree to be contacted by ZANVROX about this business request. We only use this data to respond to the inquiry.',
        },
        placeholders: {
          email: 'name@company.com',
          companySize: 'Select company size',
          interestArea: 'Select area of interest',
          message: 'What do you want to validate in a guided session?',
        },
        options: {
          companySizes: ['1-10 employees', '10-50 employees', '50-100 employees', '100+ employees'],
          interestAreas: [
            'Finance',
            'Business',
            'Operations',
            'Workforce',
            'Payroll add-on',
            'Guided Implementation',
            'Enterprise rollout',
            'Integrations / API',
          ],
        },
        errors: {
          name: 'Enter your name.',
          company: 'Enter your company name.',
          email: 'Enter a valid work email.',
          companySize: 'Select company size.',
          interestArea: 'Select an interest area.',
          message: 'Keep the message under 2000 characters.',
          consent: 'Consent is required to submit this form.',
          startedAt: 'Please take a moment before submitting.',
          website: 'Spam protection triggered.',
        },
        cta: 'Request guided walkthrough',
      },
      briefForm: {
        title: 'Ask a product question',
        helper:
          'Use this for product fit, support, onboarding, implementation, or payroll scope questions.',
        confirmation: 'Your message was sent successfully. We will reply by email.',
        submittingCta: 'Sending...',
        submitError: 'We could not submit your request. Please try again.',
        messageHint:
          'Optional. Use this if you want to describe your workflow, support need, or implementation question.',
        fields: {
          name: 'Name*',
          company: 'Company*',
          email: 'Work email*',
          companySize: 'Company size*',
          interestArea: 'Interest area*',
          message: 'Optional message',
          consent: 'I agree to receive the requested follow-up from ZANVROX.',
        },
        placeholders: {
          email: 'name@company.com',
          companySize: 'Select company size',
          interestArea: 'Select area of interest',
          message: 'What would you like clarified before your team spends more evaluation time?',
        },
        options: {
          companySizes: ['1-10 employees', '10-50 employees', '50-100 employees', '100+ employees'],
          interestAreas: [
            'Product fit',
            'Pricing and support',
            'Sandbox access',
            'Data import',
            'Payroll add-on',
            'Guided Implementation',
          ],
        },
        errors: {
          name: 'Enter your name.',
          company: 'Enter your company name.',
          email: 'Enter a valid work email.',
          companySize: 'Select company size.',
          interestArea: 'Select an interest area.',
          message: 'Keep the message under 2000 characters.',
          consent: 'Consent is required to submit this form.',
          startedAt: 'Please take a moment before submitting.',
          website: 'Spam protection triggered.',
        },
        cta: 'Send question',
      },
    },
    legal: {
      privacy: {
        title: 'Privacy Policy',
        updated: 'December 19, 2026',
        updatedLabel: 'Last updated',
        paragraphs: [
          'For privacy questions or complaints, contact the privacy officer at ZANVROX Technologies Inc. at support@zanvrox.com. Some providers may process data outside Canada, including in the United States. If your concern remains unresolved, consult the relevant authority at priv.gc.ca or, in Québec, cai.gouv.qc.ca.',
          'This policy explains how ZANVROX handles personal information on this website and in the ZANVROX ERP and ZANVROX Workforce apps (Manager and Employee, on the web, on Android and on iOS). Information that a company enters about its own staff is handled on that company’s behalf and under its instructions.',
          'ZANVROX collects business contact information submitted through this website for product evaluation, demo scheduling, beta applications, and documentation requests.',
          'We process submitted data for sales and product qualification purposes only.',
          'To provide the apps we process account details (name, e-mail address, phone number, role and organization), the work information that employers and employees enter (schedules, clock events, timesheets, tasks, leave, shift reports, checklists, chat messages and their attachments, onboarding documents such as TD1 forms, SIN confirmation or direct-deposit details, and the pay information an employer makes available to an employee), and sign-in and security records (sign-in events, the device registration used for access control, and two-step verification). This information is visible only to the person concerned and to the authorized members of their organization.',
          'ZANVROX Workforce uses device location only at the moment an employee clocks in or clocks out, and only where an employer has enabled location-aware verification for a work location. Location is tied to that specific clock event, not collected continuously or used to track an employee outside of authorized clock-in and clock-out moments.',
          'Workforce location and clock-event data is used to verify that a clock-in or clock-out happened at an authorized work location, and to support the resulting timesheet. It is visible to the employee and to that employer’s authorized managers. The place of a clock event is described from the employer’s own registered work locations (name, address, whether it is inside the authorized area, and the distance); the coordinates are not sent to any other service. Searching for a work-location address in location settings sends only the typed address to the Nominatim service of the OpenStreetMap Foundation. Opening a map link takes you to Google Maps.',
          'Employees can decline to grant location permission; depending on the employer’s configuration, this may mean a clock event cannot be verified as location-aware, and the employer should provide an alternative process.',
          'If you allow notifications, your browser or device registers a push subscription with its push service (on Android, Google Firebase Cloud Messaging). We use it only to send work notifications, which you can turn off at any time.',
          'When you send a report, suggestion or comment from Help & feedback in the ZANVROX apps, we receive the subject and description you write, any screenshots you choose to attach (PNG, JPEG or WebP images), your account and organization identifiers, your role, and basic technical details: app version, screen, operating system, browser, device type and whether the Android app was used. Reports, replies and screenshots are visible only to you and to authorized ZANVROX support staff, not to your employer’s managers. Please check that screenshots do not show confidential information.',
          'To detect and fix technical problems, the ZANVROX apps and this website record error reports: error type and a filtered message, the page or screen where it happened, app version, browser and operating system, connection status and, when you are signed in, a pseudonymous internal account identifier. Errors before you sign in (for example on the sign-in, password recovery or registration pages) and on this website are recorded without any account identifier. Passwords, authentication tokens, message content, form entries, precise location and salary information are not collected in error reports, and e-mail addresses and long numbers are removed from error messages. If an error happens while the device is offline, a filtered copy is kept on the device for up to 24 hours and sent when the connection returns. We do not record sessions or take automatic screenshots, and we do not use third-party error-monitoring services.',
          'To limit abuse of the error reporting used before sign-in and on this website, the sender’s IP address is turned into a keyed code that changes every day. The code is used only to count requests, is kept for at most two hours, is not stored with error reports and is not used to locate you. The IP address itself is not stored by this feature; our hosting and database providers keep IP addresses in their own security logs for a limited time.',
          'E-mails that the service sends, for example a timesheet sent by a manager, are delivered through Resend. Resend tells us whether each message was delivered, rejected by the recipient’s mail server or reported as spam, and we keep that status with the message so the sender can see it. We do not track whether e-mails are opened or links are clicked.',
          'When a problem you reported has been fixed, we may tell you automatically in Help & feedback. This only happens when every error linked to your report has been verified as fixed and has not happened again for at least 24 hours.',
          'ZANVROX keeps the service working with an automated maintenance system that detects, investigates and repairs software errors. Most of it is ordinary software. When an error needs a deeper analysis, technical information about it (error type, a filtered message, the screen and app version, how often it happens) is analyzed by Claude, an AI service of Anthropic, together with ZANVROX’s own source code. Before this information leaves our systems it is filtered automatically: it contains no account, organization or device identifiers, and names, e-mail addresses, numbers, quoted text, keys and identifiers in links are removed. It is used only to repair the software, never to make decisions about people.',
          'Service providers that process information to run the service: Supabase (database, sign-in, file storage and server functions), Vercel (hosting of the apps and this website), Resend (e-mail delivery), Google (distribution on Google Play and push notifications on Android). Anthropic receives only the filtered technical error information described above, under its own terms. The OpenStreetMap Foundation receives only the work-location addresses searched in location settings. Integrations that a company chooses to connect, such as Square, receive data under that company’s decision. We do not sell personal information. The only advertising-related use is the consent-based measurement described below. OpenAI processes the requests made to the AI features of ZANVROX ERP, the translation of dynamic interface text, and the text of the product suggestions sent through Help & feedback, which it evaluates for the ZANVROX team: names, company names, e-mail addresses, phone numbers, links and other numbers are removed before the text is sent, and OpenAI does not store the response. The product needs that employees describe are matched with their organization’s own catalogue inside ZANVROX, without AI.',
          'Advertising measurement (Meta Pixel): only if you choose “Accept” in the banner, this website loads the Meta Platforms pixel. It sets cookies and sends Meta the pages you visit and the fact that a form was submitted (never its contents) so we can measure our advertising campaigns. If you reject or do not choose, nothing is loaded. You can change your choice at any time with the button at the end of this policy; withdrawing removes Meta’s cookies from this website.',
          'Website statistics (Google Analytics, through Google Tag Manager): this website loads Google Tag Manager with all Google measurement turned off by default (Google Consent Mode). Only if you choose “Accept” in the same banner does Google Analytics set cookies and record the pages you visit, the language and region you choose, clicks on app-store links and the fact that a form was submitted (never its contents or your contact details). Before that, Google may receive only cookieless technical signals without identifiers. We do not use Google data for ad personalization. One choice covers Google and Meta and can be changed with the same button; withdrawing removes the Google Analytics cookies from this website.',
          'Support reports, replies and screenshots are kept while a report is open and deleted 24 months after it is resolved or closed. Error reports are deleted or anonymized after 90 days; only a technical summary of each type of error, without personal data, is kept longer so that problems that come back can be recognized. The availability of the service is checked automatically using public pages and test accounts only, without accessing customer data. Workforce and other operational records are retained for as long as needed to support payroll, timesheet, and employment record-keeping requirements, and are protected with the same access and security controls described in our Security page.',
          'Quote requests (zanvrox.com): we collect your email, optional name or company, project details, optional budget, handover preference and files, plus your language and display currency, to prepare the estimate you asked for. We never add you to marketing lists.',
          'Attached files are stored privately in Canada and are not opened until an antivirus scan has cleared them. They are never sent to third-party scanning services; rejected files are deleted at once. Antivirus scans and encrypted backups run on temporary, isolated GitHub Actions machines (GitHub, Inc.) that are erased after each run.',
          'To prevent abuse we keep, with each request, a keyed one-way hash of your email and IP address (not the addresses themselves) and your browser\'s user agent.',
          'Retention: quote requests are deleted automatically after 180 days and attachments after 90 days. Encrypted backups are kept for up to 30 days.',
          'Display currency: our hosting provider tells our server the country of your IP address so prices can be shown in your currency; we do not store it. Exchange rates come from a public rate service contacted by our server without any of your data. Prices are always set in CAD; converted amounts are indicative.',
          'You may request access, correction, or deletion of your data by contacting support@zanvrox.com. Signed-in users can also request account deletion from Settings; the request is recorded and ZANVROX is notified to process it. We then delete or anonymize the sign-in account, profile, notification subscriptions and the information that does not have to be kept; records that an employer must keep by law (payroll, tax, employment, financial, security and audit records) may be retained for the required period with restricted access. Support reports are deleted together with the account. In chat, a deleted message keeps neither its text nor its file. When an account is deleted, its reactions are deleted; its messages and files are deleted at once in conversations where no other active member remains, and in conversations with other active members they are kept for those members for 12 months and then deleted. Other people’s messages are not affected.',
          'Information is transmitted over encrypted connections (HTTPS). Access is limited to each organization by database rules, and sign-in can be protected with two-step verification.',
        ],
      },
      terms: {
        title: 'Terms of Service',
        updated: 'August 7, 2026',
        updatedLabel: 'Last updated',
        paragraphs: [
          'This website provides product information, product evaluation resources, contact forms, and beta-program application forms for ZANVROX ERP and ZANVROX Workforce.',
          'Website content is informational and does not constitute a binding product commitment.',
          'Product scope and commercial terms are finalized in signed agreements.',
        ],
      },
      accountDeletion: {
        title: 'Request account deletion',
        updated: 'August 7, 2026',
        updatedLabel: 'Last updated',
        intro: 'Delete your ZANVROX Employee, Manager, or ERP sign-in account.',
        selfServiceTitle: 'Self-service deletion',
        selfServiceBody:
          'The fastest and most secure method is to sign in, open Settings, and select Account deletion. The application will verify your identity and let you track or cancel a pending request.',
        steps: [
          'Sign in to your ZANVROX account.',
          'Open Settings.',
          'Select Account deletion.',
          'Confirm your identity and submit the request.',
        ],
        emailFallbackTitle: 'If you cannot sign in',
        emailFallbackBody:
          'Email support@zanvrox.com from the address registered to your account and use "Account deletion request" as the subject. We may request additional identity verification.',
        retentionTitle: 'What we keep',
        retentionBody:
          'We delete or anonymize the sign-in identity, personal profile, device subscriptions, and information that is not required to be retained. Payroll, tax, employment, financial, inventory traceability, security, and audit records may be retained for legally required periods with restricted access.',
        appLinkLabel: 'Open the account deletion page',
        appLinkPath: 'https://app.zanvrox.com/account-deletion',
      },
    },
    notFound: {
      title: 'Page not found',
      subtitle: 'The URL does not match the published ZANVROX site structure.',
      cta: 'Go home',
    },
  },

  footer: {
    companyDescription:
      'Integrated ERP for Canadian SMB teams that need finance, operations, tax workflow support, and payroll workflows in one controlled stack.',
    headquarters: 'Toronto, Ontario, Canada',
    email: 'support@zanvrox.com',
    sections: [
      {
        title: 'Products',
        links: [
          { label: 'ERP', path: '/erp' },
          { label: 'Workforce', path: '/workforce' },
          { label: 'Workforce for Restaurants', path: '/workforce/restaurants' },
          { label: 'Pricing', path: '/pricing' },
        ],
      },
      {
        title: 'Resources',
        links: [
          { label: 'Resources', path: '/resources' },
          { label: 'Security', path: '/security' },
          { label: 'Privacy', path: '/legal/privacy' },
          { label: 'Terms', path: '/legal/terms' },
          { label: 'Account deletion', path: '/account-deletion' },
          { label: 'Contact', path: '/contact' },
        ],
      },
    ],
    links: [
      { label: 'ERP', path: '/erp' },
      { label: 'Workforce', path: '/workforce' },
      { label: 'Pricing', path: '/pricing' },
      { label: 'Resources', path: '/resources' },
      { label: 'Security', path: '/security' },
      { label: 'About', path: '/about' },
      { label: 'Contact', path: '/contact' },
      { label: 'Privacy', path: '/legal/privacy' },
      { label: 'Terms', path: '/legal/terms' },
      { label: 'Account deletion', path: '/account-deletion' },
    ],
    // Used only on the workforce.zanvrox.com host (see src/utils/workforceHost.js).
    workforce: {
      sections: [
        {
          title: 'Workforce',
          links: [
            { label: 'Workforce', path: '/workforce' },
            { label: 'Pricing', path: '/workforce/pricing' },
            { label: 'Restaurants', path: '/workforce/restaurants' },
            { label: 'Beta', path: '/workforce/beta' },
            { label: 'Security', path: '/security' },
          ],
        },
        {
          title: 'Support',
          links: [
            { label: 'Support', path: '/contact' },
            { label: 'Privacy', path: '/legal/privacy' },
            { label: 'Terms', path: '/legal/terms' },
            { label: 'Account deletion', path: '/account-deletion' },
          ],
        },
      ],
      erpLink: { label: 'ZANVROX ERP', path: '/erp' },
    },
  },
  seo: {
    home: {
      title: 'ZANVROX | Canadian Operations ERP for Growing SMBs',
      description:
        'Integrated ERP for Canadian SMB teams with accounting, invoicing, inventory, warehouse, production, governance, tax workflow support, and payroll add-on support.',
      path: '/',
    },
    product: {
      title: 'ZANVROX ERP | Finance, Operations and Workforce Platform',
      description:
        'Explore finance, invoicing, expenses, purchasing, inventory, operations, reporting, payroll workflows, and ZANVROX Workforce inside the ZANVROX ERP stack.',
      path: '/erp',
    },
    workforce: {
      title: 'ZANVROX Workforce | Time Tracking, Scheduling & Tasks',
      description:
        'Clock in and out, manage schedules, track timesheets and organize daily tasks with ZANVROX Workforce.',
      path: '/workforce',
    },
    workforceRestaurants: {
      title: 'Restaurant Workforce Management | ZANVROX Workforce',
      description: 'Clock-ins, schedules, timesheets and daily team tasks for restaurant teams.',
      path: '/workforce/restaurants',
    },
    workforceBeta: {
      title: 'Ontario Restaurant Beta | ZANVROX Workforce',
      description: 'Ontario restaurants can apply to test ZANVROX Workforce before public launch.',
      path: '/workforce/beta',
    },
    security: {
      title: 'Security | ZANVROX',
      description:
        'Review tenant isolation, role controls, approvals, governance, and architecture safeguards behind ZANVROX.',
      path: '/security',
    },
    pricing: {
      title: 'Pricing | ZANVROX ERP and ZANVROX Workforce',
      description:
        'ZANVROX ERP and ZANVROX Workforce are priced independently. See ERP pricing (Finance, Business, Operations, Enterprise) or Workforce pricing (Starter, Team, Business, Multi-location) in CAD.',
      path: '/pricing',
    },
    workforcePricing: {
      title: 'ZANVROX Workforce Pricing | Starter, Team, Business',
      description:
        'CAD pricing per location for ZANVROX Workforce: Starter, Team, Business, and custom Multi-location plans. No ERP purchase required.',
      path: '/workforce/pricing',
    },
    erpPricing: {
      title: 'ZANVROX ERP Pricing | Finance, Business, Operations, Enterprise',
      description:
        'CAD pricing for ZANVROX ERP: Finance, Business, Operations, and Enterprise, plus the payroll add-on and optional Guided Implementation.',
      path: '/erp/pricing',
    },
    resources: {
      title: 'Resources | ZANVROX',
      description:
        'Use product resources, evaluation workspace guidance, and security overview material to self-evaluate ZANVROX.',
      path: '/resources',
    },
    about: {
      title: 'About | ZANVROX',
      description:
        'Learn how ZANVROX positions finance, operations, governance, and rollout discipline for Canadian SMB teams.',
      path: '/about',
    },
    contact: {
      title: 'Contact | ZANVROX',
      description:
        'Request an optional demo or ask a focused product, payroll, onboarding, or implementation question.',
      path: '/contact',
    },
    privacy: {
      title: 'Privacy Policy | ZANVROX',
      description: 'Privacy policy for ZANVROX website and related lead processing.',
      path: '/legal/privacy',
    },
    terms: {
      title: 'Terms of Service | ZANVROX',
      description: 'Terms of service governing use of ZANVROX website and materials.',
      path: '/legal/terms',
    },
    accountDeletion: {
      title: 'Account Deletion | ZANVROX',
      description: 'How to request deletion of a ZANVROX account and associated data.',
      path: '/account-deletion',
    },
  },
};

export default siteContentEn;
