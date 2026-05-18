import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes — toujours accessibles sans session.
  const publicRoutes = ['/login', '/forgot-password', '/reset-password', '/welcome'];

  // Protected routes — nécessitent une session active.
  const protectedRoutes = ['/admin', '/employee'];

  /**
   * Détection de session.
   *
   * Trois cookies sont acceptés comme indicateurs de session valide :
   * - `has_session`   : Cookie JS posé par le frontend après un login réussi
   *                     sur le backend Render. Nécessaire car le `refresh_token`
   *                     HttpOnly est émis par seeg-backend.onrender.com et n'est
   *                     pas transmis aux requêtes vers localhost (domaine différent).
   * - `refresh_token` : Cookie HttpOnly posé par le backend (production/staging).
   * - `auth_token`    : Cookie legacy conservé pour compatibilité ascendante.
   */
  const hasSession = Boolean(
    request.cookies.get('has_session') ||
    request.cookies.get('refresh_token') ||
    request.cookies.get('auth_token')
  );

  // Routes publiques : autoriser l'accès et rediriger vers le dashboard si déjà connecté.
  if (publicRoutes.some((route) => pathname === route)) {
    if (hasSession && (pathname === '/login' || pathname === '/welcome')) {
      return NextResponse.redirect(new URL('/employee/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Routes protégées : rediriger vers le login si aucune session n'est détectée.
  if (protectedRoutes.some((route) => pathname.startsWith(route))) {
    if (!hasSession) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
