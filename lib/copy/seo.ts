import { GAME_BY_ID, GAME_COUNT, WORLDS, WORLD_COUNT, type GameMeta, type WorldId } from "@/lib/catalog";
import { PARTY_MAX } from "@/lib/multiplayer/constants";
import { POOL_LADDERS } from "@/lib/game/levels";
import { DEMOTE, LEAGUE_SIZE, PROMOTE } from "@/lib/leagues";
import { aboutCopy } from "@/lib/copy/about";
import { siteFacts, type PartyBoards, type SiteFacts } from "@/lib/seo/facts";

/**
 * Public, search-facing copy (SEO and GEO): the game pages (/games, /games/<id>), the visitor landing page's
 * catalogue and FAQ, public world pages, page titles and descriptions, and llms.txt. Every fact here is true in
 * the code (catalog, levels, multiplayer rules, age rules); counts come from the catalog, never typed by hand.
 * Answer-shaped on purpose: a short definition first, then facts in lists, so search and AI answers can quote it.
 */

const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const orList = (xs: readonly string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} or ${xs.at(-1)}`);
/** "2 players", "3 or 4 players", "3 to 6 players" */
const playersText = (ns: readonly number[]) =>
  ns.length === 1 ? `${ns[0]} players` : ns.length === 2 ? `${ns[0]} or ${ns[1]} players` : `${ns[0]} to ${ns.at(-1)} players`;
/** "Chess, Draughts, Oware, Ludo or Four Up with 2 players, Ludo with 3 or 4 players" */
export const partyBoardsText = (groups: readonly PartyBoards[]) =>
  groups.map((p) => `${orList(p.games)} with ${playersText(p.players)}`).join("; ");

/** Free hints a puzzle before hint packs are spent (lib/game/service.ts FREE_HINTS; a unit test keeps them equal). */
export const FREE_HINTS_COPY = 3;
/** Hints, the same wherever they are described (lib/copy/index.ts hintConfirmFree). */
export const HINTS_LINE = `${FREE_HINTS_COPY} free hints a puzzle, each one a safe next step. Hint packs from the Shop give more in free play.`;
/** Weekly leagues (lib/leagues: groups of up to LEAGUE_SIZE, top PROMOTE up, bottom DEMOTE down, from Monday 00:00 GMT). */
export const LEAGUES_LINE = `A new league of up to ${LEAGUE_SIZE} every Monday. Your week's XP is your score. Top ${PROMOTE} move up, bottom ${DEMOTE} down.`;
/** What Sparks buy in the Shop (lib/gamification/cosmetics.ts item types). */
export const SPARKS_BUY = "looks and hats for Spuz, board themes, Streak Freezes and hint packs";
/** "Puzzles, Words & Quiz, Arcade and Board Games" */
export const worldNames = list(WORLDS.map((w) => w.name));

/** The kind of game, as people search for it, per world (used when a game has no entry of its own). */
const WORLD_KIND: Record<WorldId, string> = {
  logic: "logic puzzle",
  word: "word game",
  reflex: "arcade game",
  board: "board game",
  line: "puzzle",
  shape: "puzzle",
  number: "number puzzle",
  clue: "quiz",
  rage: "arcade game",
};

/** Schema.org genres per world (VideoGame.genre). */
export const WORLD_GENRES: Record<WorldId, string[]> = {
  logic: ["Puzzle", "Logic"],
  word: ["Word", "Trivia"],
  reflex: ["Arcade", "Action"],
  board: ["Board game", "Strategy"],
  line: ["Puzzle"],
  shape: ["Puzzle"],
  number: ["Puzzle"],
  clue: ["Trivia"],
  rage: ["Arcade"],
};

/**
 * Per game: `kind` (what people search for, used in the title) and `where` (the rest of the definition sentence
 * "<Game> is a free online <kind> where you ..."), both read straight from the game's rule in lib/catalog.ts.
 * `title` and `description` (optional) replace the generated ones where a search phrase clearly fits the game
 * ("play oware online"); titles stay under 60 characters and descriptions under 155 (lib/seo/seo.test.ts).
 */
export const GAME_SEO: Record<string, { kind: string; where: string; title?: string; description?: string }> = {
  crownfall: {
    kind: "logic puzzle",
    where: "place one crown in each row, column and coloured region, with no two crowns touching, not even at corners",
  },
  dusk: {
    kind: "logic puzzle",
    where: "fill the grid with suns and moons, an equal number in every row and column and never three in a line",
  },
  sixer: {
    kind: "number grid (sudoku style)",
    where: "pick a 6 by 6 or 9 by 9 board, then place every number once in each row, column and box",
    title: "Spuzdoku: free sudoku online, 6x6 or 9x9 | SPUZL",
    description:
      "Play sudoku online free: Spuzdoku has 6x6 and 9x9 grids at Easy to Expert, with hints and endless levels. In your browser, no download.",
  },
  nine: { kind: "sudoku", where: "place the numbers 1 to 9 once in every row, every column and every 3 by 3 box" },
  weave: { kind: "path puzzle", where: "draw one path through the numbers in order that fills every cell of the grid" },
  flowline: { kind: "pipe puzzle", where: "rotate the pipes until water reaches every plant" },
  pairup: { kind: "dot puzzle", where: "join matching dots with lines that never cross, and fill the whole grid" },
  lost: { kind: "maze game", where: "find the exit of a foggy maze, and the fog lifts as you move" },
  trotro: { kind: "sliding block puzzle", where: "slide cars and trucks along their lanes until the trotro can drive out of the exit" },
  coil: { kind: "word search", where: "snake through the letters to find the themed words, and every letter gets used" },
  rungs: { kind: "word ladder", where: "answer the clues, then order the words so each one changes a single letter" },
  quads: { kind: "word puzzle", where: "sort 16 words into 4 hidden groups of 4, with four mistakes allowed" },
  seven: { kind: "spelling game", where: "make words from 7 letters, and the centre letter is in every word" },
  minicross: { kind: "mini crossword", where: "fill a 5 by 5 crossword grid from the clues" },
  buried: { kind: "word search", where: "find every hidden word, and the leftover letters spell a secret phrase" },
  remix: { kind: "word scramble", where: "unscramble the word in three rounds, against the clock" },
  quickfire: { kind: "trivia quiz", where: "answer 5 trivia questions with 15 seconds for each" },
  emojihits: { kind: "emoji quiz", where: "name the song, film or TV show from its emoji, over 5 rounds with 3 tries each" },
  echo: { kind: "memory game", where: "watch the pads light up, then repeat the sequence, and it grows every round" },
  twins: { kind: "memory game", where: "flip cards to find every pair in the fewest flips" },
  flinch: { kind: "reaction game", where: "tap the instant the screen changes, best of 5, and early taps cost you" },
  gotcha: { kind: "platformer", where: "reach the door while floors lie, ceilings fall, gravity flips and the door runs away" },
  dash: { kind: "endless runner", where: "jump and duck to run as far as you can" },
  chess: {
    kind: "chess puzzle",
    where: "find a mate in 1 to 3 moves with White to move, or play a full game against Spuzl (the computer) or a friend",
  },
  draughts: {
    kind: "draughts game",
    where:
      "clear the board in one turn on the 10 × 10 board, taking the most pieces, or play a full game of International 10 × 10 or English 8 × 8 against Spuzl (the computer) or a friend",
    title: "Draughts online free: 10 × 10 or 8 × 8 | SPUZL",
    description:
      "Play draughts online free: International 10 × 10 or English 8 × 8, vs the computer or a friend. Plus 10 × 10 puzzles: clear the board in one turn.",
  },
  oware: {
    kind: "mancala board game",
    where: "sow seeds anticlockwise and capture the 2s and 3s on your rival's side",
    title: "Play Oware online free, vs computer or friends | SPUZL",
    description:
      "Play oware online free: the Ghanaian mancala game, Abapa rules. Sow seeds, capture 2s and 3s, and play the computer or a friend in your browser.",
  },
  ludo: {
    kind: "ludo game",
    where: "roll a 6 to bring a piece out, then race all four pieces home",
    title: "Ludo online: play free with 2 to 4 players | SPUZL",
    description:
      "Play ludo online free with 2 to 4 players: invite friends live or one move a day, or play the computer. Roll a 6 to come out, race all four home.",
  },
  fourup: { kind: "four in a row game", where: "drop discs and win by lining up four in any direction" },
  // Graduated from the lab (11 Nov 2026) and still live.
  five: { kind: "word game", where: "guess the hidden 5-letter word in 6 tries, with tiles showing which letters fit where" },
  dara: { kind: "board game", where: "step your stones across the board and take a rival stone each time you line up exactly three" },
  flagged: { kind: "geography quiz", where: "name flags, capitals and currencies in 10 fast rounds of 10 seconds each" },
  tripwire: { kind: "minesweeper", where: "reveal every safe tile without guessing, from numbers that count the mines touching each tile" },
  twotruths: { kind: "trivia game", where: "spot the lie among three statements, two of them true, before the bar runs out" },
  // Retired games (RETIRED_IDS: Beat Tap, Higher or Lower, Penalty King, Market Run, Light Up, Killer Sums, Pinned,
  // Pixl) have no entry: no public page shows them. One that comes back needs its line here (lib/seo/seo.test.ts).
};

export const kindOf = (g: GameMeta) => GAME_SEO[g.id]?.kind ?? WORLD_KIND[g.world];
/** "Crownfall is a free online logic puzzle where you place one crown ..." */
export const definitionOf = (g: GameMeta) =>
  GAME_SEO[g.id]
    ? `${g.name} is a free online ${GAME_SEO[g.id].kind} where you ${GAME_SEO[g.id].where}.`
    : `${g.name} is a free online ${kindOf(g)}. ${g.rule}`;

/** How each kind of game is controlled (also on How to play). */
export const CONTROLS: Record<GameMeta["engine"], string> = {
  grid: "Tap a cell to cycle its marks, drag to mark several. Keyboard: arrows move, Space cycles, Enter confirms.",
  word: "Tap letters or type on your keyboard. Backspace removes the last letter.",
  phaser: "Use the on-screen buttons, the arrow keys or a gamepad.",
  board: "Tap a piece, then tap where it goes. Legal moves light up.",
  custom: "Follow the buttons on screen. Everything also works with a keyboard.",
};

/**
 * Games that move their own way rather than by their engine's line: each board game, and chess with drag and drop,
 * premoves, the move list and arrows (1.65.0: components/multiplayer/bay/boards.tsx ChessLive, live and vs Spuzl).
 */
export const GAME_CONTROLS: Record<string, string> = {
  chess:
    "Tap a piece, then tap where it goes, or drag it. Legal moves light up; arrow keys and Enter work too. In full games, plan premoves while your rival thinks, look back through the move list, and right-click to draw arrows on a computer.",
  draughts: "Tap a piece, then tap where it goes. Legal moves light up; arrow keys and Enter work too.",
  oware: "Tap one of your pits to sow its seeds. Arrow keys and Enter work too.",
  fourup: "Tap a column to drop your disc. Arrow keys and Enter work too.",
  ludo: "Roll the die, then tap the piece you want to move.",
  dara: "Tap a stone, then tap where it goes. Arrow keys and Enter work too.",
};
/** How a game is controlled: its own line, else its engine's. */
export const controlsOf = (g: GameMeta) => GAME_CONTROLS[g.id] ?? CONTROLS[g.engine];

/** How each kind of game is ranked (also on How to play). */
export const SCORING: Record<GameMeta["scoring"], string> = {
  time: "Fastest clear wins. Fewer hints, then fewer mistakes, break ties.",
  score: "Highest score wins. Time breaks ties.",
  deaths: "Fewest deaths wins, then time.",
};
/** Games whose free play is a full game against Spuzl (app/play/[game]/page.tsx sends Ludo's free play there). */
export const BOT_FREE_PLAY: readonly string[] = ["ludo"];
/** How a game is ranked: games against Spuzl are casual. */
export const scoringOf = (g: GameMeta) =>
  BOT_FREE_PLAY.includes(g.id) ? "Games against Spuzl are casual: nothing is ranked." : SCORING[g.scoring];

export const PHOTOSENSITIVE = "Has fast flashing visuals, kept under 3 flashes a second. You'll see a notice before you start.";

/** Safety facts for players aged 13 to 15 (lib/age, lib/social, lib/multiplayer/liveGate, chat and room rules). */
export const SAFETY = {
  minAge: "SPUZL is for players aged 13 and over. Everyone gives a birth month and year before playing.",
  teen: [
    "Chat is quick preset phrases only in any room with a player under 16.",
    "They add friends only by invite link or QR code.",
    "Rooms they host let in their friends; anyone else needs their yes first.",
    "Duel Quick Match only ever pairs them with other 13 to 15 players.",
    "Live board games with strangers are for players 16 and over.",
    "Their city and country never show to other players.",
  ],
} as const;

/** One question and answer. */
/** One question and answer; `points` (optional) follow the answer as a list. */
export type QA = { q: string; a: string; points?: readonly string[] };

/** The answer as one plain paragraph (structured data and plain text): the answer, then each point. */
export const qaText = ({ a, points }: QA) => (points?.length ? `${a} ${points.join(" ")}` : a);

/**
 * The site-wide FAQ (landing page, How to play, llms-full.txt), counting `games` in `worlds` (the games that are On
 * now, where the page can follow them; SITE_FAQ is the catalogue count). `facts` (lib/seo/facts.ts) says which
 * switchable features are on and which board games are On; without it, the defaults apply.
 */
export const siteFaq = (
  games: number = GAME_COUNT,
  worlds: number = WORLD_COUNT,
  names: string = worldNames,
  facts: SiteFacts = siteFacts(),
): QA[] => [
  {
    q: "What is SPUZL?",
    a: `SPUZL is a free puzzle games app that runs in your web browser. It has ${games} short games in ${worlds} worlds: ${names}. Logic grids, word games, quick arcade runs and classic board games like oware and draughts, made in Ghana for puzzle lovers everywhere.`,
  },
  {
    q: "Is SPUZL free?",
    a: `Yes. Every game is free to play, there is nothing to download and nothing to buy with money. There are no ads. You earn Sparks by playing and spend them in the Shop on ${SPARKS_BUY}, and nobody can pay to win.`,
  },
  {
    q: "Do I need an account to play?",
    a: "No. Tap Play now, tell us your birth month and year, and you play as a guest. To keep your progress on any phone, sign in later with a 6-digit email code or with Google.",
  },
  {
    q: "Can I play with friends?",
    a: [
      "Yes. Duel a friend live on the same puzzle, best of three.",
      `Open a Party room, share the code and race up to ${PARTY_MAX} players at once, on puzzles${facts.flags.scoreRaces ? " or on score games like Quickfire" : ""}.`,
      ...(facts.partyBoards.length ? [`A Party room can also start a live board game: ${partyBoardsText(facts.partyBoards)}.`] : []),
      ...(facts.flags.challenges ? ["Send a challenge link to any puzzle you cleared."] : []),
      ...(facts.bay.length ? [`In Board Bay, play ${list(facts.bay)} live or one move a day.`] : []),
      `Every Monday you also join a weekly league of up to ${LEAGUE_SIZE} players.`,
    ].join(" "),
  },
  ...(facts.flags.dailyFive
    ? [
        {
          q: "What is the Daily Five?",
          a: "Five quick games picked fresh every day, the same five for everyone. One go each, about 5 minutes in all, with points for every clear. Share your grid and see who beats it.",
        },
      ]
    : []),
  {
    q: "Is SPUZL safe for teens?",
    a: `${SAFETY.minAge} For players aged 13 to 15:`,
    points: SAFETY.teen,
  },
  {
    q: "How many games are on SPUZL?",
    a: `${games} games in ${worlds} worlds: ${names}. Every game can be played any time, as often as you like.`,
  },
  {
    q: "Can I play with a keyboard or a screen reader?",
    a: "Yes. Boards, pads and buttons work with the keyboard (arrow keys, Enter and Escape) and show where focus is. Boards name their cells for screen readers, there is a colour-pattern option for colour-blind players, and SPUZL follows your reduced motion setting.",
  },
  {
    q: "Does SPUZL work on phones and offline?",
    a: "Yes. SPUZL works in the browser on Android phones, iPhones, tablets and computers. Add it to your home screen and it opens like an app, even with no connection. A puzzle already on your screen can be finished offline, and the clear is sent when you are back online. Duels and Party need a connection.",
  },
];

/** "30 levels each in Gotcha and Dash" (lib/game/levels.ts POOL_LADDERS) */
const poolLevels = () => {
  const byCount = new Map<number, string[]>();
  for (const [id, n] of Object.entries(POOL_LADDERS)) byCount.set(n, [...(byCount.get(n) ?? []), GAME_BY_ID[id]?.name ?? id]);
  return list([...byCount].map(([n, gs]) => `${n} level${n === 1 ? "" : "s"}${gs.length > 1 ? " each" : ""} in ${list(gs)}`));
};

/**
 * What SPUZL offers, one line each (llms-full.txt "Features" and the app's structured data featureList), for the
 * switches and games in `facts` (lib/seo/facts.ts). FEATURES is the same with the defaults.
 */
export const featuresFor = (facts: SiteFacts = siteFacts()): string[] => {
  const f = facts.flags;
  const party = [
    `Party rooms: share a code and race up to ${PARTY_MAX} players on puzzles${f.scoreRaces ? " or score games" : ""}`,
    ...(facts.partyBoards.length ? [`or start a live board game (${partyBoardsText(facts.partyBoards)})`] : []),
  ].join(", ");
  const older = [
    ...(f.familyDraw ? ["Draw It with preset words for 16 and over"] : []),
    ...(f.adultParty ? ["Draw It and Two Truths party modes for 18 and over"] : []),
  ];
  const races = [
    ...(f.challenges ? ["Challenges: send a link to the exact puzzle you cleared and race your time"] : []),
    ...(facts.ghost.length ? [`Ghost Races in ${list(facts.ghost)}: race a friend's run`] : []),
  ];
  return [
    "Free play: every game any time, as often as you like, at Easy, Medium, Hard or Expert.",
    `Levels: endless ladders on the logic puzzles that get harder in waves, with a boss level every fifth; ${poolLevels()}.`,
    "Arcade: Gotcha, a trap platformer where every room tricks you once; Dash, an endless runner where you jump and duck; plus Echo, Flinch and Twins.",
    "Spuzdoku: number grids at 6 by 6 or 9 by 9, picked before each game.",
    ...(f.dailyFive ? ["Daily Five: five quick games a day, the same for everyone, with a shareable score grid."] : []),
    "A short practice round with free hints the first time you play a game.",
    "Streaks with Streak Freezes, quests, badges and levels.",
    "Duel: a live best-of-three race against a friend or a matched player.",
    `${party}${f.partyTv ? "; a big-screen TV view for parties" : ""}.`,
    ...(older.length ? [`Party games for older players: ${older.join("; ")}.`] : []),
    ...(races.length ? [`${races.join(". ")}.`] : []),
    ...(facts.bay.length
      ? [
          `Board Bay: ${list(facts.bay)} against a friend, live with a clock or one move a day, or against Spuzl, the computer.`,
          ...(facts.bay.includes(GAME_BY_ID.chess.name)
            ? ["Chess: drag and drop, premoves, a move list to look back through, and arrows on a computer."]
            : []),
        ]
      : []),
    `Weekly leagues of up to ${LEAGUE_SIZE} players, crews, friends and leaderboards.`,
    `Sparks earned by playing, spent in the Shop on ${SPARKS_BUY}. Nothing is sold for money.`,
    "Accessible: keyboard play, screen reader labels, colour patterns and reduced motion.",
    "Installable app (PWA) that works offline for puzzles already on screen.",
    "Made for phones, tablets and computers: boards grow to fill big screens, and every game has a full-screen button.",
    "Sound effects and music, each with its own switch.",
    "Notifications on Home: your weekly roundup, new games, friend requests and Board Games waiting on your move.",
    "Feedback form on the Contact page; download or delete your data in Settings.",
  ];
};
export const FEATURES: readonly string[] = featuresFor();

/** The site-wide FAQ with the catalogue count (static text). */
export const SITE_FAQ: QA[] = siteFaq();

/** "Puzzles, Words & Quiz, Arcade and Board Games" for a list of world names. */
export const worldNamesOf = (names: readonly string[]) => list([...names]);

/** Page titles and descriptions (titles under 60 characters, descriptions under 155). */
export const seoMeta = {
  landing: { title: aboutCopy.metaTitle, description: aboutCopy.metaDescription },
  /** /games, counting the games that are On (the page is rebuilt hourly and after a state change) */
  gamesFor: (n: number) => ({
    title: `All ${n} free online puzzle games | SPUZL`,
    description: `Every SPUZL game in one list: logic puzzles, sudoku, word games, trivia, arcade and board games like oware and ludo. All free in your browser.`,
  }),
  /** How to play, counting the games that are On */
  howToPlayFor: (n: number) => ({
    title: "How to play SPUZL: rules for every game",
    description: `The rules of all ${n} SPUZL games, plus how free play, hints, streaks and weekly leagues work. Free puzzle games in your browser.`,
  }),
  games: {
    title: `All ${GAME_COUNT} free online puzzle games | SPUZL`,
    description: `Every SPUZL game in one list: logic puzzles, sudoku, word games, trivia, arcade and board games like oware and ludo. All free in your browser.`,
  },
  library: {
    title: "All games: search and filter | SPUZL",
    description: `Search all ${GAME_COUNT} SPUZL games by name, world, length or mood. Quick games, calm puzzles and competitive games, free in your browser.`,
  },
  howToPlay: {
    title: "How to play SPUZL: rules for every game",
    description: `The rules of all ${GAME_COUNT} SPUZL games, plus how free play, hints, streaks and weekly leagues work. Free puzzle games in your browser.`,
  },
  fairPlay: {
    title: "Fair play on SPUZL: honest boards, kind games",
    description:
      "How SPUZL checks every clear on the server, keeps the leaderboards honest, and keeps the game friendly. Nobody can pay to win.",
  },
  privacy: {
    title: "Privacy policy | SPUZL",
    description:
      "What SPUZL collects, why, how long we keep it, and how to download or delete your data. No ads and no selling of your data.",
  },
  terms: {
    title: "Terms of use | SPUZL",
    description:
      "The rules for using SPUZL, the free puzzle games app: who can play, your account, playing fair and kind, and our content.",
  },
  contact: {
    title: "Contact SPUZL: help and support",
    description: "Send SPUZL feedback, report a bug, a puzzle that looks wrong or a player, or ask about your data.",
  },
  world: (name: string, tagline: string, n: number) => ({
    title: `${name}: ${n} free online games | SPUZL`,
    description: `${tagline}. Play ${n} free ${name} games on SPUZL in your browser, with endless fresh puzzles. No download, no sign-up.`,
  }),
} as const;

/** The game catalogue (/games) and the game pages (/games/<id>). */
export const gamesCopy = {
  nav: { home: "SPUZL home", games: "Games", how: "How to play", play: "Play", breadcrumb: "Breadcrumb", footer: "Footer", back: "Back" },
  indexTitle: "All SPUZL games",
  indexLede: `${GAME_COUNT} free games in ${WORLD_COUNT} worlds. Play in your browser, any time.`,
  /** The same, counting the games that are On (the /games page follows the Games page state). */
  indexLedeFor: (games: number, worlds: number) => `${games} free games in ${worlds} worlds. Play in your browser, any time.`,
  indexPoints: ["No download, no ads", "No sign-up needed", "1 to 3 minutes a game"],
  /** the world tabs on /games */
  worldsLabel: "Worlds",
  worldCount: (n: number) => (n === 1 ? "1 game" : `${n} games`),
  allGames: "All games",
  /** Under the game list on a world page */
  seeAll: "See all games",
  cta: (game: string) => `Play ${game} free`,
  ctaNote: "No sign-up. Play as a guest.",
  ctaTitle: (game: string) => `Ready for ${game}?`,
  /** foot of the game's link preview */
  ogFoot: "Free · no download · spuzl.wisdomska.site",
  ruleTitle: "The rule",
  howTitle: (game: string) => `How to play ${game}`,
  howSteps: (g: GameMeta) => [
    `Open ${g.name} on SPUZL in any browser. No download.`,
    ...(BOT_FREE_PLAY.includes(g.id) ? [] : ["First time? A short practice round with free hints shows you how."]),
    g.rule,
    controlsOf(g),
    ...(g.engine === "grid" ? [`Stuck? ${HINTS_LINE}`] : []),
    scoringOf(g),
  ],
  factsTitle: "Quick facts",
  facts: {
    world: "World",
    time: "Typical time",
    timeValue: (label: string) => (label.startsWith("Under") ? label : `About ${label}`),
    scoring: "Scoring",
    levels: "Levels",
    levelsPool: (n: number) => `${n} levels, unlocked one at a time`,
    levelsEndless: "Endless, harder in waves, a boss level every fifth",
    difficulty: "Difficulty",
    difficultyValue: "Easy, Medium, Hard or Expert in free play",
    price: "Price",
    priceValue: "Free",
    plays: "Plays on",
    playsValue: "Any web browser: phone, tablet or computer",
  },
  modesTitle: "Ways to play",
  modes: {
    free: (g: GameMeta) =>
      g.id === "ludo" ? "Free play: a full game of Ludo against Spuzl." : "Free play: play any time, as often as you like.",
    levelsPool: (n: number) => `Levels: ${n} hand-picked levels that unlock one at a time.`,
    levelsEndless: "Levels: an endless ladder that gets harder in waves, with a boss level every fifth level.",
    duel: "Duel: race a friend live on the same puzzle, best of three.",
    party: `Party: open a room, share the code and race up to ${PARTY_MAX} players at once.`,
    /** a score game in a Party (party.scoreRaces) */
    scoreParty: `Party: open a room, share the code and race up to ${PARTY_MAX} players on the same round. Most points wins.`,
    /** a Ghost Race track (lib/multiplayer/games GHOST_TRACKS) */
    ghost: "Ghost Race: race a friend's run on the same track, shown as a ghost beside you.",
    bay: "Challenge a friend: play a full game live, or take turns with up to a day per move.",
    /** a board game a Party room can open for `players` ("2 players", "2 to 4 players") */
    partyBoard: (g: GameMeta, players: string) => `Party: with ${players} in a Party room, the host can start a live game of ${g.name}.`,
    bot: "Play Spuzl: a full casual game against the computer at Easy, Medium or Hard.",
  },
  faqTitle: (game: string) => `${game} questions`,
  faq: {
    free: (g: GameMeta) => ({
      q: `Is ${g.name} free to play?`,
      a: `Yes. ${g.name} is free on SPUZL, with no download and no ads. Nobody can pay to win.`,
    }),
    time: (g: GameMeta, label: string) => ({
      q: `How long does a game of ${g.name} take?`,
      a: `${label.startsWith("Under") ? label : `About ${label}`} for most players. Free play never runs out, so you can play again straight away.`,
    }),
    account: (g: GameMeta) => ({
      q: `Do I need an account to play ${g.name}?`,
      a: "No. Tap Play, give your birth month and year, and you play as a guest. Sign in later with an email code or Google to keep your progress on any phone.",
    }),
    levelsPool: (g: GameMeta, n: number) => ({
      q: `How many levels does ${g.name} have?`,
      a: `${n} hand-picked levels. Each one unlocks when you clear the one before, and you can replay any level you have cleared.`,
    }),
    levelsEndless: (g: GameMeta) => ({
      q: `How many levels does ${g.name} have?`,
      a: "The levels never run out. They get harder in waves of five, and every fifth level is a tougher boss level. Each level is the same board for everyone.",
    }),
    friendsRace: (g: GameMeta) => ({
      q: `Can I play ${g.name} with friends?`,
      a: `Yes. Duel a friend live on the same ${g.name} puzzle, best of three, or open a Party room and race up to ${PARTY_MAX} players at once.`,
    }),
    friendsParty: (g: GameMeta) => ({
      q: `Can I play ${g.name} with friends?`,
      a: `Yes. Open a Party room, share the code and race up to ${PARTY_MAX} players on the same ${g.name} round. The most points wins.`,
    }),
    friendsGhost: (g: GameMeta) => ({
      q: `Can I play ${g.name} with friends?`,
      a: `Yes. Clear a run and send it: your friend races your ${g.name} run, shown as a ghost beside them.`,
    }),
    friendsBay: (g: GameMeta) => ({
      q: `Can I play ${g.name} against a friend?`,
      a: `Yes. Challenge a friend to a full game of ${g.name}, live or one move at a time. You can also play Spuzl, the computer, at Easy, Medium or Hard.`,
    }),
    phone: (g: GameMeta) => ({
      q: `Can I play ${g.name} on my phone?`,
      a: `Yes. ${g.name} runs in the browser on Android phones, iPhones, tablets and computers. Add SPUZL to your home screen and it opens like an app.`,
    }),
  },
  moreTitle: (world: string) => `More ${world} games`,
  photosensitive: PHOTOSENSITIVE,
  worldsLink: (world: string) => `All ${world} games`,
} as const;

/** How to play: the FAQ and the link from each game to its page. */
export const howToPlaySeoCopy = {
  crumb: "How to play",
  faqTitle: "Frequently Asked",
  more: (game: string) => `All about ${game}`,
} as const;

/** The visitor landing page's extra sections (catalogue and FAQ). */
export const landingSeoCopy = {
  catalogueTitle: `All ${GAME_COUNT} games, one tap away.`,
  catalogueTitleFor: (n: number) => `All ${n} games, one tap away.`,
  catalogueMore: "See every game",
  faqEyebrow: "Questions",
  faqTitle: "Frequently Asked.",
} as const;

/** Public world pages (visitors and crawlers). */
export const worldSeoCopy = {
  /** "Logic grids, paths and sliding jams. 15 free games." (the H1 names the world) */
  lede: (tagline: string, n: number) => `${tagline}. ${n === 1 ? "1 free game" : `${n} free games`}.`,
  gamesTitle: (name: string) => `${name} games`,
  otherWorlds: "Other worlds",
  play: "Play now",
} as const;

/** llms.txt summary line (the blockquote), counting the games that are On (llms.txt follows the Games page state). */
export const llmsSummaryFor = (games: number, worlds: number, names: string) =>
  `SPUZL is a free puzzle games web app (PWA) with ${games} short games in ${worlds} worlds (${names}): logic grids, sudoku, word games, trivia, arcade runs and board games like oware, draughts and ludo. Play in any browser as a guest, duel friends, race in Party rooms and climb weekly leagues. Made in Ghana, for players aged 13 and over.`;
/** The same with the catalogue count. */
export const llmsSummary = `SPUZL is a free puzzle games web app (PWA) with ${GAME_COUNT} short games in ${WORLD_COUNT} worlds (${worldNames}): logic grids, sudoku, word games, trivia, arcade runs and board games like oware, draughts and ludo. Play in any browser as a guest, duel friends, race in Party rooms and climb weekly leagues. Made in Ghana, for players aged 13 and over.`;

/** The site's default link preview (app/opengraph-image.tsx). */
export const siteOgCopy = {
  alt: "SPUZL: free puzzle games in your browser",
  title: "Tiny puzzles. Big brain energy.",
  line: `${GAME_COUNT} free puzzle, word, arcade and board games. Play in your browser and duel your friends.`,
  foot: "Free · no download · spuzl.wisdomska.site",
} as const;
