import chatScreen from '../assets/screens/chat.webp';
import activityScreen from '../assets/screens/activity.webp';
import atHomeScreen from '../assets/screens/at-home.webp';
import listsScreen from '../assets/screens/lists.webp';
import moreScreen from '../assets/screens/more.webp';

export type ScreenKey = 'chat' | 'activity' | 'at-home' | 'lists' | 'more';

export interface HomeMateScreen {
  id: ScreenKey;
  indexLabel: string;
  name: string;
  shortTitle: string;
  headline: string;
  description: string;
  colorName: string;
  colorHex: string;
  colorGlow: string;
  imageSrc: string;
  width: number;
  height: number;
  alt: string;
}

/**
 * Canonical ordered list of the five real HomeMate application screenshots.
 * Order matches both the five-colour path entrance and the horizontal showcase.
 */
export const HOMEMATE_SCREENS: HomeMateScreen[] = [
  {
    id: 'chat',
    indexLabel: '01',
    name: 'Chat',
    shortTitle: '01. Chat — Your personal AI assistant',
    headline: 'Your personal AI assistant',
    description:
      'Talk naturally, ask questions, and interact with your financial and household information in one place.',
    colorName: 'Yellow',
    colorHex: '#f5c542',
    colorGlow: 'rgba(245, 197, 66, 0.28)',
    imageSrc: chatScreen,
    width: 283,
    height: 576,
    alt: 'HomeMate Chat screen showing the AI assistant welcome card, monthly income and expense summary, quick prompt shortcuts, and message input bar.',
  },
  {
    id: 'activity',
    indexLabel: '02',
    name: 'Activity',
    shortTitle: '02. Activity — Understand your money',
    headline: 'Understand your money',
    description:
      'Keep track of the money coming in and going out. Review transactions and understand your spending.',
    colorName: 'Green',
    colorHex: '#34d399',
    colorGlow: 'rgba(52, 211, 153, 0.28)',
    imageSrc: activityScreen,
    width: 283,
    height: 573,
    alt: 'HomeMate Activity screen showing money in and money out totals, search bar, filter pills, and categorized daily transactions.',
  },
  {
    id: 'at-home',
    indexLabel: '03',
    name: 'At Home',
    shortTitle: '03. At Home — Know what you already have',
    headline: 'Know what you already have',
    description:
      'Keep track of household essentials and see what you have available and what may be running out.',
    colorName: 'Blue',
    colorHex: '#38bdf8',
    colorGlow: 'rgba(56, 189, 248, 0.28)',
    imageSrc: atHomeScreen,
    width: 283,
    height: 577,
    alt: 'HomeMate At Home screen tracking household essentials like apples, flatbread, fruits, milk, and water with stock status.',
  },
  {
    id: 'lists',
    indexLabel: '04',
    name: 'Lists',
    shortTitle: '04. Lists — Never forget what you need',
    headline: 'Never forget what you need',
    description:
      'Organise the things you need to buy, manage shopping lists, and keep everyday purchases organised.',
    colorName: 'Purple',
    colorHex: '#a78bfa',
    colorGlow: 'rgba(167, 139, 250, 0.28)',
    imageSrc: listsScreen,
    width: 283,
    height: 577,
    alt: 'HomeMate Lists screen showing quick add input, shopping list items, bought items toggle, and sync notice to At Home.',
  },
  {
    id: 'more',
    indexLabel: '05',
    name: 'More',
    shortTitle: '05. More — Everything else in one place',
    headline: 'Everything else in one place',
    description:
      'Explore your insights, budgets, upcoming payments, reminders, chat history and settings.',
    colorName: 'Pink',
    colorHex: '#f472b6',
    colorGlow: 'rgba(244, 114, 182, 0.28)',
    imageSrc: moreScreen,
    width: 283,
    height: 579,
    alt: 'HomeMate More screen listing Chat history, Insights, Budgets, Upcoming payments, Reminders, and Settings.',
  },
];
