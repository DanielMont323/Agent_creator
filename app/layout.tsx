import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agentes IA',
  description: 'Asistentes virtuales con IA para negocios',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
