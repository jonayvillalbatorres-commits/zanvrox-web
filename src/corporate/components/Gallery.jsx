import { useCallback, useEffect, useRef, useState } from 'react';

function Shot({ shot, label, brand, className = 'wf-shot', sizes, onOpen }) {
  return (
    <button type="button" className={className} aria-label={label} onClick={onOpen}>
      <img
        loading="lazy"
        decoding="async"
        width={shot.width}
        height={shot.height}
        src={shot.thumb}
        srcSet={shot.srcSet}
        sizes={sizes}
        alt={`${brand} — ${label}`}
      />
      <span>{label}</span>
    </button>
  );
}

// One gallery = one independent lightbox; prev/next stay inside the gallery.
function Lightbox({ shots, labels, brand, index, dialogCopy, onChange, onClose }) {
  const ref = useRef(null);
  const open = index !== null;
  const shot = open ? shots[index] : null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector('.wf-close')?.focus();
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  const step = (delta) => onChange((index + delta + shots.length) % shots.length);

  return (
    <dialog
      ref={ref}
      className="wf-dialog"
      aria-label={dialogCopy.label}
      onClose={onClose}
      onCancel={onClose}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {shot ? (
        <>
          <button type="button" className="wf-close" aria-label={dialogCopy.close} onClick={onClose}>
            ×
          </button>
          <button type="button" className="wf-prev" aria-label={dialogCopy.prev} onClick={() => step(-1)}>
            ‹
          </button>
          <img src={shot.original} alt={`${brand} — ${labels[shot.labelKey]}`} width={shot.width} height={shot.height} />
          <button type="button" className="wf-next" aria-label={dialogCopy.next} onClick={() => step(1)}>
            ›
          </button>
          <p className="wf-caption" aria-live="polite">
            {index + 1} / {shots.length} · {labels[shot.labelKey]}
          </p>
        </>
      ) : null}
    </dialog>
  );
}

function useGallery() {
  const [index, setIndex] = useState(null);
  const opener = useRef(null);
  const open = useCallback((i, event) => {
    opener.current = event?.currentTarget || null;
    setIndex(i);
  }, []);
  const close = useCallback(() => {
    setIndex(null);
    opener.current?.focus?.();
  }, []);
  return { index, setIndex, open, close };
}

export function WorkforceGallery({ shots, labels, brand, dialogCopy, railLabel }) {
  const g = useGallery();
  const featured = shots.slice(0, 3);
  const rail = shots.slice(3);
  return (
    <>
      <div className="wf-feature">
        {featured.map((shot, i) => (
          <Shot
            key={shot.original}
            shot={shot}
            brand={brand}
            label={labels[shot.labelKey]}
            sizes="(max-width: 680px) 72vw, 260px"
            onOpen={(e) => g.open(i, e)}
          />
        ))}
      </div>
      <div className="wf-rail" role="group" aria-label={railLabel}>
        {rail.map((shot, i) => (
          <Shot
            key={shot.original}
            shot={shot}
            brand={brand}
            label={labels[shot.labelKey]}
            sizes="185px"
            onOpen={(e) => g.open(i + featured.length, e)}
          />
        ))}
      </div>
      <Lightbox shots={shots} labels={labels} brand={brand} index={g.index} dialogCopy={dialogCopy} onChange={g.setIndex} onClose={g.close} />
    </>
  );
}

export function ErpGallery({ shots, labels, brand, dialogCopy }) {
  const g = useGallery();
  return (
    <>
      <div className="erp-gallery">
        {shots.map((shot, i) => (
          <Shot
            key={shot.original}
            shot={shot}
            brand={brand}
            label={labels[shot.labelKey]}
            className={`erp-shot wf-shot${shot.lead ? ' lead' : ''}`}
            sizes={shot.lead ? '(max-width: 650px) 100vw, 1100px' : '(max-width: 650px) 100vw, 540px'}
            onOpen={(e) => g.open(i, e)}
          />
        ))}
      </div>
      <Lightbox shots={shots} labels={labels} brand={brand} index={g.index} dialogCopy={dialogCopy} onChange={g.setIndex} onClose={g.close} />
    </>
  );
}
