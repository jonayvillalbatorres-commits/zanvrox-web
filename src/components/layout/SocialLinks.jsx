import './socialLinks.css';

// Use the public URLs Facebook publishes for each page, not the integration IDs.
const accounts = {
  corporate: ['ZANVROX Technologies', 'zanvrox', 'Zanvrox-technologies/61597395807000'],
  erp: ['ZANVROX ERP', 'zanvroxerp', 'Zanvrox-erp/61597293331408'],
  workforce: ['ZANVROX Workforce', 'zanvroxworkforce', 'Zanvrox-workforce/61597248153533'],
  gloryleap: ['GloryLeap', 'gloryleap', 'Gloryleap-by-zanvrox/61597129418327'],
  vyralzo: ['Vyralzo', 'vyralzo', 'Vyralzo-by-zanvrox/61597239483620'],
};

export default function SocialLinks({ product = 'corporate' }) {
  const [brand, instagram, facebook] = accounts[product];
  return (
    <div className="zx-social-links">
      <a href={`https://www.instagram.com/${instagram}/`} aria-label={`Instagram · ${brand}`}
        title={`Instagram · @${instagram}`} target="_blank" rel="noopener noreferrer">
        <svg className="zx-instagram" aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="white" strokeWidth="2">
          <rect x="2" y="2" width="20" height="20" rx="6" />
          <circle cx="12" cy="12" r="4.6" />
          <circle cx="18" cy="6" r="1.25" fill="white" stroke="none" />
        </svg>
      </a>
      <a href={`https://www.facebook.com/people/${facebook}/`} aria-label={`Facebook · ${brand}`}
        title={`Facebook · ${brand}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden="true" viewBox="1 1 22 22" width="28" height="28" fill="#0866ff">
          <circle cx="12" cy="12" r="11" fill="white" />
          <path d="M23 12a11 11 0 1 0-12.72 10.87v-7.69H7.5V12h2.78V9.58c0-2.75 1.64-4.28 4.15-4.28 1.2 0 2.46.22 2.46.22v2.7H15.5c-1.36 0-1.78.84-1.78 1.71V12h3.05l-.49 3.18h-2.56v7.69A11 11 0 0 0 23 12Z" />
        </svg>
      </a>
    </div>
  );
}
