const CATEGORY_IMAGES: Record<string, string> = {
  concert: '/images/concert.jpg',
  conference: '/images/conference.jpg',
  sports: '/images/sports.jpg',
  theatre: '/images/theatre.jpg',
};

export function getEventImage(category: string): string {
  return CATEGORY_IMAGES[category.toLowerCase()] || '/images/concert.jpg';
}
