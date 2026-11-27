export type SessionPhase = 'lobby' | 'round1' | 'results1' | 'round2' | 'results2';

export type MarketplaceCategory = 'learning' | 'joy' | 'support' | 'care';

export type MarketplaceItemId =
  | 'workbooks'
  | 'curriculum'
  | 'library'
  | 'tablets'
  | 'field_trip'
  | 'art_science'
  | 'sports_games'
  | 'vol_training'
  | 'mentoring'
  | 'desks_fans'
  | 'stationery'
  | 'snacks'
  | 'water_firstaid';

export type MeeraMood =
  | 'overwhelmed'
  | 'unsure'
  | 'hopeful'
  | 'happy'
  | 'thriving';

export interface SessionRow {
  id: string;
  room_code: string;
  phase: SessionPhase;
  budget: number;
  created_at: string;
}

export interface TeamRow {
  id: string;
  session_id: string;
  team_name: string;
  selected_items: MarketplaceItemId[] | null;
  is_locked: boolean;
  created_at: string;
}

export interface MarketplaceItem {
  id: MarketplaceItemId;
  category: MarketplaceCategory;
  title: string;
  cost: number;
  subtitle: string;
  addReaction: string;
  removeReaction: string;
}

export interface CategoryMeta {
  key: MarketplaceCategory;
  title: string;
  shortTitle: string;
  totalCost: number;
}

export type CategoryScores = Record<MarketplaceCategory, number>;

export interface StoryEventCard {
  title: string;
  narrative: string;
  missingItemTitle?: string;
}

export interface MarketplaceEvaluation {
  selectedIds: MarketplaceItemId[];
  missingIds: MarketplaceItemId[];
  totalSpend: number;
  categoryScores: CategoryScores;
  happiness: number;
  mood: MeeraMood;
  comboTitle: string;
  isSpecialCombo: boolean;
  status: 'pass' | 'fail';
  message: string;
  week1Summary: string;
  week2Event: StoryEventCard;
  week3Event: StoryEventCard;
}
