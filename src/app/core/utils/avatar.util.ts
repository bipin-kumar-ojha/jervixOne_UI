export const DEFAULT_MALE_AVATAR = '/images/avatars/default-male.png';
export const DEFAULT_FEMALE_AVATAR = '/images/avatars/default-female.png';

export function getDefaultAvatar(gender: unknown): string {
  return String(gender).trim().toLowerCase() === 'female'
    ? DEFAULT_FEMALE_AVATAR
    : DEFAULT_MALE_AVATAR;
}

export function getAvatarUrl(profile: any): string {
  const profileImage = profile?.profileImage;
  const uploadedImage =
    typeof profileImage === 'string' ? profileImage : profileImage?.url;

  return uploadedImage || getDefaultAvatar(profile?.gender);
}

export function applyDefaultAvatar(event: Event, gender: unknown): void {
  const image = event.target as HTMLImageElement | null;
  if (!image) return;

  const fallback = getDefaultAvatar(gender);
  if (!image.src.endsWith(fallback)) image.src = fallback;
}
