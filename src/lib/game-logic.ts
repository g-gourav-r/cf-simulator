import type {
  CategoryMeta,
  CategoryScores,
  MarketplaceCategory,
  MarketplaceEvaluation,
  MarketplaceItem,
  MarketplaceItemId,
  MeeraMood,
  SessionPhase,
  StoryEventCard,
} from '@/types/game';

export const ROUND_BUDGETS = {
  round1: 6000,
  round2: 19000,
} as const;

export const CATEGORIES_META: CategoryMeta[] = [
  {
    key: 'learning',
    title: 'Learning & Books',
    shortTitle: 'Learning',
    totalCost: 7500,
  },
  {
    key: 'joy',
    title: 'Joy & Exposure',
    shortTitle: 'Joy',
    totalCost: 4500,
  },
  {
    key: 'support',
    title: 'People & Support',
    shortTitle: 'Support',
    totalCost: 3000,
  },
  {
    key: 'care',
    title: 'Space & Care',
    shortTitle: 'Space & Care',
    totalCost: 4000,
  },
];

export const MARKETPLACE_ITEMS: MarketplaceItem[] = [
  // Learning & Books
  {
    id: 'workbooks',
    category: 'learning',
    title: 'Crisp Colored Workbooks',
    cost: 2000,
    subtitle: 'Clear print, big fonts, diagrams Meera can actually see.',
    addReaction: 'Colored diagrams and big letters! My eyes feel relieved already.',
    removeReaction: 'Oh no, are we back to blurry photocopies?',
  },
  {
    id: 'curriculum',
    category: 'learning',
    title: 'Structured Curriculum',
    cost: 2000,
    subtitle: 'Level-based syllabus so kids actually move up a grade.',
    addReaction: 'Step-by-step lessons! Now fractions finally make sense.',
    removeReaction: 'Without a real plan, we are back to random worksheets...',
  },
  {
    id: 'library',
    category: 'learning',
    title: 'Mini Classroom Library',
    cost: 1000,
    subtitle: 'Storybooks kids can borrow and read.',
    addReaction: 'Storybooks we can actually borrow and read before bedtime!',
    removeReaction: 'I was really hoping to finish that storybook tonight.',
  },
  {
    id: 'tablets',
    category: 'learning',
    title: 'Shared Learning Tablets',
    cost: 2500,
    subtitle: 'Interactive apps for math and English practice.',
    addReaction: 'Whoa, real tablets?! Can we try the math puzzles?',
    removeReaction: 'Okay, putting the tablets back. They cost a lot anyway.',
  },

  // Joy & Exposure
  {
    id: 'field_trip',
    category: 'joy',
    title: 'Monthly Field Trip',
    cost: 2000,
    subtitle: 'Science museum or park visit to spark curiosity.',
    addReaction: 'A trip to the science museum?! Rohan is going to lose his mind!',
    removeReaction: 'No field trip this month... I guess we stay inside.',
  },
  {
    id: 'art_science',
    category: 'joy',
    title: 'Art, Craft & Science Kits',
    cost: 1500,
    subtitle: 'Hands-on weekly experiments and drawing.',
    addReaction: 'Colors, clay, and real science experiments every week!',
    removeReaction: 'Putting the art kits away? Class is going to feel quiet.',
  },
  {
    id: 'sports_games',
    category: 'joy',
    title: 'Sports & Games Kit',
    cost: 1000,
    subtitle: 'Carrom, skipping ropes, and team games for breaks.',
    addReaction: 'Carrom and skipping ropes! Even Kabir looks excited now.',
    removeReaction: 'No games during break? Everyone just sits around...',
  },

  // People & Support
  {
    id: 'vol_training',
    category: 'support',
    title: 'Volunteer Teaching Workshop',
    cost: 1500,
    subtitle: 'Trains volunteers to teach kids 3 grades behind.',
    addReaction: 'Didi looks so much calmer now that she knows how to help us!',
    removeReaction: 'Our volunteers look stressed trying to figure it out alone...',
  },
  {
    id: 'mentoring',
    category: 'support',
    title: '1-on-1 Remedial Mentoring',
    cost: 1500,
    subtitle: 'Extra focus for quiet, struggling learners.',
    addReaction: 'Someone sits right next to me when I get stuck, so I feel braver!',
    removeReaction: 'When nobody checks on us 1-on-1, I get too shy to ask.',
  },

  // Space & Care
  {
    id: 'desks_fans',
    category: 'care',
    title: 'Desks, Fans & Lighting',
    cost: 1500,
    subtitle: 'A bright, cool room where kids can focus.',
    addReaction: 'A real desk, cool air, and bright lights. I can actually see!',
    removeReaction: 'Back to sitting on the warm floor in the dim corner...',
  },
  {
    id: 'stationery',
    category: 'care',
    title: 'Personal Stationery Kits',
    cost: 500,
    subtitle: 'Every child gets their own pencils, eraser, and notebook.',
    addReaction: 'My very own pencil box and notebook! No more sharing 3 pencils!',
    removeReaction: 'Wait, we have to share 3 broken pencils again?',
  },
  {
    id: 'snacks',
    category: 'care',
    title: 'Nutritious Evening Snacks',
    cost: 1500,
    subtitle: 'Fruit and healthy snacks so hungry kids stay awake.',
    addReaction: "Fruit before class! My stomach won't growl during math now!",
    removeReaction: 'My stomach is already rumbling... it’s hard to focus hungry.',
  },
  {
    id: 'water_firstaid',
    category: 'care',
    title: 'Clean Water & First Aid',
    cost: 500,
    subtitle: 'Safe drinking water and basic hygiene at the center.',
    addReaction: 'Cool, clean drinking water right in the classroom!',
    removeReaction: 'We have to walk outside just to find drinking water...',
  },
];

export const ITEM_MAP: Record<MarketplaceItemId, MarketplaceItem> =
  Object.fromEntries(MARKETPLACE_ITEMS.map((item) => [item.id, item])) as Record<
    MarketplaceItemId,
    MarketplaceItem
  >;

const VALID_ITEM_IDS = new Set<string>(MARKETPLACE_ITEMS.map((i) => i.id));

export function normalizeSelectedItems(
  raw: unknown
): MarketplaceItemId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<MarketplaceItemId>();
  for (const val of raw) {
    if (typeof val === 'string' && VALID_ITEM_IDS.has(val)) {
      seen.add(val as MarketplaceItemId);
    }
  }
  return Array.from(seen);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function calculateCartSpend(selectedIds: MarketplaceItemId[]): number {
  return selectedIds.reduce((sum, id) => sum + (ITEM_MAP[id]?.cost ?? 0), 0);
}

export function getMoodFromHappiness(happiness: number): MeeraMood {
  if (happiness >= 95) return 'thriving';
  if (happiness >= 76) return 'happy';
  if (happiness >= 56) return 'hopeful';
  if (happiness >= 36) return 'unsure';
  return 'overwhelmed';
}

export function getMoodLabel(mood: MeeraMood): string {
  switch (mood) {
    case 'overwhelmed':
      return 'Overwhelmed';
    case 'unsure':
      return 'Unsure';
    case 'hopeful':
      return 'Hopeful';
    case 'happy':
      return 'Happy';
    case 'thriving':
      return 'Thriving';
  }
}

const MISSING_ITEM_STORIES: Record<MarketplaceItemId, StoryEventCard> = {
  workbooks: {
    title: 'Blurry Photocopies',
    narrative:
      'Meera squints at faded worksheets. Without Crisp Colored Workbooks, reading feels like guesswork.',
    missingItemTitle: 'Crisp Colored Workbooks',
  },
  curriculum: {
    title: 'Drifting Lessons',
    narrative:
      'Without a Structured Curriculum, volunteers hand out random sheets and kids repeat basics without advancing.',
    missingItemTitle: 'Structured Curriculum',
  },
  library: {
    title: 'Nothing Extra to Read',
    narrative:
      'With no Mini Classroom Library, Meera finishes early and has no storybooks to read before bed.',
    missingItemTitle: 'Mini Classroom Library',
  },
  tablets: {
    title: 'No Digital Practice',
    narrative:
      'Students hear about interactive learning apps at city schools but only have paper drills here.',
    missingItemTitle: 'Shared Learning Tablets',
  },
  field_trip: {
    title: 'Stuck Inside Four Walls',
    narrative:
      'Without a Monthly Field Trip, Rohan loses excitement and wonders how science connects to real life.',
    missingItemTitle: 'Monthly Field Trip',
  },
  art_science: {
    title: 'Dry Blackboard Lectures',
    narrative:
      'With no Art, Craft & Science Kits, curious learners fidget through two hours of pure talk.',
    missingItemTitle: 'Art, Craft & Science Kits',
  },
  sports_games: {
    title: 'Restless Breaks',
    narrative:
      'Without a Sports & Games Kit, kids wander off during break time and energy dips before the second hour.',
    missingItemTitle: 'Sports & Games Kit',
  },
  vol_training: {
    title: 'Volunteers Overwhelmed',
    narrative:
      'Without a Volunteer Teaching Workshop, new mentors struggle to teach kids 3 grades behind.',
    missingItemTitle: 'Volunteer Teaching Workshop',
  },
  mentoring: {
    title: 'Quiet Learners Slip Behind',
    narrative:
      'Without 1-on-1 Remedial Mentoring, shy kids stay silent while faster classmates race ahead.',
    missingItemTitle: '1-on-1 Remedial Mentoring',
  },
  desks_fans: {
    title: 'Hot, Dim Corners',
    narrative:
      'Without Desks, Fans & Lighting, kids hunch on the warm floor straining to see the board.',
    missingItemTitle: 'Desks, Fans & Lighting',
  },
  stationery: {
    title: 'Three Pencils for Fifteen Kids',
    narrative:
      'Without Personal Stationery Kits, Meera spends ten minutes waiting for someone else to finish with the pencil.',
    missingItemTitle: 'Personal Stationery Kits',
  },
  snacks: {
    title: '5:30 PM Energy Crash',
    narrative:
      'Without Nutritious Evening Snacks, Kabir comes straight from school hungry and puts his head down.',
    missingItemTitle: 'Nutritious Evening Snacks',
  },
  water_firstaid: {
    title: 'Water Breaks Away From Class',
    narrative:
      'Without Clean Water & First Aid, thirsty kids leave the room mid-lesson and small scrapes go untreated.',
    missingItemTitle: 'Clean Water & First Aid',
  },
};

export function evaluateMarketplace(
  rawSelectedIds: MarketplaceItemId[]
): MarketplaceEvaluation {
  const selectedIds = normalizeSelectedItems(rawSelectedIds);
  const selectedSet = new Set<MarketplaceItemId>(selectedIds);
  const has = (id: MarketplaceItemId) => selectedSet.has(id);

  const missingIds = MARKETPLACE_ITEMS.filter((item) => !has(item.id)).map(
    (item) => item.id
  );
  const totalSpend = calculateCartSpend(selectedIds);

  // Category scores 0–100%
  const categoryFunded: Record<MarketplaceCategory, number> = {
    learning: 0,
    joy: 0,
    support: 0,
    care: 0,
  };
  for (const id of selectedIds) {
    const item = ITEM_MAP[id];
    categoryFunded[item.category] += item.cost;
  }

  const categoryScores: CategoryScores = {
    learning: Math.round((categoryFunded.learning / 7500) * 100),
    joy: Math.round((categoryFunded.joy / 4500) * 100),
    support: Math.round((categoryFunded.support / 3000) * 100),
    care: Math.round((categoryFunded.care / 4000) * 100),
  };

  // Weighted average across the 4 categories
  const happiness = Math.round(
    (categoryScores.learning +
      categoryScores.joy +
      categoryScores.support +
      categoryScores.care) /
      4
  );
  const mood = getMoodFromHappiness(happiness);

  const joyCount = MARKETPLACE_ITEMS.filter(
    (i) => i.category === 'joy' && has(i.id)
  ).length;
  const careCount = MARKETPLACE_ITEMS.filter(
    (i) => i.category === 'care' && has(i.id)
  ).length;
  const learningAndSpaceCount = MARKETPLACE_ITEMS.filter(
    (i) =>
      (i.category === 'learning' ||
        i.id === 'desks_fans' ||
        i.id === 'stationery') &&
      has(i.id)
  ).length;

  let comboTitle = 'Stretched Too Thin';
  let isSpecialCombo = false;
  let status: 'pass' | 'fail' = 'fail';
  let message =
    "You tried to cover the basics, but ₹6,000 can't stretch across 15 kids. Every gap held Meera back.";

  // 1. The Thriving Classroom
  if (
    (categoryScores.learning >= 80 &&
      categoryScores.joy >= 80 &&
      categoryScores.support >= 80 &&
      categoryScores.care >= 80) ||
    selectedIds.length >= 11
  ) {
    comboTitle = 'The Thriving Classroom';
    isSpecialCombo = true;
    status = 'pass';
    message =
      "Every part of Meera's day is supported: clear books, energized mind, trained volunteers, and real joy. This is what crowdfunding builds.";
  }
  // 2. The Tech Trap
  else if (has('tablets') && !has('curriculum') && !has('vol_training')) {
    comboTitle = 'The Tech Trap';
    isSpecialCombo = true;
    status = 'fail';
    message =
      'The tablets were cool, so we just played games on them all month because nobody knew how to guide us.';
  }
  // 3. The Hungry Scholar
  else if (
    has('workbooks') &&
    has('curriculum') &&
    !has('snacks') &&
    !has('water_firstaid')
  ) {
    comboTitle = 'The Hungry Scholar';
    isSpecialCombo = true;
    status = 'fail';
    message =
      'Meera loved her new book, but by 5:30 PM half the class was too hungry and tired to focus.';
  }
  // 4. The Party Room
  else if (joyCount >= 2 && !has('workbooks') && !has('curriculum')) {
    comboTitle = 'The Party Room';
    isSpecialCombo = true;
    status = 'fail';
    message =
      'Best month ever! Attendance was 100%, until school exams hit and nobody could read.';
  }
  // 5. Volunteer Burnout
  else if (
    learningAndSpaceCount >= 3 &&
    !has('vol_training') &&
    !has('mentoring')
  ) {
    comboTitle = 'Volunteer Burnout';
    isSpecialCombo = true;
    status = 'fail';
    message =
      'The room had great supplies, but untrained volunteers got overwhelmed and two stopped showing up.';
  }
  // 6. The Empty Chairs
  else if (joyCount === 0) {
    comboTitle = 'The Empty Chairs';
    isSpecialCombo = true;
    status = 'fail';
    message =
      'The lessons were serious, but without fun or exposure, Rohan and half the class stopped coming by Week 3.';
  }
  // 7. The Unusable Room
  else if (careCount === 0) {
    comboTitle = 'The Unusable Room';
    isSpecialCombo = true;
    status = 'fail';
    message =
      "Great intentions couldn't beat a hot, dim room with no fans, no water, and 15 kids sharing 3 pencils.";
  }

  // Week 1 highlights 1-2 items bought
  const boughtTitles = selectedIds.slice(0, 2).map((id) => ITEM_MAP[id].title);
  const week1Summary =
    boughtTitles.length === 0
      ? 'Meera arrives hopeful on Day 1, though the classroom shelves are completely empty.'
      : boughtTitles.length === 1
        ? `Day 1 starts with excitement as Meera sees ${boughtTitles[0]} ready in class.`
        : `Day 1 kicks off strong. Meera beams seeing ${boughtTitles[0]} and ${boughtTitles[1]} waiting for her.`;

  // Week 2 & Week 3 events based on missing items (or thriving celebration in Round 2)
  let week2Event: StoryEventCard;
  let week3Event: StoryEventCard;

  if (status === 'pass') {
    week2Event = {
      title: 'Full Seats Through the Rain',
      narrative:
        'A heavy evening downpour hits, yet all 15 kids show up, energized by snacks, bright fans, and hands-on experiments.',
    };
    week3Event = {
      title: 'Reading & Confidence Click',
      narrative:
        'With crisp workbooks, structured lessons, and mentored volunteers, Meera reads aloud confidently and Kabir masters fractions.',
    };
  } else {
    // Prioritize impactful missing items matching the combo/story
    const priorityMissingOrder: MarketplaceItemId[] = [
      'snacks',
      'vol_training',
      'workbooks',
      'curriculum',
      'art_science',
      'field_trip',
      'desks_fans',
      'stationery',
      'mentoring',
      'water_firstaid',
      'sports_games',
      'library',
      'tablets',
    ];
    const pickedMissing = priorityMissingOrder.filter((id) => !has(id));
    const firstMissing = pickedMissing[0] ?? 'workbooks';
    const secondMissing = pickedMissing[1] ?? 'snacks';

    week2Event = MISSING_ITEM_STORIES[firstMissing];
    week3Event = MISSING_ITEM_STORIES[secondMissing];
  }

  return {
    selectedIds,
    missingIds,
    totalSpend,
    categoryScores,
    happiness,
    mood,
    comboTitle,
    isSpecialCombo,
    status,
    message,
    week1Summary,
    week2Event,
    week3Event,
  };
}

const ROOM_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const ROOM_DIGITS = '23456789';

export function generateRoomCode(): string {
  let prefix = '';
  let suffix = '';
  for (let i = 0; i < 3; i++) {
    prefix += ROOM_LETTERS[Math.floor(Math.random() * ROOM_LETTERS.length)];
    suffix += ROOM_DIGITS[Math.floor(Math.random() * ROOM_DIGITS.length)];
  }
  return `${prefix}-${suffix}`;
}

export function normalizeRoomCode(input: string): string {
  const cleaned = input.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned.includes('-') && cleaned.length === 6) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
  }
  return cleaned;
}

export function getPhaseLabel(phase: SessionPhase): string {
  switch (phase) {
    case 'lobby':
      return 'Lobby: Waiting for Teams';
    case 'round1':
      return 'Round 1: Tight Budget (₹6,000)';
    case 'results1':
      return 'Round 1 Results: The Failure Board';
    case 'round2':
      return 'Round 2: Crowdfunded Budget (₹19,000)';
    case 'results2':
      return 'Round 2 Results: Final Debrief';
  }
}

export function getTeamStorageKey(roomCode: string): string {
  return `btc_team_${normalizeRoomCode(roomCode)}`;
}
