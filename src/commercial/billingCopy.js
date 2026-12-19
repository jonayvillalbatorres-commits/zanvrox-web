// Monthly toggle, annual toggle, annual unit, savings and Workforce billing channel.
const labels = {
  en: ['Monthly', 'Annual', 'year', 'Save 2 months with annual billing', 'Subscriptions through the App Store or Google Play'],
  es: ['Mensual', 'Anual', 'año', 'Ahorra 2 meses con el pago anual', 'Suscripciones a través del App Store o Google Play'],
  fr: ['Mensuel', 'Annuel', 'an', 'Économisez 2 mois avec le paiement annuel', 'Abonnements via l’App Store ou Google Play'],
  de: ['Monatlich', 'Jährlich', 'Jahr', 'Bei jährlicher Zahlung 2 Monate sparen', 'Abos über den App Store oder Google Play'],
  pt: ['Mensal', 'Anual', 'ano', 'Poupe 2 meses com o pagamento anual', 'Subscrições pela App Store ou Google Play'],
  zh: ['月付', '年付', '年', '年付节省两个月费用', '通过 App Store 或 Google Play 订阅'],
  ar: ['شهري', 'سنوي', 'سنة', 'وفّر قيمة شهرين عند الدفع السنوي', 'الاشتراكات عبر App Store أو Google Play'],
  pa: ['ਮਹੀਨਾਵਾਰ', 'ਸਾਲਾਨਾ', 'ਸਾਲ', 'ਸਾਲਾਨਾ ਭੁਗਤਾਨ ਨਾਲ 2 ਮਹੀਨਿਆਂ ਦੀ ਬਚਤ ਕਰੋ', 'App Store ਜਾਂ Google Play ਰਾਹੀਂ ਗਾਹਕੀ'],
  tl: ['Buwanan', 'Taunan', 'taon', 'Makatipid ng 2 buwan sa taunang bayad', 'Mga subscription sa App Store o Google Play'],
};

export const billingCopy = (language) => labels[language] || labels.en;

const paused = {
  en: 'Online subscriptions coming soon', es: 'Suscripción en línea próximamente',
  fr: 'Abonnement en ligne bientôt disponible', de: 'Online-Abo bald verfügbar',
  pt: 'Assinatura online em breve', zh: '在线订阅即将开放', ar: 'الاشتراك عبر الإنترنت قريبًا',
  pa: 'ਆਨਲਾਈਨ ਗਾਹਕੀ ਜਲਦੀ ਆ ਰਹੀ ਹੈ', tl: 'Malapit na ang online na subscription',
};
export const subscriptionsPaused = (language) => paused[language] || paused.en;

const exploreLabels = {
  en: 'Explore the ERP',
  es: 'Explorar el ERP',
  fr: 'Découvrir l’ERP',
  de: 'ERP entdecken',
  pt: 'Explorar o ERP',
  zh: '探索 ERP',
  ar: 'استكشف ERP',
  pa: 'ERP ਦੇਖੋ',
  tl: 'Tuklasin ang ERP',
};
export const exploreErp = language => exploreLabels[language] || exploreLabels.en;

// Independent self-service ERP trial.
const enrollment = {
  en: ['Try free for 14 days', 'One trial per new customer. No card, commitment or automatic charge.'],
  es: ['Probar gratis 14 días', 'Una prueba por cliente nuevo. Sin tarjeta, sin compromiso y sin cobros automáticos.'],
  fr: ['Essayer gratuitement pendant 14 jours', 'Un essai par nouveau client. Sans carte ni prélèvement automatique.'],
  de: ['14 Tage kostenlos testen', 'Ein Test pro Neukunde. Keine Karte, keine automatische Abbuchung.'],
  pt: ['Experimentar grátis por 14 dias', 'Um teste por novo cliente. Sem cartão nem cobranças automáticas.'],
  zh: ['免费试用 14 天', '每位新客户仅可试用一次。无需银行卡，不会自动扣费。'],
  ar: ['جرّب مجانًا لمدة 14 يومًا', 'تجربة واحدة لكل عميل جديد. لا حاجة إلى بطاقة ولا خصم تلقائي.'],
  pa: ['14 ਦਿਨ ਮੁਫ਼ਤ ਅਜ਼ਮਾਓ', 'ਹਰੇਕ ਨਵੇਂ ਗਾਹਕ ਲਈ ਸਿਰਫ਼ ਇੱਕ ਵਾਰ। ਕਾਰਡ ਦੀ ਲੋੜ ਨਹੀਂ। ਆਪਣੇ ਆਪ ਪੈਸੇ ਨਹੀਂ ਕੱਟੇ ਜਾਣਗੇ।'],
  tl: ['Subukan nang libre sa loob ng 14 na araw', 'Isang pagsubok bawat bagong customer. Walang kailangang card o awtomatikong singil.'],
};
export const enrollmentCopy = language => enrollment[language] || enrollment.en;

const upcomingTrial = {
  "en": "Coming soon · 14-day free trial",
  "es": "Próximamente · 14 días gratis",
  "fr": "Bientôt disponible · 14 jours gratuits",
  "de": "Demnächst · 14 Tage kostenlos",
  "pt": "Em breve · 14 dias grátis",
  "zh": "即将推出 · 免费试用 14 天",
  "ar": "قريبًا · تجربة مجانية لمدة 14 يومًا",
  "pa": "ਜਲਦੀ ਆ ਰਿਹਾ ਹੈ · 14 ਦਿਨ ਮੁਫ਼ਤ",
  "tl": "Malapit na · 14 na araw na libreng pagsubok"
};
export const trialEnabled = () => import.meta.env.VITE_ERP_TRIAL_ENABLED !== 'false';
export const trialTitle = language => trialEnabled()
  ? enrollmentCopy(language)[0] : upcomingTrial[language] || upcomingTrial.en;
