export const NOT_REGISTERED_MESSAGE =
  'You must be registered in this course to access its recordings and resources.';

export function formatCourseContentError(err: unknown, fallback = 'Unable to load course content'): string {
  const message =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object' && 'message' in err && typeof (err as any).message === 'string'
        ? (err as any).message
        : '';
  const status = err && typeof err === 'object' && 'status' in err ? (err as any).status : undefined;
  if (message.toLowerCase().includes('not_registered') || status === 403) {
    return NOT_REGISTERED_MESSAGE;
  }
  return message || fallback;
}
