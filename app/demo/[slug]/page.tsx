import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAgentBySlug, type Agent } from '@/lib/db';
import { detectGiro, instagramHandle, prettyPhone, waNumber, type PublicBusiness } from '@/lib/business';
import BusinessPage from './BusinessPage';
import './demo.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent) return { title: 'Asistente virtual' };
  return {
    title: agent.business_name,
    description: agent.tagline || `Pregunta y agenda con ${agent.business_name}`,
    robots: { index: false },
    openGraph: {
      title: agent.business_name,
      description: agent.tagline || 'Pregunta y agenda al instante',
      images: agent.cover_url || agent.logo_url ? [agent.cover_url || agent.logo_url] : undefined,
    },
  };
}

/** Solo lo que necesita la página pública: nunca mandamos el prompt ni la base de conocimiento al navegador. */
function toPublic(a: Agent): PublicBusiness {
  const phone = a.whatsapp || a.phone || '';
  const ig = instagramHandle(a.instagram);
  const place = [a.business_name, a.address || a.city].filter(Boolean).join(', ');
  const fb = a.facebook?.startsWith('http') ? a.facebook : '';
  return {
    slug: a.slug,
    businessName: a.business_name,
    agentName: a.agent_name,
    businessType: a.business_type ?? '',
    city: a.city ?? '',
    color: /^#[0-9a-f]{6}$/i.test(a.primary_color) ? a.primary_color : '#0f766e',
    isDemo: a.is_demo,
    tagline: a.tagline ?? '',
    about: a.about ?? '',
    address: a.address ?? '',
    mapsUrl: a.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`,
    mapsEmbedUrl: a.address ? `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=16&output=embed` : '',
    whatsappUrl: phone ? `https://wa.me/${waNumber(phone)}` : '',
    phoneUrl: phone ? `tel:+${waNumber(phone)}` : '',
    phoneLabel: phone ? prettyPhone(phone) : '',
    instagramUrl: ig ? `https://www.instagram.com/${ig}/` : '',
    instagramLabel: ig ? `@${ig}` : '',
    facebookUrl: fb,
    logoUrl: a.logo_url ?? '',
    coverUrl: a.cover_url ?? '',
    gallery: (a.gallery ?? []).map((g) => g.url).filter(Boolean),
    hours: a.hours ?? [],
    services: a.services ?? [],
    welcomeMessage: a.welcome_message,
    suggestedQuestions: a.suggested_questions ?? [],
    giro: detectGiro(`${a.business_type ?? ''} ${a.business_name}`),
  };
}

export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent || !agent.active) notFound();
  return <BusinessPage b={toPublic(agent)} />;
}
