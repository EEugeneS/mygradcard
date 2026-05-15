type ShareCardInput = {
  link: string;
  ownerName?: string;
  ownerSchool?: string;
};

export type ShareCardResult = "shared" | "copied" | "cancelled";

export function buildGraduationShareText(ownerSchool?: string): string {
  const school = ownerSchool?.trim() || "my school";

  return `Hey! I'm graduating from ${school}! Take a look at my graduation card here and help me celebrate graduation. Please help by sharing this link too. Thank you so much for your support all these years!`;
}

export function buildGraduationShareTitle(ownerName?: string): string {
  const name = ownerName?.trim();
  return name ? `${name}'s graduation card` : "Graduation card";
}

export function buildGraduationShareMessage({ link, ownerSchool }: ShareCardInput): string {
  return `${buildGraduationShareText(ownerSchool)}\n\n${link.trim()}`;
}

export async function shareGraduationCard(input: ShareCardInput): Promise<ShareCardResult> {
  const link = input.link.trim();
  const text = buildGraduationShareText(input.ownerSchool);
  const title = buildGraduationShareTitle(input.ownerName);

  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({
        title,
        text,
        url: link,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    await navigator.clipboard.writeText(buildGraduationShareMessage({ ...input, link }));
    return "copied";
  }

  throw new Error("Sharing is not available in this browser.");
}
