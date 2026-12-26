/** The app screen for a notification's `action_url`. The API's short links don't all match the app's routes. */
export function notificationPath(actionUrl: string): string {
  const path = actionUrl.split('#')[0];
  const [, section, id] = path.split('/');
  switch (section) {
    case 'blog':
    case 'forum':
      return id ? `/community/${section}/${id}` : `/community/${section}`;
    case 'courses':
      return '/hub/my-courses';
    case 'profile':
      return '/more/settings';
    case 'dashboard':
    case 'support':
    case 'updates':
      return '/(main)';
    default:
      return path;
  }
}
