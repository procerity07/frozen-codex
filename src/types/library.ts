/**
 * The Codex Library: editorial and navigation metadata kept apart from the guides themselves.
 * Guide content (src/data/seed/guide*.ts and guides.ts) is never changed by anything here; these records only
 * say who wrote a guide, where it is listed and how it links to the rest of the app.
 */

/** A person (or Frozen Codex itself) credited for guides. Only fields the author supplied or their published
 *  credits state are filled in; everything else stays empty. */
export interface GuideAuthor {
  /** Stable id used in links (/tools/guides?author=…). Never reused for another person. */
  id: string;
  /** Name exactly as the author is credited in their guides. */
  name: string;
  /** Other spellings that refer to this same author, only when explicitly confirmed. */
  aliases?: string[];
  /** Frozen Codex's own guides use the house record; everything else is community work. */
  kind: 'community' | 'house';
  kingdom?: string;
  alliance?: string;
  discord?: string;
  /** Written by the author. Never generated. */
  bio?: string;
  /** Bundled image key (see guideImages.ts). Omitted = initials emblem. */
  avatar?: string;
  banner?: string;
  /** Support link the author published in their own guide. */
  supportUrl?: string;
  /** Where each detail above came from, e.g. "Guide credits: K302 [EGM] XA (Discord: simpleark)". */
  source: string;
  /** Recognition titles given by hand for contributions that cannot be worked out from the data
   *  (e.g. 'Translator'). Computed titles are added automatically. */
  extraTitles?: RecognitionTitle[];
  /** Author asked not to show recognition titles. */
  hideRecognition?: boolean;
}

export type RecognitionTitle = 'Community Scribe' | 'Returning Author' | 'Series Author' | 'Founding Contributor' | 'Community Researcher' | 'Illustrator' | 'Translator';

/** A browsing category. A guide can sit in several; every listing points at the same guide record. */
export interface GuideTopic {
  id: string;
  title: string;
  /** One short line shown on the topic card. */
  blurb: string;
  /** lucide icon name from TOPIC_ICONS in components/library/icons.ts. */
  icon: string;
  /** Cover colour for guides whose main topic is this one. */
  tone: string;
}

/** A subject with several independent guides (e.g. Alliance Showdown). Purely navigation: guides are never merged. */
export interface GuideSubject {
  id: string;
  title: string;
  /** lucide icon name used on fallback covers for guides in this subject. */
  motif: string;
  /** Event ids this subject is about (links event pages to the collection). */
  events?: string[];
}

/** Several parts published by the same author as one series. */
export interface GuideSeries {
  id: string;
  title: string;
  authorId: string;
  /** Guide ids in reading order. */
  parts: string[];
}

export type GuideAudience = 'beginner';
export type GuidePlaystyle = 'low-spend';

/** Frozen Codex tools a guide can point to after the original text ends. Only tools that exist. */
export type ToolLink =
  | 'events' | 'showdown' | 'itemScoring' | 'itemExpiry' | 'march' | 'compare' | 'heroes' | 'equipment' | 'citadel'
  | 'buildings' | 'training' | 'hive' | 'allianceMail' | 'bonuses' | 'settings' | 'shop:alliance' | 'gifts';

/** Library record for one guide. `id` is the guide's own id (unchanged). */
export interface GuideMeta {
  id: string;
  authorId: string;
  /** First topic is the main one (cover colour, breadcrumbs). */
  topics: string[];
  subjects?: string[];
  series?: string;
  /** Only set when the guide itself says who it is for. `audienceSource` quotes where. */
  audience?: GuideAudience;
  audienceSource?: string;
  playstyle?: GuidePlaystyle;
  playstyleSource?: string;
  /** Event ids the guide is about (event pages link back; recommendations use the schedule). */
  events?: string[];
  tools?: ToolLink[];
  /** Extra search words (game terms players type). */
  keywords?: string[];
  /** Day the guide was added to Frozen Codex (from the repository history), YYYY-MM-DD. */
  added: string;
  /** Day of the last genuine change to the author's content, YYYY-MM-DD. Omitted = never changed since added. */
  contentUpdated?: string;
  /** Starts at 1; goes up only when the author's content genuinely changes. */
  contentVersion?: number;
  /** Author-supplied notes on what changed, newest first. */
  changes?: { version: number; date: string; note: string }[];
  /** Bundled artwork to use as the cover (an existing guide image). Original covers in the guide are used first. */
  cover?: string;
  /** Frozen Codex note that parts may be out of date. Shown apart from the guide; the guide is never edited. */
  outdated?: string;
  /** Original document link published by the author, when they asked for it to be shown. */
  sourceUrl?: string;
}
