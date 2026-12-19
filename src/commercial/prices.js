import { ERP_PLANS, WORKFORCE_PLANS, PAYROLL_ADD_ON } from '../commercial-config';
import { MARKETING_PRICES } from './marketingCatalogue';

// Plan identity (slug, name, limits, purchase rules) comes from the ERP
// catalogue; the displayed monthly prices come from the web's own marketing
// catalogue. Plans without an approved fixed price are shown as "Consult".
const withMarketingPrice = (plans, prices) =>
  Object.freeze(
    Object.values(plans).map((plan) => {
      const price = plan.pricingKind === 'fixed' ? prices[plan.slug] : null;
      return Object.freeze({
        ...plan,
        monthlyCad: price ? price.monthlyCad : null,
        afterCad: price?.afterCad ?? null,
      });
    })
  );

export const COMMERCIAL_PRICES = Object.freeze({
  erp: withMarketingPrice(ERP_PLANS, MARKETING_PRICES.erp),
  workforce: withMarketingPrice(WORKFORCE_PLANS, MARKETING_PRICES.workforce),
  payroll: Object.freeze({
    base: PAYROLL_ADD_ON.monthlyBaseCad,
    employee: PAYROLL_ADD_ON.monthlyPerEmployeeCad,
  }),
});
