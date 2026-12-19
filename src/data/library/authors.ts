import type { GuideAuthor } from '@/types/library';

/**
 * Everyone credited for guides in Frozen Codex. Only details printed in each author's own credits are filled in;
 * nothing is guessed. To add an author: copy a record, give it a new stable id and quote where each detail came from.
 */
export const authors: GuideAuthor[] = [
  {
    id: 'k302-egm-xa',
    name: 'K302 [EGM] XA',
    kind: 'community',
    kingdom: 'K302',
    alliance: 'EGM',
    discord: 'simpleark',
    source: 'Guide credits: “Prepared by K302 [EGM] XA · Discord: simpleark”.',
  },
  {
    id: 'pixelking',
    name: 'PixelKing',
    kind: 'community',
    supportUrl: 'https://pay.37games.com/platform/officialStore.html?gameId=285&srtl=3267.koc1157228606.990875.0',
    source: 'Guide credits and the support link in his Resource Gathering and Nursery Greenhouse guides.',
  },
  {
    id: 'bestsmoky',
    name: 'Bestsmoky',
    kind: 'community',
    source: 'Guide credits: “Written by Bestsmoky”.',
  },
  {
    id: 'lakotadm',
    name: 'LakotaDM',
    kind: 'community',
    source: 'Guide credits: “Written by LakotaDM”.',
  },
  {
    id: 'frozen-codex',
    name: 'Frozen Codex',
    kind: 'house',
    bio: 'Guides written by the Frozen Codex team from in-game screens and player-confirmed values.',
    source: 'Frozen Codex.',
  },
  {
    id: 'puzzles-chaos-wiki',
    name: 'Puzzles & Chaos Wiki',
    kind: 'community',
    source: 'Wiki Reference tables copied from puzzlesandchaos.wiki.gg (CC BY-SA 4.0).',
  },
];
