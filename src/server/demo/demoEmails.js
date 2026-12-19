// Private demo link email, 9 languages (EN/ES reviewed, others machine-prepared).
// The link carries the token in the URL fragment (#t=…): it is never sent to
// any server by link scanners or logged in access logs, and opening the page
// does nothing until the visitor presses "Start".
import { escapeHtml } from '../quote/quoteEmails.js';

const PRODUCT_NAMES = {
  erp: 'ZANVROX ERP',
  workforce: 'ZANVROX Workforce',
  both: 'ZANVROX ERP + ZANVROX Workforce',
};

export const DEMO_EMAIL_COPY = Object.freeze({
  en: {
    subject: 'Your private ZANVROX demo link',
    intro: 'Here is your private link to try {product}.',
    button: 'Open my demo page',
    deadline: 'The link works once and must be used before {time} (UTC).',
    clock: 'Your 60 minutes start only when you press “Start” on the page, not when this email arrives.',
    scope: 'The demo uses fictional data. Payments, banking, payroll filings, integrations and permission changes are disabled.',
    forward: 'Do not forward this email: anyone with the link can start your demo.',
    ignore: 'If you did not request this, ignore this email. Nothing will happen and no account is created for you.',
    privacy: 'How we handle your data',
  },
  es: {
    subject: 'Tu enlace privado a la demo de ZANVROX',
    intro: 'Este es tu enlace privado para probar {product}.',
    button: 'Abrir mi página de demo',
    deadline: 'El enlace funciona una sola vez y debe usarse antes de las {time} (UTC).',
    clock: 'Tus 60 minutos empiezan solo cuando pulses «Empezar» en la página, no al recibir este correo.',
    scope: 'La demo usa datos ficticios. Pagos, banca, presentaciones de nómina, integraciones y cambios de permisos están desactivados.',
    forward: 'No reenvíes este correo: cualquiera con el enlace puede iniciar tu demo.',
    ignore: 'Si no lo has solicitado, ignora este correo. No ocurrirá nada y no se crea ninguna cuenta a tu nombre.',
    privacy: 'Cómo tratamos tus datos',
  },
  fr: {
    subject: 'Votre lien privé vers la démo ZANVROX',
    intro: 'Voici votre lien privé pour essayer {product}.',
    button: 'Ouvrir ma page de démo',
    deadline: 'Le lien ne fonctionne qu’une fois et doit être utilisé avant {time} (UTC).',
    clock: 'Vos 60 minutes ne commencent que lorsque vous appuyez sur « Commencer » sur la page, pas à la réception de cet e-mail.',
    scope: 'La démo utilise des données fictives. Paiements, banque, déclarations de paie, intégrations et changements d’autorisations sont désactivés.',
    forward: 'Ne transférez pas cet e-mail : toute personne disposant du lien peut démarrer votre démo.',
    ignore: 'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail. Rien ne se passera et aucun compte n’est créé.',
    privacy: 'Comment nous traitons vos données',
  },
  de: {
    subject: 'Ihr privater Link zur ZANVROX-Demo',
    intro: 'Hier ist Ihr privater Link, um {product} auszuprobieren.',
    button: 'Meine Demo-Seite öffnen',
    deadline: 'Der Link funktioniert einmal und muss vor {time} (UTC) verwendet werden.',
    clock: 'Ihre 60 Minuten beginnen erst, wenn Sie auf der Seite „Starten“ drücken, nicht beim Eingang dieser E-Mail.',
    scope: 'Die Demo verwendet fiktive Daten. Zahlungen, Banking, Lohnmeldungen, Integrationen und Berechtigungsänderungen sind deaktiviert.',
    forward: 'Leiten Sie diese E-Mail nicht weiter: Jeder mit dem Link kann Ihre Demo starten.',
    ignore: 'Wenn Sie dies nicht angefordert haben, ignorieren Sie diese E-Mail. Es passiert nichts und es wird kein Konto für Sie angelegt.',
    privacy: 'So verarbeiten wir Ihre Daten',
  },
  pt: {
    subject: 'O seu link privado para a demo ZANVROX',
    intro: 'Aqui está o seu link privado para experimentar {product}.',
    button: 'Abrir a minha página de demo',
    deadline: 'O link funciona uma única vez e deve ser usado antes das {time} (UTC).',
    clock: 'Os seus 60 minutos só começam quando premir «Começar» na página, não quando este e-mail chega.',
    scope: 'A demo usa dados fictícios. Pagamentos, banca, declarações salariais, integrações e alterações de permissões estão desativados.',
    forward: 'Não reencaminhe este e-mail: qualquer pessoa com o link pode iniciar a sua demo.',
    ignore: 'Se não fez este pedido, ignore este e-mail. Nada acontecerá e não é criada nenhuma conta em seu nome.',
    privacy: 'Como tratamos os seus dados',
  },
  zh: {
    subject: '您的 ZANVROX 私人演示链接',
    intro: '这是您试用 {product} 的私人链接。',
    button: '打开我的演示页面',
    deadline: '该链接仅可使用一次，须在 {time}（UTC）之前使用。',
    clock: '您的 60 分钟仅在您于页面上点击“开始”时计时，而不是收到本邮件时。',
    scope: '演示使用虚构数据。付款、银行、工资申报、集成和权限更改均已禁用。',
    forward: '请勿转发本邮件：任何拥有该链接的人都可以启动您的演示。',
    ignore: '如果您未提出此请求，请忽略本邮件。不会发生任何事情，也不会为您创建账户。',
    privacy: '我们如何处理您的数据',
  },
  ar: {
    subject: 'رابطك الخاص لتجربة ZANVROX',
    intro: 'إليك رابطك الخاص لتجربة {product}.',
    button: 'افتح صفحة التجربة',
    deadline: 'يعمل الرابط مرة واحدة ويجب استخدامه قبل {time} (UTC).',
    clock: 'تبدأ دقائقك الـ 60 فقط عند الضغط على «ابدأ» في الصفحة، وليس عند وصول هذه الرسالة.',
    scope: 'تستخدم التجربة بيانات وهمية. المدفوعات والخدمات المصرفية وإقرارات الرواتب والتكاملات وتغيير الصلاحيات معطّلة.',
    forward: 'لا تعِد توجيه هذه الرسالة: يمكن لأي شخص يملك الرابط بدء تجربتك.',
    ignore: 'إذا لم تطلب ذلك، تجاهل هذه الرسالة. لن يحدث شيء ولن يُنشأ أي حساب باسمك.',
    privacy: 'كيف نتعامل مع بياناتك',
  },
  pa: {
    subject: 'ਤੁਹਾਡਾ ਨਿੱਜੀ ZANVROX ਡੈਮੋ ਲਿੰਕ',
    intro: '{product} ਅਜ਼ਮਾਉਣ ਲਈ ਇਹ ਤੁਹਾਡਾ ਨਿੱਜੀ ਲਿੰਕ ਹੈ।',
    button: 'ਮੇਰਾ ਡੈਮੋ ਪੰਨਾ ਖੋਲ੍ਹੋ',
    deadline: 'ਲਿੰਕ ਸਿਰਫ਼ ਇੱਕ ਵਾਰ ਕੰਮ ਕਰਦਾ ਹੈ ਅਤੇ {time} (UTC) ਤੋਂ ਪਹਿਲਾਂ ਵਰਤਣਾ ਲਾਜ਼ਮੀ ਹੈ।',
    clock: 'ਤੁਹਾਡੇ 60 ਮਿੰਟ ਸਿਰਫ਼ ਉਦੋਂ ਸ਼ੁਰੂ ਹੁੰਦੇ ਹਨ ਜਦੋਂ ਤੁਸੀਂ ਪੰਨੇ ’ਤੇ “ਸ਼ੁਰੂ ਕਰੋ” ਦਬਾਉਂਦੇ ਹੋ, ਇਹ ਈਮੇਲ ਆਉਣ ’ਤੇ ਨਹੀਂ।',
    scope: 'ਡੈਮੋ ਕਾਲਪਨਿਕ ਡਾਟਾ ਵਰਤਦਾ ਹੈ। ਭੁਗਤਾਨ, ਬੈਂਕਿੰਗ, ਤਨਖਾਹ ਫਾਈਲਿੰਗ, ਇੰਟੀਗ੍ਰੇਸ਼ਨ ਅਤੇ ਅਧਿਕਾਰ ਬਦਲਾਅ ਬੰਦ ਹਨ।',
    forward: 'ਇਹ ਈਮੇਲ ਅੱਗੇ ਨਾ ਭੇਜੋ: ਲਿੰਕ ਵਾਲਾ ਕੋਈ ਵੀ ਤੁਹਾਡਾ ਡੈਮੋ ਸ਼ੁਰੂ ਕਰ ਸਕਦਾ ਹੈ।',
    ignore: 'ਜੇ ਤੁਸੀਂ ਇਹ ਬੇਨਤੀ ਨਹੀਂ ਕੀਤੀ, ਤਾਂ ਇਸ ਈਮੇਲ ਨੂੰ ਅਣਡਿੱਠਾ ਕਰੋ। ਕੁਝ ਨਹੀਂ ਹੋਵੇਗਾ ਅਤੇ ਤੁਹਾਡੇ ਲਈ ਕੋਈ ਖਾਤਾ ਨਹੀਂ ਬਣੇਗਾ।',
    privacy: 'ਅਸੀਂ ਤੁਹਾਡੇ ਡਾਟੇ ਨੂੰ ਕਿਵੇਂ ਸੰਭਾਲਦੇ ਹਾਂ',
  },
  tl: {
    subject: 'Ang iyong pribadong link sa ZANVROX demo',
    intro: 'Narito ang iyong pribadong link para subukan ang {product}.',
    button: 'Buksan ang aking demo page',
    deadline: 'Isang beses lang gumagana ang link at dapat gamitin bago ang {time} (UTC).',
    clock: 'Magsisimula lang ang iyong 60 minuto kapag pinindot mo ang “Simulan” sa page, hindi pagdating ng email na ito.',
    scope: 'Gumagamit ang demo ng kathang-isip na data. Naka-disable ang mga bayad, banking, payroll filing, integration at pagbabago ng pahintulot.',
    forward: 'Huwag i-forward ang email na ito: sinumang may link ay maaaring magsimula ng iyong demo.',
    ignore: 'Kung hindi ikaw ang humiling nito, balewalain ang email na ito. Walang mangyayari at walang account na gagawin para sa iyo.',
    privacy: 'Paano namin pinangangasiwaan ang iyong data',
  },
});

export const formatUtc = (iso) => iso.slice(0, 16).replace('T', ' ');

export function buildDemoLinkEmail({ demo, link, privacyUrl }) {
  const language = DEMO_EMAIL_COPY[demo.language] ? demo.language : 'en';
  const c = DEMO_EMAIL_COPY[language];
  const product = PRODUCT_NAMES[demo.product];
  const deadline = c.deadline.replace('{time}', formatUtc(demo.token_expires_at));
  const intro = c.intro.replace('{product}', product);
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const align = dir === 'rtl' ? 'right' : 'left';
  const text = [intro, '', link, '', deadline, c.clock, '', c.scope, '', c.forward, c.ignore, '', `${c.privacy}: ${privacyUrl}`, '', 'ZANVROX Technologies'].join('\n');
  const para = (t, extra = '') => `<p style="line-height:1.6;margin:0 0 14px;${extra}">${escapeHtml(t)}</p>`;
  const html = `<!DOCTYPE html><html lang="${language}" dir="${dir}"><body style="margin:0;background:#f5f9fc;font-family:Arial,Helvetica,sans-serif;color:#0b1220"><div style="max-width:600px;margin:0 auto;padding:32px 24px;text-align:${align}"><div style="font-weight:700;letter-spacing:.18em">ZANVROX</div><div style="font-size:11px;letter-spacing:.24em;color:#526b7a;margin-bottom:24px">TECHNOLOGIES</div><div style="background:#fff;border-top:2px solid #0b1220;padding:28px">${para(intro, 'font-size:17px;font-weight:600')}<p style="margin:22px 0"><a href="${escapeHtml(link)}" style="background:#1683c6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:700;display:inline-block">${escapeHtml(c.button)}</a></p>${para(deadline)}${para(c.clock)}${para(c.scope, 'color:#526b7a;font-size:13px')}${para(c.forward, 'color:#526b7a;font-size:13px')}${para(c.ignore, 'color:#526b7a;font-size:13px')}<p style="font-size:13px;margin:0"><a href="${escapeHtml(privacyUrl)}" style="color:#126fa6">${escapeHtml(c.privacy)}</a></p></div></div></body></html>`;
  return { subject: c.subject, text, html };
}
