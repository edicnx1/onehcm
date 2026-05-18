import type { Metadata } from 'next';
// @ts-ignore: side-effect import for global CSS
import '../styles/globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'CNXOne Paie - SEEG',
  description: 'Système de gestion de paie ultra-moderne pour la SEEG',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="font-sans" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
