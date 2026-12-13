export interface InterestOption {
  id: string;
  label: string;
}

export const INTEREST_OPTIONS: InterestOption[] = [
  { id: 'concert', label: 'Concerts & Music' },
  { id: 'sports', label: 'Sports & Matches' },
  { id: 'conference', label: 'Tech & Conferences' },
  { id: 'theatre', label: 'Theatre & Arts' },
  { id: 'comedy', label: 'Comedy & Standup' },
  { id: 'festival', label: 'Festivals & Expo' },
];
