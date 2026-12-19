// Email templates for quote requests. The customer acknowledgement never
// echoes free text the visitor typed (name, description, file names): that
// would let anyone use the form to send arbitrary content to any address.
// EN/ES reviewed; the other languages are machine-prepared (native review pending).
import en from '../../corporate/i18n/en.js';
import es from '../../corporate/i18n/es.js';
import fr from '../../corporate/i18n/fr.js';
import de from '../../corporate/i18n/de.js';
import pt from '../../corporate/i18n/pt.js';
import zh from '../../corporate/i18n/zh.js';
import ar from '../../corporate/i18n/ar.js';
import pa from '../../corporate/i18n/pa.js';
import tl from '../../corporate/i18n/tl.js';
import { QUOTE_PROJECT_TYPES } from '../../corporate/data/studioPricing.js';

const SITE_COPY = { en, es, fr, de, pt, zh, ar, pa, tl };
const RTL = new Set(['ar']);

export const CUSTOMER_EMAIL_COPY = Object.freeze({
  en: {
    subject: 'We received your project request · {ref}',
    hello: 'Hello,',
    received: 'Thank you for contacting ZANVROX Technologies. We have received your project request.',
    timing: 'You will normally receive a response within 24 hours. If your project needs a more detailed analysis, we will send you an initial assessment within that time and clarify any open points by email.',
    notQuote: 'This is an automatic acknowledgement, not a quote. Every request is reviewed by our team; no price is final until it is agreed with you in writing.',
    reference: 'Reference',
    project: 'Project type',
    files: 'Attachments received',
    noMarketing: 'You have not been subscribed to any mailing list. If you did not send this request, you can ignore this email.',
    privacy: 'How we handle your data',
    signature: 'ZANVROX Technologies',
  },
  es: {
    subject: 'Hemos recibido tu solicitud de proyecto · {ref}',
    hello: 'Hola:',
    received: 'Gracias por contactar con ZANVROX Technologies. Hemos recibido tu solicitud de proyecto.',
    timing: 'Normalmente recibirás una respuesta en 24 horas. Si tu proyecto requiere un análisis más detallado, en ese plazo te enviaremos una primera valoración y aclararemos por correo los puntos pendientes.',
    notQuote: 'Este es un acuse de recibo automático, no un presupuesto. Nuestro equipo revisa cada solicitud; ningún precio es definitivo hasta acordarlo contigo por escrito.',
    reference: 'Referencia',
    project: 'Tipo de proyecto',
    files: 'Archivos recibidos',
    noMarketing: 'No te hemos suscrito a ninguna lista de correo. Si no enviaste esta solicitud, puedes ignorar este mensaje.',
    privacy: 'Cómo tratamos tus datos',
    signature: 'ZANVROX Technologies',
  },
  fr: {
    subject: 'Nous avons reçu votre demande de projet · {ref}',
    hello: 'Bonjour,',
    received: 'Merci d’avoir contacté ZANVROX Technologies. Nous avons bien reçu votre demande de projet.',
    timing: 'Vous recevrez normalement une réponse sous 24 heures. Si votre projet nécessite une analyse plus approfondie, nous vous enverrons dans ce délai une première évaluation et clarifierons les points en suspens par e-mail.',
    notQuote: 'Ceci est un accusé de réception automatique, et non un devis. Chaque demande est examinée par notre équipe ; aucun prix n’est définitif avant d’avoir été convenu avec vous par écrit.',
    reference: 'Référence',
    project: 'Type de projet',
    files: 'Pièces jointes reçues',
    noMarketing: 'Vous n’avez été inscrit à aucune liste de diffusion. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.',
    privacy: 'Comment nous traitons vos données',
    signature: 'ZANVROX Technologies',
  },
  de: {
    subject: 'Wir haben Ihre Projektanfrage erhalten · {ref}',
    hello: 'Guten Tag,',
    received: 'Vielen Dank für Ihre Anfrage an ZANVROX Technologies. Wir haben Ihre Projektanfrage erhalten.',
    timing: 'In der Regel erhalten Sie innerhalb von 24 Stunden eine Antwort. Erfordert Ihr Projekt eine genauere Analyse, senden wir Ihnen in dieser Zeit eine erste Einschätzung und klären offene Punkte per E-Mail.',
    notQuote: 'Dies ist eine automatische Eingangsbestätigung, kein Angebot. Jede Anfrage wird von unserem Team geprüft; ein Preis ist erst verbindlich, wenn er schriftlich mit Ihnen vereinbart wurde.',
    reference: 'Referenz',
    project: 'Projektart',
    files: 'Erhaltene Anhänge',
    noMarketing: 'Sie wurden in keinen Newsletter eingetragen. Wenn Sie diese Anfrage nicht gesendet haben, können Sie diese E-Mail ignorieren.',
    privacy: 'So verarbeiten wir Ihre Daten',
    signature: 'ZANVROX Technologies',
  },
  pt: {
    subject: 'Recebemos o seu pedido de projeto · {ref}',
    hello: 'Olá,',
    received: 'Obrigado por contactar a ZANVROX Technologies. Recebemos o seu pedido de projeto.',
    timing: 'Normalmente receberá uma resposta em 24 horas. Se o seu projeto exigir uma análise mais detalhada, enviaremos nesse prazo uma primeira avaliação e esclareceremos por e-mail os pontos pendentes.',
    notQuote: 'Esta é uma confirmação automática, não um orçamento. Cada pedido é analisado pela nossa equipa; nenhum preço é definitivo até ser acordado consigo por escrito.',
    reference: 'Referência',
    project: 'Tipo de projeto',
    files: 'Anexos recebidos',
    noMarketing: 'Não foi inscrito em nenhuma lista de correio. Se não enviou este pedido, pode ignorar esta mensagem.',
    privacy: 'Como tratamos os seus dados',
    signature: 'ZANVROX Technologies',
  },
  zh: {
    subject: '我们已收到您的项目请求 · {ref}',
    hello: '您好：',
    received: '感谢您联系 ZANVROX Technologies。我们已收到您的项目请求。',
    timing: '您通常会在 24 小时内收到回复。如果您的项目需要更详细的分析，我们会在此期间向您发送初步评估，并通过电子邮件澄清待定事项。',
    notQuote: '这是一封自动确认邮件，并非报价。每个请求都由我们的团队审核；任何价格在与您书面确认之前均非最终价格。',
    reference: '参考编号',
    project: '项目类型',
    files: '已收到的附件',
    noMarketing: '我们没有为您订阅任何邮件列表。如果您没有发送此请求，可以忽略本邮件。',
    privacy: '我们如何处理您的数据',
    signature: 'ZANVROX Technologies',
  },
  ar: {
    subject: 'استلمنا طلب مشروعك · {ref}',
    hello: 'مرحبًا،',
    received: 'شكرًا لتواصلك مع ZANVROX Technologies. لقد استلمنا طلب مشروعك.',
    timing: 'ستتلقى عادةً ردًا خلال 24 ساعة. إذا كان مشروعك يحتاج إلى تحليل أكثر تفصيلًا، فسنرسل إليك خلال هذه المدة تقييمًا أوليًا ونوضح النقاط المعلقة عبر البريد الإلكتروني.',
    notQuote: 'هذه رسالة تأكيد تلقائية وليست عرض سعر. يراجع فريقنا كل طلب، ولا يكون أي سعر نهائيًا إلا بعد الاتفاق عليه معك كتابيًا.',
    reference: 'المرجع',
    project: 'نوع المشروع',
    files: 'المرفقات المستلمة',
    noMarketing: 'لم نقم باشتراكك في أي قائمة بريدية. إذا لم ترسل هذا الطلب، يمكنك تجاهل هذه الرسالة.',
    privacy: 'كيف نتعامل مع بياناتك',
    signature: 'ZANVROX Technologies',
  },
  pa: {
    subject: 'ਸਾਨੂੰ ਤੁਹਾਡੀ ਪ੍ਰੋਜੈਕਟ ਬੇਨਤੀ ਮਿਲ ਗਈ ਹੈ · {ref}',
    hello: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ,',
    received: 'ZANVROX Technologies ਨਾਲ ਸੰਪਰਕ ਕਰਨ ਲਈ ਧੰਨਵਾਦ। ਸਾਨੂੰ ਤੁਹਾਡੀ ਪ੍ਰੋਜੈਕਟ ਬੇਨਤੀ ਮਿਲ ਗਈ ਹੈ।',
    timing: 'ਆਮ ਤੌਰ ’ਤੇ ਤੁਹਾਨੂੰ 24 ਘੰਟਿਆਂ ਵਿੱਚ ਜਵਾਬ ਮਿਲੇਗਾ। ਜੇ ਤੁਹਾਡੇ ਪ੍ਰੋਜੈਕਟ ਨੂੰ ਵਧੇਰੇ ਵਿਸਥਾਰ ਨਾਲ ਵਿਸ਼ਲੇਸ਼ਣ ਦੀ ਲੋੜ ਹੈ, ਤਾਂ ਅਸੀਂ ਇਸ ਸਮੇਂ ਵਿੱਚ ਇੱਕ ਸ਼ੁਰੂਆਤੀ ਮੁਲਾਂਕਣ ਭੇਜਾਂਗੇ ਅਤੇ ਬਾਕੀ ਗੱਲਾਂ ਈਮੇਲ ਰਾਹੀਂ ਸਪਸ਼ਟ ਕਰਾਂਗੇ।',
    notQuote: 'ਇਹ ਇੱਕ ਸਵੈਚਲਿਤ ਪੁਸ਼ਟੀ ਹੈ, ਕੋਟ ਨਹੀਂ। ਸਾਡੀ ਟੀਮ ਹਰ ਬੇਨਤੀ ਦੀ ਸਮੀਖਿਆ ਕਰਦੀ ਹੈ; ਕੋਈ ਵੀ ਕੀਮਤ ਤੁਹਾਡੇ ਨਾਲ ਲਿਖਤੀ ਸਹਿਮਤੀ ਤੋਂ ਪਹਿਲਾਂ ਅੰਤਿਮ ਨਹੀਂ ਹੈ।',
    reference: 'ਹਵਾਲਾ',
    project: 'ਪ੍ਰੋਜੈਕਟ ਦੀ ਕਿਸਮ',
    files: 'ਪ੍ਰਾਪਤ ਹੋਈਆਂ ਫ਼ਾਈਲਾਂ',
    noMarketing: 'ਤੁਹਾਨੂੰ ਕਿਸੇ ਵੀ ਮੇਲਿੰਗ ਲਿਸਟ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਕੀਤਾ ਗਿਆ। ਜੇ ਤੁਸੀਂ ਇਹ ਬੇਨਤੀ ਨਹੀਂ ਭੇਜੀ, ਤਾਂ ਇਸ ਈਮੇਲ ਨੂੰ ਅਣਡਿੱਠਾ ਕਰ ਸਕਦੇ ਹੋ।',
    privacy: 'ਅਸੀਂ ਤੁਹਾਡੇ ਡਾਟੇ ਨੂੰ ਕਿਵੇਂ ਸੰਭਾਲਦੇ ਹਾਂ',
    signature: 'ZANVROX Technologies',
  },
  tl: {
    subject: 'Natanggap namin ang iyong project request · {ref}',
    hello: 'Kumusta,',
    received: 'Salamat sa pakikipag-ugnayan sa ZANVROX Technologies. Natanggap namin ang iyong project request.',
    timing: 'Karaniwan kang makakatanggap ng sagot sa loob ng 24 na oras. Kung kailangan ng mas detalyadong pagsusuri ang iyong proyekto, magpapadala kami ng paunang pagtatasa sa loob ng panahong iyon at lilinawin namin sa email ang mga natitirang punto.',
    notQuote: 'Ito ay awtomatikong pagkilala, hindi quote. Sinusuri ng aming team ang bawat request; walang presyong pinal hangga’t hindi napagkakasunduan nang nakasulat.',
    reference: 'Reference',
    project: 'Uri ng proyekto',
    files: 'Mga natanggap na attachment',
    noMarketing: 'Hindi ka namin isinama sa anumang mailing list. Kung hindi ikaw ang nagpadala ng request na ito, maaari mong balewalain ang email na ito.',
    privacy: 'Paano namin pinangangasiwaan ang iyong data',
    signature: 'ZANVROX Technologies',
  },
});

export const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const PROJECT_KEYS = new Map(QUOTE_PROJECT_TYPES.map((t) => [t.value, t.key]));

export const localizedProjectType = (language, value) => {
  const site = SITE_COPY[language] || en;
  const key = PROJECT_KEYS.get(value);
  return site.pricing.items[key]?.name || site.quote.options[key] || value;
};

const layout = ({ language, title, rows, paragraphs }) => {
  const dir = RTL.has(language) ? 'rtl' : 'ltr';
  const align = dir === 'rtl' ? 'right' : 'left';
  const table = rows.length
    ? `<table role="presentation" style="border-collapse:collapse;margin:20px 0;width:100%">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#526b7a;width:40%;text-align:${align}">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:${align}">${escapeHtml(v)}</td></tr>`
        )
        .join('')}</table>`
    : '';
  return `<!DOCTYPE html><html lang="${language}" dir="${dir}"><body style="margin:0;background:#f5f9fc;font-family:Arial,Helvetica,sans-serif;color:#0b1220"><div style="max-width:600px;margin:0 auto;padding:32px 24px;text-align:${align}"><div style="font-weight:700;letter-spacing:.18em">ZANVROX</div><div style="font-size:11px;letter-spacing:.24em;color:#526b7a;margin-bottom:24px">TECHNOLOGIES</div><div style="background:#ffffff;border-top:2px solid #0b1220;padding:28px"><h1 style="font-size:20px;margin:0 0 16px">${escapeHtml(title)}</h1>${paragraphs[0]}${table}${paragraphs.slice(1).join('')}</div></div></body></html>`;
};

const p = (html) => `<p style="line-height:1.6;margin:0 0 14px">${html}</p>`;

export function buildCustomerEmail({ request, attachmentCount, privacyUrl }) {
  const language = CUSTOMER_EMAIL_COPY[request.language] ? request.language : 'en';
  const c = CUSTOMER_EMAIL_COPY[language];
  const project = localizedProjectType(language, request.project_type);
  const rows = [
    [c.reference, request.reference],
    [c.project, project],
  ];
  if (attachmentCount > 0) rows.push([c.files, String(attachmentCount)]);
  const subject = c.subject.replace('{ref}', request.reference);
  const text = [
    c.hello,
    '',
    c.received,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    c.timing,
    '',
    c.notQuote,
    '',
    c.noMarketing,
    `${c.privacy}: ${privacyUrl}`,
    '',
    c.signature,
  ].join('\n');
  const html = layout({
    language,
    title: c.received,
    rows,
    paragraphs: [
      p(escapeHtml(c.hello)),
      p(escapeHtml(c.timing)),
      p(escapeHtml(c.notQuote)),
      p(`<span style="color:#526b7a;font-size:13px">${escapeHtml(c.noMarketing)} <a href="${escapeHtml(privacyUrl)}" style="color:#126fa6">${escapeHtml(c.privacy)}</a></span>`),
      p(`<strong>${escapeHtml(c.signature)}</strong>`),
    ],
  });
  return { subject, text, html };
}

const ATTACHMENT_STATUS_TEXT = {
  quarantined: 'QUARANTINED — not openable until malware scanning is active',
  rejected: 'REJECTED — failed file checks, deleted',
  missing: 'NOT RECEIVED — upload did not complete',
  pending_upload: 'NOT RECEIVED — upload did not complete',
  clean: 'Scanned clean — request a temporary link',
};

// Internal notification for the sales team (English). Contains the request
// in full, escaped. No links to files: they are private and quarantined.
export function buildTeamEmail({ request, attachments }) {
  const rows = [
    ['Reference', request.reference],
    ['Received', request.received_at],
    ['Email', request.email],
    ['Name', request.name || '—'],
    ['Company', request.company || '—'],
    ['Project type', request.project_type],
    ['Budget (CAD bracket)', request.budget || '—'],
    ['Handover', request.handover || '—'],
    ['Language', request.language],
    ['Display currency', `${request.currency}${request.country ? ` (${request.country})` : ''}`],
    ['Status', request.status],
  ];
  const fileLines = attachments.map(
    (a) =>
      `${a.original_name} · ${(Number(a.size_bytes || a.declared_size) / 1048576).toFixed(2)} MB · ${ATTACHMENT_STATUS_TEXT[a.status] || a.status}${a.sha256 ? ` · sha256 ${a.sha256.slice(0, 16)}…` : ''}`
  );
  const subject = `[Quote ${request.reference}] ${request.project_type}${request.company ? ` · ${request.company}` : ''}`;
  const text = [
    'New ZANVROX Studio quote request',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'Project description:',
    request.description,
    '',
    `Attachments (${attachments.length}):`,
    ...(fileLines.length ? fileLines : ['None']),
    '',
    'Reply directly to this email to answer the customer. Do not promise a final price without a reviewed estimate.',
  ].join('\n');
  const html = layout({
    language: 'en',
    title: 'New ZANVROX Studio quote request',
    rows,
    paragraphs: [
      '',
      p(`<strong>Project description</strong><br>${escapeHtml(request.description).replace(/\n/g, '<br>')}`),
      p(
        `<strong>Attachments (${attachments.length})</strong><br>${fileLines.length ? fileLines.map(escapeHtml).join('<br>') : 'None'}`
      ),
      p('<span style="color:#526b7a;font-size:13px">Reply directly to this email to answer the customer. Files are private and stay in quarantine; no download links are included.</span>'),
    ],
  });
  return { subject, text, html };
}
