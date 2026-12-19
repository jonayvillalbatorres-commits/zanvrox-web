import { getErpHostRedirect, isErpHost } from './erpHost';

describe('erp host preparation', () => {
  it('detects erp.* hosts only', () => {
    expect(isErpHost('erp.zanvrox.com')).toBe(true);
    expect(isErpHost('zanvrox.com')).toBe(false);
    expect(isErpHost('workforce.zanvrox.com')).toBe(false);
    expect(isErpHost('localhost')).toBe(false);
  });

  it('aliases /pricing to ERP pricing only on erp.*', () => {
    expect(getErpHostRedirect('/pricing', 'erp.zanvrox.com')).toBe('/erp/pricing');
    expect(getErpHostRedirect('/pricing', 'zanvrox.com')).toBeNull();
    expect(getErpHostRedirect('/', 'erp.zanvrox.com')).toBeNull();
  });
});
