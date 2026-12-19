import { useEffect, useState } from 'react';
import en from './en';
import { getProductLocale, loadProductLocale } from '../../commercial/locales';
import { CORPORATE_LANGUAGES, getLanguageMeta } from './languages';

export { CORPORATE_LANGUAGES, getLanguageMeta };

const LOADERS = {
  es: () => import('./es'),
  fr: () => import('./fr'),
  de: () => import('./de'),
  pt: () => import('./pt'),
  zh: () => import('./zh'),
  ar: () => import('./ar'),
  pa: () => import('./pa'),
  tl: () => import('./tl'),
};

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Missing keys (objects, arrays or strings) fall back to English.
export const mergeWithEnglish = (base, override) => {
  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    return base.map((item, i) => mergeWithEnglish(item, override[i]));
  }
  if (isObject(base)) {
    const out = {};
    Object.keys(base).forEach((k) => {
      out[k] = mergeWithEnglish(base[k], override?.[k]);
    });
    return out;
  }
  return typeof override === 'string' && override ? override : base;
};

const applyApprovedCopy = (code, copy) => {
  const approvedEn=getProductLocale('en').home;
  const texts=getProductLocale(code).home;
  const mapping=new Map(Object.entries(approvedEn).filter(([key])=>/^\d+$/.test(key) && key !== '0').map(([key,text])=>[text,texts[key]]));
  const walk=(base,value)=> typeof base==='string' ? (mapping.get(base)||value) : Array.isArray(base) ? base.map((item,i)=>walk(item,value?.[i])) : base&&typeof base==='object' ? Object.fromEntries(Object.entries(base).map(([key,item])=>[key,walk(item,value?.[key])])) : value;
  const result=walk(en,copy);
  result.hero={...result.hero,title1:texts['13'],title2:texts['14']};
  result.products.body=({en:'Four products, distinct purposes. Explore ERP, Workforce, Vyralzo and GloryLeap, including our products in development.',es:'Cuatro productos con propósitos distintos. Explora ERP, Workforce, Vyralzo y GloryLeap, incluidos nuestros productos en desarrollo.',fr:'Quatre produits aux objectifs distincts. Découvrez ERP, Workforce, Vyralzo et GloryLeap, y compris nos produits en développement.',de:'Vier Produkte mit unterschiedlichen Aufgaben. Entdecke ERP, Workforce, Vyralzo und GloryLeap, auch unsere Produkte in Entwicklung.',pt:'Quatro produtos com objetivos distintos. Explore ERP, Workforce, Vyralzo e GloryLeap, incluindo os produtos em desenvolvimento.',zh:'四款产品，各有专长。探索 ERP、Workforce、Vyralzo 和 GloryLeap，包括开发中的产品。',ar:'أربعة منتجات لأهداف مختلفة. استكشف ERP وWorkforce وVyralzo وGloryLeap، بما فيها المنتجات قيد التطوير.',pa:'ਚਾਰ ਉਤਪਾਦ, ਵੱਖਰੇ ਮਕਸਦ। ERP, Workforce, Vyralzo ਅਤੇ GloryLeap ਵੇਖੋ, ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਵਿਕਾਸ ਅਧੀਨ ਉਤਪਾਦ ਵੀ ਹਨ।',tl:'Apat na produkto na may magkakaibang layunin. Tuklasin ang ERP, Workforce, Vyralzo at GloryLeap, kasama ang mga produktong ginagawa pa.'})[code];
  const fx=getProductLocale(code).currency;
  result.pricing={...result.pricing,fxCad:fx.base,fxFailed:fx.unavailable,fxConverted:fx.converted};
  return result;
};
const cache = new Map([['en', applyApprovedCopy('en',en)]]);

export const loadCorporateCopy = async (code) => {
  if (cache.has(code)) return cache.get(code);
  const loader = LOADERS[code];
  if (!loader) return en;
  const [module] = await Promise.all([loader(), loadProductLocale(code)]);
  const merged = applyApprovedCopy(code,mergeWithEnglish(en, module.default));
  cache.set(code, merged);
  return merged;
};

export function useCorporateCopy(code) {
  const [state, setState] = useState(() => ({ code, copy: cache.get(code) || en }));

  useEffect(() => {
    let active = true;
    loadCorporateCopy(code)
      .then((copy) => active && setState({ code, copy }))
      .catch(() => active && setState({ code, copy: en }));
    return () => {
      active = false;
    };
  }, [code]);

  return state.copy;
}

// "{date}" style placeholders.
export const format = (template, values) =>
  String(template).replace(/\{(\w+)\}/g, (_, key) => values?.[key] ?? '');
