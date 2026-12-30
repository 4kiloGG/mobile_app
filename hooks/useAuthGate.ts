import { useEffect, useRef } from 'react';
import { useRouter, useSegments, usePathname } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

/**
 * Central navigation guard. Call once near root (already in _layout via conditional rendering) and optionally in group layouts.
 * Web note: direct URL access may mount route tree before AuthContext hydrated; we wait for loading false to decide redirect.
 */
export function useAuthGate() {
  const { user, loading, token } = useAuth() as any; // token included in context
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();

  const lastRedirect = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return; // wait hydration

    // Filter out group segments like (auth), (main), (onboarding)
    const visible = segments.filter(s => !/^\(.*\)$/.test(s));
    const primary = visible[0] || 'index';

    // Define route sets (first segment based)
    const authRoutes = new Set(['login', 'registration', 'pending-approval']);
    const onboardingRoutes = new Set(['complete-profile']);

    const isAuthRoute = authRoutes.has(primary);
    const isOnboardingRoute = onboardingRoutes.has(primary);
    const isMainRoute = !isAuthRoute && !isOnboardingRoute; // heuristic

    // Normalize path (treat /index as parent route for comparison)
    const normalize = (p: string) => p.replace(/\/index$/, '');
    const current = normalize(pathname);

  // Typed target limited to known route literal strings to satisfy expo-router Href types
  let target: '/(auth)/login' | '/(onboarding)/complete-profile' | '/(main)' | null = null;

    if (!user) {
      // If we have a token but user not hydrated yet, defer redirect to prevent flicker.
      if (!token && !isAuthRoute) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // Handle user account status and profile completion
    if (user) {
      const accountStatus = user.accountStatus ?? 'active';
      if (accountStatus !== 'active' && accountStatus !== 'graduated') {
        // Pending, rejected, disabled, or otherwise inactive accounts see the pending/blocked screen
        if (primary !== 'pending-approval') {
          router.replace('/(auth)/pending-approval');
        }
        return;
      }

      if (accountStatus === 'graduated') {
        // Graduated accounts are read-only and skip onboarding.
        if (isAuthRoute || isOnboardingRoute || pathname === '/') {
          router.replace('/(main)');
        }
        return;
      }

      if (!user.profileComplete) {
        // User needs to complete profile
        if (!isOnboardingRoute) {
          router.replace('/(onboarding)/complete-profile');
        }
        return;
      } else {
        // User is fully set up, redirect away from auth screens
        if (isAuthRoute || isOnboardingRoute || pathname === '/') {
          router.replace('/(main)');
        }
      }
    }
  }, [user, token, loading, segments, pathname, router]);
}

export default useAuthGate;
