import { useEffect } from 'react';
import { useRouter, useSegments, usePathname } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

/**
 * Central navigation guard. Call once near root (already in _layout via conditional rendering) and optionally in group layouts.
 * Web note: direct URL access may mount route tree before AuthContext hydrated; we wait for loading false to decide redirect.
 */
export function useAuthGate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();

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

    if (!user) {
      // Unauthenticated: always send to login unless already on auth route
      if (!isAuthRoute) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // User with pending approval status
    if (user && user.accountStatus === 'pending') {
      if (primary !== 'pending-approval') {
        router.replace('/(auth)/pending-approval');
      }
      return;
    }

    // User with rejected status - send back to login
    if (user && user.accountStatus === 'rejected') {
      if (!isAuthRoute) {
        router.replace('/(auth)/login');
      }
      return;
    }

    // User with active status but incomplete profile
    if (user && user.accountStatus === 'active' && !user.profileComplete) {
      if (!isOnboardingRoute) {
        if (pathname !== '/complete-profile') router.replace('/(onboarding)/complete-profile');
      }
      return;
    }

    // User with active status and complete profile
    if (user && user.accountStatus === 'active' && user.profileComplete) {
      // If user navigates to login/registration or welcome index, push them to main
      if (isAuthRoute || isOnboardingRoute || pathname === '/') {
        if (pathname !== '/(main)') router.replace('/(main)');
      }
    }
  }, [user, loading, segments, pathname, router]);
}

export default useAuthGate;
