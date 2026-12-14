export type AuthorProfile = {
  name: string;
  slug: string;
  bio: string;
  linkedinUrl?: string;
  imageSrc?: string;
  imageWebpSrc?: string;
  imageAlt: string;
  initials: string;
};

/** Canonical author bios for BLM article footers — tuned for business listing management. */
export const AUTHORS = {
  editorial: {
    name: "BLM Editorial Team",
    slug: "blm-editorial",
    bio: "The BLM Editorial Team publishes practical guidance and research about business listing management, local visibility, and multi-location operations.",
    imageAlt: "BLM Editorial Team",
    initials: "BLM",
  },
} as const satisfies Record<string, AuthorProfile>;

export function resolveAuthor(_authorName: string | null | undefined): AuthorProfile {
  return AUTHORS.editorial;
}
