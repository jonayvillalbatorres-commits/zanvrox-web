// New subscriptions, CAD before taxes. ERP introductory rates cover the first
// 12 months. Renewal amounts are explicit. Annual billing keeps 10 paid
// months for ERP/Workforce. Existing Stripe contracts are managed separately.
const fixedPlan = ({ slug, name, monthlyCad, annualCad, employeeLimit = null, popular = false }) =>
  Object.freeze({
    slug,
    name,
    pricingKind: 'fixed',
    currency: 'CAD',
    monthlyCad,
    annualCad,
    employeeLimit,
    popular,
  });

export const WORKFORCE_PLANS = Object.freeze({
  starter: fixedPlan({
    slug: 'starter',
    name: 'Starter',
    monthlyCad: 19.99,
    annualCad: 199.9,
    employeeLimit: 10,
  }),
  team: fixedPlan({
    slug: 'team',
    name: 'Team',
    monthlyCad: 39.99,
    annualCad: 399.9,
    employeeLimit: 25,
    popular: true,
  }),
  business: fixedPlan({
    slug: 'business',
    name: 'Business',
    monthlyCad: 69.99,
    annualCad: 699.9,
    employeeLimit: 50,
  }),
  multiLocation: Object.freeze({
    slug: 'multi-location',
    name: 'Multi-location',
    pricingKind: 'custom',
    currency: 'CAD',
    locationBasis: 'per_location',
  }),
});

export const ERP_PLANS = Object.freeze({
  finance: Object.freeze({
    ...fixedPlan({ slug: 'finance', name: 'Finance', monthlyCad: 49, annualCad: 490 }),
    introMonths: 12,
    afterCad: 59,
    afterAnnualCad: 590,
    workforceRule: 'standalone_standard_price',
    workforceDiscountPercent: 0,
  }),
  business: Object.freeze({
    ...fixedPlan({
      slug: 'business',
      name: 'Business',
      monthlyCad: 99,
      annualCad: 990,
      popular: true,
    }),
    introMonths: 12,
    afterCad: 129,
    afterAnnualCad: 1290,
    workforceRule: 'standalone_standard_price',
    workforceDiscountPercent: 0,
  }),
  operations: Object.freeze({
    ...fixedPlan({ slug: 'operations', name: 'Operations', monthlyCad: 189, annualCad: 1890 }),
    introMonths: 12,
    afterCad: 249,
    afterAnnualCad: 2490,
    workforceRule: 'included_for_covered_scope',
    workforceEmployeeLimit: WORKFORCE_PLANS.team.employeeLimit,
    workforceLocationLimit: 1,
    workforceDiscountPercent: null,
  }),
  enterprise: Object.freeze({
    slug: 'enterprise',
    name: 'Enterprise',
    pricingKind: 'custom',
    currency: 'CAD',
    workforceRule: 'included_by_contract',
  }),
});

export const COMMERCIAL_POLICIES = Object.freeze({
  workforce: Object.freeze({ annualFreeMonths: 2, locationBasis: 'per_location' }),
  erp: Object.freeze({ annualFreeMonths: 2 }),
});

export const PAYROLL_ADD_ON = Object.freeze({
  currency: 'CAD',
  monthlyBaseCad: 59,
  monthlyPerEmployeeCad: 6,
  includedWithWorkforce: false,
});
export const GUIDED_IMPLEMENTATION = Object.freeze({
  currency: 'CAD',
  minimumCad: 3500,
  maximumCad: 7500,
  billingKind: 'one_time',
  optional: true,
});
export const ERP_PLAN_ORDER = Object.freeze(['finance', 'business', 'operations', 'enterprise']);
export const WORKFORCE_PLAN_ORDER = Object.freeze([
  'starter',
  'team',
  'business',
  'multi-location',
]);
export const DEMO_UPGRADE_BILLING_ROLES = Object.freeze(['owner', 'admin', 'accounting']);

export const getErpPlan = (slug) => ERP_PLANS[String(slug || '').trim()] || null;
export const getWorkforcePlan = (slug) =>
  WORKFORCE_PLANS[
    String(slug || '')
      .replace(/^workforce-/, '')
      .trim()
  ] || null;
export const canRequestDemoUpgrade = (role) =>
  DEMO_UPGRADE_BILLING_ROLES.includes(
    String(role || '')
      .trim()
      .toLowerCase()
  );
