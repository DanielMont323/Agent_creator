'use client';

import { useEffect, useState } from 'react';
import Chat, { askChat } from '@/components/Chat';
import { initials, type Giro, type PublicBusiness } from '@/lib/business';

/* ---------- Íconos (trazos simples, heredan el color del texto) ---------- */
const I = {
  chat: <path d="M4 5h16v11H9l-5 4V5z" />,
  whatsapp: (
    <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm4.7 12.6c-.2.6-1.2 1.1-1.7 1.2-.4 0-1 .1-3.1-.8-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1-1.4-1-2.7s.7-1.9.9-2.2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.7-.1 1.3z" />
  ),
  pin: <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zm0-8.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />,
  clock: (
    <path
      fillRule="evenodd"
      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm1 3h-2v6.2l4.8 2.9 1-1.7-3.8-2.3V7z"
    />
  ),
  phone: <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" />,
  instagram: (
    <path d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zm4.5 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM17.2 5.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" />
  ),
  facebook: <path d="M14 8V6.5c0-.7.5-1 1.1-1H17V2.2L14.4 2C11.6 2 11 4.1 11 5.5V8H8.5v3.5H11V22h3V11.5h2.7L17 8h-3z" />,
};
function Icon({ d, size = 20 }: { d: React.ReactNode; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      {d}
    </svg>
  );
}

/* Símbolo del giro para la portada cuando no hay foto */
function GiroMark({ giro }: { giro: Giro }) {
  const paths: Record<Giro, React.ReactNode> = {
    dental: (
      <path d="M32 6c-6 0-9 3-14 3S8 6 6 12c-3 9 2 19 4 28 2 9 3 18 8 18 6 0 5-16 14-16s8 16 14 16c5 0 6-9 8-18 2-9 7-19 4-28-2-6-7-3-12-3S38 6 32 6z" />
    ),
    nails: (
      <path d="M22 60V30c0-10 4-24 10-24s10 14 10 24v30H22zm4-30h12c0-8-3-18-6-18s-6 10-6 18z" />
    ),
    spa: (
      <path d="M32 58C18 58 8 48 8 34c8 0 16 4 20 10-2-14 0-26 4-36 4 10 6 22 4 36 4-6 12-10 20-10 0 14-10 24-24 24z" />
    ),
    derma: <path d="M32 4C22 18 12 30 12 42a20 20 0 0 0 40 0C52 30 42 18 32 4zm-8 38a8 8 0 0 0 8 8v4a12 12 0 0 1-12-12h4z" />,
    beauty: (
      <path d="M32 4l6 18h18l-14 11 5 19-15-11-15 11 5-19L8 22h18z" />
    ),
  };
  return (
    <svg className="biz-giro" viewBox="0 0 64 64" aria-hidden="true">
      {paths[giro]}
    </svg>
  );
}

function Logo({ b, size }: { b: PublicBusiness; size: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="biz-logo" style={{ width: size, height: size }}>
      {b.logoUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.logoUrl} alt={`Logo de ${b.businessName}`} referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        <span>{initials(b.businessName)}</span>
      )}
    </div>
  );
}

export default function BusinessPage({ b }: { b: PublicBusiness }) {
  const [chatOpen, setChatOpen] = useState(false);
  const [coverOk, setCoverOk] = useState(Boolean(b.coverUrl));

  // Con el panel abierto en el celular, evitamos que la página de fondo se desplace
  useEffect(() => {
    document.body.classList.toggle('biz-locked', chatOpen);
  }, [chatOpen]);

  function ask(text: string) {
    setChatOpen(true);
    askChat(text);
  }

  const vars = { '--brand': b.color } as React.CSSProperties;
  const hasPrices = b.services.some((s) => s.price);
  const hasContact = b.whatsappUrl || b.instagramUrl || b.facebookUrl || b.phoneUrl;

  return (
    <div className="biz" style={vars}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {b.isDemo && (
        <div className="biz-demo-bar">
          Demo del asistente virtual preparada para {b.businessName}. Prueba el chat como si fueras cliente.
        </div>
      )}

      <div className="biz-layout">
        <main className="biz-main">
          {/* Portada */}
          <header className="biz-hero">
            <div className="biz-cover">
              {b.coverUrl && coverOk ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.coverUrl} alt="" referrerPolicy="no-referrer" onError={() => setCoverOk(false)} />
              ) : (
                <GiroMark giro={b.giro} />
              )}
            </div>
            <div className="biz-id">
              <Logo b={b} size={104} />
              <div>
                <h1>{b.businessName}</h1>
                {b.tagline && <p className="biz-tagline">{b.tagline}</p>}
                <p className="biz-meta">
                  {[b.businessType, b.city].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
            <div className="biz-actions">
              <button className="biz-btn primary" onClick={() => setChatOpen(true)}>
                <Icon d={I.chat} /> Escribir ahora
              </button>
              {b.whatsappUrl && (
                <a className="biz-btn" href={b.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <Icon d={I.whatsapp} /> WhatsApp
                </a>
              )}
              <a className="biz-btn" href={b.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon d={I.pin} /> Cómo llegar
              </a>
            </div>
            <p className="biz-reply-note">Te contestamos al instante, de día y de noche.</p>
          </header>

          {/* Servicios */}
          <section className="biz-section" aria-labelledby="servicios">
            <h2 id="servicios">Servicios</h2>
            {b.services.length > 0 && !hasPrices ? (
              <>
                <ul className="biz-tags">
                  {b.services.map((s) => (
                    <li key={s.name}>
                      <button onClick={() => ask(`Quiero información de: ${s.name}`)}>{s.name}</button>
                    </li>
                  ))}
                </ul>
                <p className="biz-hint">Toca uno para preguntar o agendar una valoración.</p>
              </>
            ) : b.services.length > 0 ? (
              <>
                <ul className="biz-menu">
                  {b.services.map((s) => (
                    <li key={s.name}>
                      <button onClick={() => ask(`Quiero información de: ${s.name}`)}>
                        <span className="biz-menu-line">
                          <span className="biz-menu-name">{s.name}</span>
                          <span className="biz-menu-dots" aria-hidden="true" />
                          <span className="biz-menu-price">{s.price || 'Preguntar'}</span>
                        </span>
                        {(s.duration || s.description) && (
                          <span className="biz-menu-detail">
                            {[s.duration, s.description].filter(Boolean).join('. ')}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="biz-hint">Toca un servicio para preguntar o agendar.</p>
              </>
            ) : (
              <div className="biz-ask">
                <p>Pregúntanos por servicios, precios y disponibilidad. Te respondemos en segundos.</p>
                <div className="biz-chips">
                  {(b.suggestedQuestions.length ? b.suggestedQuestions : ['¿Qué servicios tienen?', '¿Cuál es su horario?']).map(
                    (q) => (
                      <button key={q} onClick={() => ask(q)}>
                        {q}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Horario y ubicación */}
          {(b.hours.length > 0 || b.address) && (
            <section className="biz-section biz-visit" aria-labelledby="visitanos">
              <h2 id="visitanos">Visítanos</h2>
              <div className="biz-visit-grid">
                <div>
                  {b.hours.length > 0 && (
                    <div className="biz-info">
                      <Icon d={I.clock} />
                      <dl>
                        {b.hours.map((h) => (
                          <div key={h.days}>
                            <dt>{h.days}</dt>
                            <dd>{h.hours}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {b.address && (
                    <div className="biz-info">
                      <Icon d={I.pin} />
                      <p>
                        {b.address}
                        <br />
                        <a href={b.mapsUrl} target="_blank" rel="noopener noreferrer">
                          Abrir en Google Maps
                        </a>
                      </p>
                    </div>
                  )}
                </div>
                {b.mapsEmbedUrl && (
                  <iframe
                    className="biz-map"
                    title={`Mapa de ${b.businessName}`}
                    src={b.mapsEmbedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                )}
              </div>
            </section>
          )}

          {/* Sobre el negocio y galería */}
          {(b.about || b.gallery.length > 0) && (
            <section className="biz-section" aria-labelledby="nosotros">
              <h2 id="nosotros">Sobre {b.businessName}</h2>
              {b.about && <p className="biz-about">{b.about}</p>}
              {b.gallery.length > 0 && (
                <div className="biz-gallery">
                  {b.gallery.map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={src}
                      src={src}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                      onLoad={(e) => {
                        // Íconos y gráficos pequeños de la web no sirven como foto
                        const img = e.currentTarget as HTMLImageElement;
                        if (img.naturalWidth < 320 || img.naturalHeight < 240) img.style.display = 'none';
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Contacto */}
          {hasContact && (
            <section className="biz-section" aria-labelledby="contacto">
              <h2 id="contacto">Contacto</h2>
              <ul className="biz-contact">
                {b.whatsappUrl && (
                  <li>
                    <a href={b.whatsappUrl} target="_blank" rel="noopener noreferrer">
                      <Icon d={I.whatsapp} /> WhatsApp {b.phoneLabel}
                    </a>
                  </li>
                )}
                {b.phoneUrl && (
                  <li>
                    <a href={b.phoneUrl}>
                      <Icon d={I.phone} /> Llamar
                    </a>
                  </li>
                )}
                {b.instagramUrl && (
                  <li>
                    <a href={b.instagramUrl} target="_blank" rel="noopener noreferrer">
                      <Icon d={I.instagram} /> {b.instagramLabel}
                    </a>
                  </li>
                )}
                {b.facebookUrl && (
                  <li>
                    <a href={b.facebookUrl} target="_blank" rel="noopener noreferrer">
                      <Icon d={I.facebook} /> Facebook
                    </a>
                  </li>
                )}
              </ul>
            </section>
          )}

          <footer className="biz-footer">
            {b.businessName}
            {b.city ? `, ${b.city}` : ''}. Atención con asistente virtual.
          </footer>
        </main>

        {/* Chat: panel fijo en escritorio, hoja deslizable en celular */}
        <aside className={`biz-chat ${chatOpen ? 'open' : ''}`} aria-label="Chat con el negocio">
          <Chat
            slug={b.slug}
            agentName={b.agentName}
            businessName={b.businessName}
            welcomeMessage={b.welcomeMessage}
            suggestedQuestions={b.suggestedQuestions}
            color={b.color}
            logoUrl={b.logoUrl}
            onClose={() => setChatOpen(false)}
          />
        </aside>
        {chatOpen && <div className="biz-scrim" onClick={() => setChatOpen(false)} />}
      </div>

      {!chatOpen && (
        <button className="biz-fab" onClick={() => setChatOpen(true)} aria-label="Abrir chat">
          <Icon d={I.chat} size={26} />
          <span>Pregúntanos</span>
        </button>
      )}
    </div>
  );
}
