import './socialLinks.css';

// Public profiles from the Vyralzo account inventory. Facebook Page IDs
// continue to identify the page if its public username changes.
const accounts = {
  corporate: ['ZANVROX Technologies', 'zanvrox', '1459584787243146'],
  erp: ['ZANVROX ERP', 'zanvroxerp', '1454961124372435'],
  workforce: ['ZANVROX Workforce', 'zanvroxworkforce', '1637512099438081'],
  gloryleap: ['GloryLeap', 'gloryleap', '1508702612326722'],
  vyralzo: ['Vyralzo', 'vyralzo', '1563134383541185'],
};

export default function SocialLinks({ product = 'corporate' }) {
  const [brand, instagram, facebook] = accounts[product];
  return (
    <div className="zx-social-links">
      <a href={`https://www.instagram.com/${instagram}/`} aria-label={`Instagram · ${brand}`}
        title={`Instagram · @${instagram}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="2" width="20" height="20" rx="6" />
          <circle cx="12" cy="12" r="4.6" />
          <circle cx="18" cy="6" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <a href={`https://www.facebook.com/profile.php?id=${facebook}`} aria-label={`Facebook · ${brand}`}
        title={`Facebook · ${brand}`} target="_blank" rel="noopener noreferrer">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
          <path d="M23 12a11 11 0 1 0-12.72 10.87v-7.69H7.5V12h2.78V9.58c0-2.75 1.64-4.28 4.15-4.28 1.2 0 2.46.22 2.46.22v2.7H15.5c-1.36 0-1.78.84-1.78 1.71V12h3.05l-.49 3.18h-2.56v7.69A11 11 0 0 0 23 12Z" />
        </svg>
      </a>
    </div>
  );
}
