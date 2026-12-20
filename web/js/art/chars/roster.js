// The cast: 3 player avatars, 36 regular opponents, 3 bosses, 1 megaboss.
//
// Regulars are produced by a parametric generator: each entry pins the
// traits that define the persona (outfit, hair, props ...) and a seeded
// RNG fills in the rest (face shape, nose, eyes, brows ...), so every
// opponent looks distinct but stays the same on every run.

import { rng, hashString } from './util.js';
import { quotesFor, BOSS_QUOTES } from './quotes.js';

export const SKIN = ['#f7dfcc', '#efcbb0', '#e3b593', '#d5a07b', '#c68c62', '#b2774e', '#9a613d', '#7e4c2f', '#633924', '#4b2b1b'];
export const HAIR = {
  black: '#1b1311', dark: '#352015', brown: '#5b3820', chestnut: '#86522c', auburn: '#7d321a', red: '#a8431d',
  blonde: '#c99d5c', platinum: '#e8dcc2', grey: '#8e8a86', white: '#ece9e4', blueblack: '#151a26', pink: '#d0508f',
};
export const EYES = { brown: '#5a3416', dark: '#36200f', hazel: '#7d6a2a', green: '#4c7d3c', blue: '#3c6ea8', grey: '#6a7884', amber: '#a66b1c' };

const FACES = ['oval', 'round', 'square', 'long', 'heart', 'diamond'];
const NOSES = ['straight', 'button', 'roman', 'wide', 'aquiline'];
const EYE_TYPES = ['almond', 'round', 'hooded', 'narrow', 'down'];

/** Fill in every trait not given explicitly, deterministically from the id. */
export function generateTraits(id, base) {
  const R = rng(hashString(id));
  const pick = (a) => a[Math.floor(R() * a.length)];
  const fem = !!base.fem;
  const t = {
    seed: hashString(id) % 100000,
    face: pick(FACES), jaw: fem ? 0.9 + R() * 0.1 : 1 + R() * 0.12,
    nose: pick(NOSES), noseW: 0.9 + R() * 0.3,
    eyes: pick(EYE_TYPES), eyeColor: pick([EYES.brown, EYES.brown, EYES.dark, EYES.hazel, EYES.green, EYES.amber]),
    eyeGap: 22 + R() * 2.5,
    skin: pick(SKIN),
    lashes: fem, lipFull: fem ? 1.15 + R() * 0.25 : 0.9 + R() * 0.2, mouthW: 0.92 + R() * 0.18,
    brow: fem ? 0.75 + R() * 0.2 : 1.05 + R() * 0.4, arch: fem ? 3 : 1.5,
    blush: fem ? 0.4 : 0.22,
    build: fem ? pick(['slim', 'curvy']) : pick(['average', 'broad', 'slim', 'heavy']),
    age: 0.2, hair: 'short', hairColor: HAIR.dark, facial: 'none', eyewear: 'none', hat: 'none',
    outfit: 'guayabera', outfitColor: '#f3ede0', pattern: 'plain', acc: [], prop: 'none',
    ...base,
  };
  if (!base.acc) t.acc = [];
  return t;
}

const L = (en, sv) => ({ en, sv });

// Level bands → venues:
//   1–5 florida_garden (Seaside Garden party) · 6–10 latino_cafe (Corner Café)
//   11–15 living_room · 16–20 game_room · 21–25 havana_garden (Courtyard Garden)
//   26–30 pub (The Crooked Pip) · 31–35 club (Night Club) · 36–40 big_city_night (Penthouse Rooftop)

// [id, level, name, title, bio, scene, archetype, catchphrase[en, sv], colour, traits]
const REGULARS = [
  // ---- 1–5 · Seaside Garden party ------------------------------------------------
  ['kevin', 1, 'Kevin "Beginner\'s Luck" Pratt', L('The Lucky Rookie', 'Den turliga nybörjaren'),
    L('Learned backgammon yesterday from a YouTube video at double speed. Somehow keeps rolling exactly what he needs.', 'Lärde sig backgammon i går från en YouTube-video på dubbel hastighet. Slår ändå alltid precis det han behöver.'),
    'florida_garden', 'gentle', ['Wait, which way do the checkers go again?', 'Vänta, åt vilket håll går brickorna nu igen?'], '#ff9f1c',
    { skin: SKIN[0], hair: 'curly', hairColor: HAIR.red, freckles: true, outfit: 'tshirt', outfitColor: '#3aa0e8', print: '#ffd166', printInk: '#1d3a5a', age: 0, build: 'slim', face: 'round', nose: 'button', eyes: 'round', eyeColor: EYES.blue }],
  ['barbara', 2, 'Barbara Bunting', L('The Garden-Party Hostess', 'Trädgårdsfestens värdinna'),
    L('Has hosted the seaside garden party for thirty summers. Serves cucumber sandwiches with one hand and gammons with the other.', 'Har stått värd för trädgårdsfesten vid havet i trettio somrar. Serverar gurksmörgåsar med ena handen och gammon med den andra.'),
    'florida_garden', 'posh', ['More Pimm\'s, darling? You\'ll need it.', 'Lite mer Pimm\'s, kära du? Du kommer att behöva det.'], '#e75480',
    { fem: true, skin: SKIN[1], age: 0.65, hair: 'bob', hairColor: HAIR.platinum, hat: 'wide', hatColor: '#f6e6c8', hatBand: '#e75480', hatFeather: '#e75480', outfit: 'dress', outfitColor: '#fdf3f6', pattern: 'floral', patternColor: '#e75480', patternColor2: '#7fbf6a', acc: ['pearls', 'earrings'], prop: 'cocktail', drink: '#ffb26b', lips: '#c2416a', build: 'curvy', eyeColor: EYES.blue, face: 'oval' }],
  ['trevor', 3, 'Trevor Tanline', L('The Sunburnt Tourist', 'Den solbrända turisten'),
    L('Fell asleep on a sun lounger in 1998 and has been lobster-red ever since. Plays every game like he\'s on an all-inclusive.', 'Somnade i en solstol 1998 och har varit hummerröd sedan dess. Spelar varje parti som om han var på all inclusive.'),
    'florida_garden', 'chatty', ['Is it boxcars o\'clock yet?', 'Är det dags för dubbelsexor än?'], '#ff6b4a',
    { skin: '#f2b49a', blush: 0.9, age: 0.45, hair: 'balding', hairColor: HAIR.blonde, eyewear: 'sunglasses', frameColor: '#ff5a36', outfit: 'hawaiian', outfitColor: '#2ab3c9', pattern: 'palms', patternColor: '#fff3c4', patternColor2: '#ff7f50', prop: 'cocktail', drink: '#ff9fb2', acc: ['watch'], build: 'heavy', face: 'round', hairyArms: true }],
  ['jazzy', 4, 'Jazmine "Jazzy" Vlogg', L('The Wannabe Influencer', 'Influencer-wannabe'),
    L('Forty-three followers and counting. Live-streams every move, mostly the selfies between them.', 'Fyrtiotre följare och fler blir det. Livestreamar varje drag – mest selfiesarna mellan dem.'),
    'florida_garden', 'influencer', ['Smash that like button, then smash your blots!', 'Tryck på gilla – och sen på dina blottor!'], '#ff4fd8',
    { fem: true, skin: SKIN[5], age: 0, hair: 'ponytail', hairColor: HAIR.pink, accent: '#ffd23f', eyewear: 'sunglasses', frameColor: '#ffffff', outfit: 'tank', outfitColor: '#7c4dff', acc: ['earrings', 'bangles', 'chain'], lips: '#e0408a', gloss: true, eyeshadow: '#c77dff', build: 'slim', face: 'heart', eyes: 'almond', eyeColor: EYES.amber }],
  ['reginald', 5, 'Reginald Pemberton-Smythe', L('The Croquet Snob', 'Krocketsnobben'),
    L('Old money, older blazer. Considers losing a gammon "frightfully common" and dying of embarrassment a respectable alternative.', 'Gamla pengar, ännu äldre kavaj. Anser att förlora en gammon är "fruktansvärt vulgärt" och att dö av skam är ett respektabelt alternativ.'),
    'florida_garden', 'posh', ['I say, are those plastic checkers?', 'Hörru, är det där plastbrickor?'], '#2e5e4e',
    { skin: SKIN[0], age: 0.75, hair: 'slick', hairColor: HAIR.grey, facial: 'handlebar', eyewear: 'reading', hat: 'panama', hatColor: '#efe2c0', hatBand: '#2e5e4e', outfit: 'suit', outfitColor: '#f3ecd8', pattern: 'stripes', patternColor: '#2e5e4e', outfitColor2: '#ffffff', neck: 'bowtie', tieColor: '#8b1e2b', pocketSquare: '#d4a017', acc: ['watchchain', 'cufflinks'], build: 'slim', face: 'long', nose: 'aquiline', eyes: 'hooded', eyeColor: EYES.grey }],

  // ---- 6–9 · Corner Café -----------------------------------------------------------
  ['gus', 6, 'Gus Grumbleton', L('The Regular Who Never Leaves', 'Stamgästen som aldrig går hem'),
    L('Has occupied the corner table since the café opened. Orders one coffee a day and complains about it for eight hours.', 'Har ockuperat hörnbordet sedan kaféet öppnade. Beställer en kaffe om dagen och klagar på den i åtta timmar.'),
    'latino_cafe', 'grumpy', ['That\'s my chair. And that\'s my win.', 'Det där är min stol. Och det där är min vinst.'], '#8d6e63',
    { skin: SKIN[2], age: 0.9, hair: 'flattop', hairColor: HAIR.white, facial: 'stubble', eyewear: 'reading', frameColor: '#5a3a1a', outfit: 'vest', outfitColor: '#7b6a4e', pattern: 'check', patternColor: '#5a4a32', outfitColor2: '#e9e2d0', prop: 'coffee', build: 'heavy', face: 'square', eyes: 'hooded', hairyArms: true }],
  ['chantal', 7, 'Chantal Beaumont', L('The Bored Barista', 'Den uttråkade baristan'),
    L('Studied philosophy, now steams milk. Plays backgammon on her break with the weary contempt of a true existentialist.', 'Pluggade filosofi, skummar nu mjölk. Spelar backgammon på rasten med en sann existentialists trötta förakt.'),
    'latino_cafe', 'grumpy', ['Your move is as bitter as your espresso.', 'Ditt drag är lika beskt som din espresso.'], '#2b2b3a',
    { fem: true, skin: SKIN[3], age: 0.15, hair: 'bob', hairColor: HAIR.blueblack, hat: 'beret', hatColor: '#1d1d24', outfit: 'tshirt', outfitColor: '#f4f1ea', pattern: 'stripes', patternColor: '#1d2a4a', acc: ['studs'], prop: 'coffee', lips: '#7a1d3a', eyeshadow: '#3a3a4a', build: 'slim', face: 'diamond', eyes: 'narrow', eyeColor: EYES.grey, mole: true }],
  ['dmitri', 8, 'Dmitri "Two Sugars" Volkov', L('The Chess Defector', 'Schackavhopparen'),
    L('A former chess master who switched to backgammon so he could finally blame the dice. Stirs his tea exactly thirty-two times.', 'En före detta schackmästare som bytte till backgammon för att äntligen kunna skylla på tärningarna. Rör om i teet exakt trettiotvå gånger.'),
    'latino_cafe', 'sore', ['In chess, this would not happen.', 'I schack hade det här aldrig hänt.'], '#5d4037',
    { skin: SKIN[1], age: 0.6, hair: 'short', hairColor: HAIR.grey, facial: 'beard', eyewear: 'glasses', frameColor: '#2a2a2a', hat: 'flatcap', hatColor: '#4a4038', outfit: 'suit', outfitColor: '#5a4b3c', pattern: 'check', patternColor: '#463a2e', outfitColor2: '#e8e1d0', neck: 'tie', tieColor: '#2d4a2d', prop: 'coffee', build: 'average', face: 'long', eyes: 'hooded', eyeColor: EYES.blue }],
  ['priya', 9, 'Priya Quill', L('The Know-It-All Freelancer', 'Den allvetande frilansaren'),
    L('Has a laptop, a podcast and an opinion about your opening moves. Bills by the hour for unsolicited advice.', 'Har en laptop, en podd och en åsikt om dina öppningsdrag. Fakturerar per timme för oombedda råd.'),
    'latino_cafe', 'chatty', ['Actually, statistically speaking...', 'Faktiskt, rent statistiskt sett...'], '#00a884',
    { fem: true, skin: SKIN[6], age: 0.25, hair: 'braids', hairColor: HAIR.black, accent: '#00a884', eyewear: 'glasses', frameColor: '#c2185b', outfit: 'blouse', outfitColor: '#ffd166', acc: ['earrings', 'bangles', 'watch'], lips: '#9a2a4a', build: 'slim', face: 'oval', eyes: 'almond', eyeColor: EYES.dark }],

  // ---- 11–15 · Living Room ----------------------------------------------------------
  ['nana', 11, 'Nana Gwen', L('The Sweet Little Granny', 'Den söta lilla mormorn'),
    L('Knits you a scarf, bakes you a pie and then gammons you without blinking. Keeps the doubling cube in her handbag "for luck".', 'Stickar en halsduk åt dig, bakar en paj och gammonar dig sedan utan att blinka. Har dubblingskuben i handväskan "för turs skull".'),
    'living_room', 'gentle', ['Oh dear, did I hit you again, poppet?', 'Oj då, slog jag ut dig igen, gullet?'], '#b39ddb',
    { fem: true, skin: SKIN[0], age: 0.95, hair: 'bun', hairColor: HAIR.white, eyewear: 'glasses', frameColor: '#8e6ac8', outfit: 'blouse', outfitColor: '#c5b3e6', pattern: 'floral', patternColor: '#ffffff', patternColor2: '#f8bbd0', acc: ['pearls', 'studs'], prop: 'fan', fanA: '#8e6ac8', fanB: '#f3e5f5', build: 'curvy', face: 'round', eyes: 'down', eyeColor: EYES.blue }],
  ['dwayne', 12, 'Dwayne "Couch" Potts', L('The Couch Potato', 'Soffpotatisen'),
    L('Hasn\'t left the sofa since the remote went missing. Moves his checkers about as fast as he moves himself.', 'Har inte lämnat soffan sedan fjärrkontrollen försvann. Flyttar brickorna ungefär lika snabbt som han flyttar sig själv.'),
    'living_room', 'sore', ['Can you move my checkers for me? I\'m comfy.', 'Kan du flytta mina brickor åt mig? Jag ligger så skönt.'], '#4caf50',
    { skin: SKIN[7], age: 0.35, hair: 'buzz', hairColor: HAIR.black, facial: 'stubble', outfit: 'tracksuit', outfitColor: '#3b7d3a', outfitColor2: '#f4f1ea', undershirt: '#ffcf33', prop: 'cocktail', drink: '#7a3a1a', build: 'heavy', face: 'round', nose: 'wide' }],
  ['brenda', 13, 'Aunt Brenda', L('The Rules Lawyer', 'Regelparagrafryttaren'),
    L('Carries a laminated rulebook and a whistle. Has never once lost an argument, only the occasional game.', 'Bär på en laminerad regelbok och en visselpipa. Har aldrig förlorat en diskussion, bara ett och annat parti.'),
    'living_room', 'sore', ['Page forty-two, subsection B. Look it up.', 'Sidan fyrtiotvå, paragraf B. Slå upp det.'], '#e53935',
    { fem: true, skin: SKIN[4], age: 0.55, hair: 'short', hairColor: HAIR.auburn, eyewear: 'reading', frameColor: '#b71c1c', outfit: 'polo', outfitColor: '#e53935', acc: ['studs', 'watch', 'cross'], lips: '#a03040', build: 'curvy', face: 'square', eyes: 'narrow', eyeColor: EYES.hazel }],
  ['ray', 14, 'Uncle Ray', L('The Christmas Sore Loser', 'Julens dåliga förlorare'),
    L('Flips the board every Boxing Day since 1987. Insists the dice are "Swedish and therefore biased".', 'Har vält brädet varje annandag jul sedan 1987. Hävdar att tärningarna är "svenska och därför partiska".'),
    'living_room', 'sore', ['Best of three. No, best of five!', 'Bäst av tre. Nej, bäst av fem!'], '#c62828',
    { skin: SKIN[2], age: 0.6, hair: 'balding', hairColor: HAIR.chestnut, facial: 'moustache', outfit: 'tshirt', outfitColor: '#b71c1c', pattern: 'check', patternColor: '#1b5e20', build: 'heavy', face: 'round', nose: 'roman', eyes: 'round', hairyArms: true, acc: ['watch'] }],
  ['tobias', 15, 'Tobias Finch', L('The Teenage Genius', 'Tonårsgeniet'),
    L('Sixteen, sarcastic and convinced he invented a "perfect algorithm". Mostly it\'s just rolling his eyes very fast.', 'Sexton år, sarkastisk och övertygad om att han uppfunnit en "perfekt algoritm". Mest handlar det om att himla med ögonen väldigt snabbt.'),
    'living_room', 'braggart', ['Ugh. This is literally so easy.', 'Asså. Det här är bokstavligen så lätt.'], '#3f51b5',
    { skin: SKIN[8], age: 0, hair: 'afro', hairColor: HAIR.black, eyewear: 'glasses', frameColor: '#111111', outfit: 'tshirt', outfitColor: '#283593', print: '#ff7043', printInk: '#fff3e0', build: 'slim', face: 'long', eyes: 'almond', eyeColor: EYES.dark, acc: ['studs'] }],

  // ---- 16–19 · Game Room ------------------------------------------------------------
  ['vinnie', 16, 'Vinnie "the Count" Moretti', L('The Pip Counter', 'Prickräknaren'),
    L('Can count pips, cards and your loose change at the same time. Toothpick never moves; neither does his poker face.', 'Kan räkna prickar, kort och din växel på samma gång. Tandpetaren rör sig aldrig, inte pokeransiktet heller.'),
    'game_room', 'hustler', ['One-sixty-seven to one-forty. You\'re cooked.', 'Hundrasextiosju mot hundrafyrtio. Du är rökt.'], '#455a64',
    { skin: SKIN[3], age: 0.45, hair: 'slick', hairColor: HAIR.black, facial: 'pencil', outfit: 'vest', outfitColor: '#263238', pattern: 'pinstripe', patternColor: '#78909c', outfitColor2: '#eceff1', neck: 'tie', tieColor: '#b71c1c', prop: 'toothpick', acc: ['rings', 'watch', 'suspenders'], build: 'slim', eyes: 'narrow', eyeColor: EYES.dark, face: 'diamond' }],
  ['ruby', 17, 'Ruby Rollins', L('The Arcade Champion', 'Arkadmästarinnan'),
    L('Holds the high score on every machine in the game room. Treats the backgammon board like a boss level with bad graphics.', 'Har rekordet på varenda maskin i spelrummet. Behandlar backgammonbrädet som en bossnivå med dålig grafik.'),
    'game_room', 'braggart', ['Insert coin to continue... losing.', 'Stoppa i ett mynt för att fortsätta... förlora.'], '#ff1744',
    { fem: true, skin: SKIN[2], age: 0.1, hair: 'pompadour', hairColor: HAIR.red, outfit: 'tank', outfitColor: '#111111', acc: ['studs', 'bangles', 'chain'], lips: '#d50032', eyeshadow: '#ff1744', build: 'slim', face: 'heart', eyes: 'almond', eyeColor: EYES.green, freckles: true }],
  ['otto', 18, 'Otto Kramer', L('The Retired Accountant', 'Den pensionerade revisorn'),
    L('Forty years of balancing ledgers. Records every roll in a little notebook and will audit you afterwards.', 'Fyrtio år av bokföring. Antecknar varje slag i ett litet block och reviderar dig efteråt.'),
    'game_room', 'oldtimer', ['The numbers never lie. You do.', 'Siffrorna ljuger aldrig. Det gör du.'], '#607d8b',
    { skin: SKIN[1], age: 0.85, hair: 'balding', hairColor: HAIR.white, facial: 'soulpatch', eyewear: 'reading', frameColor: '#8a6a2a', outfit: 'suit', outfitColor: '#6d7a80', outfitColor2: '#ffffff', neck: 'tie', tieColor: '#283593', acc: ['watchchain', 'cufflinks'], build: 'slim', face: 'long', nose: 'straight', eyes: 'hooded', eyeColor: EYES.grey }],
  ['shanice', 19, 'Shanice "Snake Eyes" Brooks', L('The Pool Shark', 'Biljardhajen'),
    L('Plays pool by night and backgammon by midnight. Rolls snake eyes on purpose, somehow, and smiles while she does it.', 'Spelar biljard på kvällen och backgammon vid midnatt. Slår ormögon med flit, på något sätt, och ler medan hon gör det.'),
    'game_room', 'hustler', ['Snake eyes. Just like I called it.', 'Ormögon. Precis som jag sa.'], '#00bfa5',
    { fem: true, skin: SKIN[8], age: 0.3, hair: 'afro', hairColor: HAIR.black, outfit: 'vest', outfitColor: '#004d40', outfitColor2: '#f5f5f5', neck: 'bowtie', tieColor: '#00bfa5', acc: ['earrings', 'rings', 'chain'], lips: '#7a1d3a', gloss: true, eyeshadow: '#00897b', build: 'curvy', face: 'oval', eyes: 'almond', eyeColor: EYES.amber }],

  // ---- 21–25 · Courtyard Garden --------------------------------------------------------
  ['pierre', 21, 'Pierre Lafleur', L('The Pompous Sommelier', 'Den högfärdige sommelieren'),
    L('Can identify a vintage by smell and a blot by sneer. Swirls his wine glass before every move, very, very slowly.', 'Kan avgöra en årgång på doften och en blotta på hånleendet. Snurrar vinglaset före varje drag, väldigt, väldigt långsamt.'),
    'havana_garden', 'posh', ['Your opening has... notes of desperation.', 'Din öppning har... toner av desperation.'], '#7b1f3a',
    { skin: SKIN[1], age: 0.5, hair: 'pompadour', hairColor: HAIR.dark, facial: 'pencil', outfit: 'vest', outfitColor: '#5a1a2a', outfitColor2: '#fbf8f2', neck: 'bowtie', tieColor: '#111111', prop: 'cocktail', drink: '#7b1f3a', acc: ['cufflinks'], build: 'slim', face: 'long', nose: 'aquiline', eyes: 'hooded', eyeColor: EYES.hazel }],
  ['rosa', 22, 'Mamma Rosa Bellini', L('The Nonna Who Feeds You', 'Nonnan som matar dig'),
    L('Will not start a game until you\'ve had three helpings. Plays slowly so you\'re too full to think.', 'Börjar inte spela förrän du ätit tre portioner. Spelar långsamt så att du är för mätt för att tänka.'),
    'havana_garden', 'chatty', ['Mangia! Then we play. Then you lose.', 'Mangia! Sen spelar vi. Sen förlorar du.'], '#d84315',
    { fem: true, skin: SKIN[3], age: 0.8, hair: 'bun', hairColor: HAIR.grey, outfit: 'dress', outfitColor: '#1b1b1b', pattern: 'dots', patternColor: '#f6e7d0', acc: ['cross', 'earrings', 'scarf'], outfitColor2: '#c62828', build: 'curvy', face: 'round', eyes: 'round', eyeColor: EYES.dark, mole: true, lips: '#a0353c' }],
  ['skip', 23, 'Skip Hendricks', L('The Retired Golf Pro', 'Det pensionerade golfproffset'),
    L('Says "fore!" before hitting a blot. Has a tan so deep it has its own postcode and a handicap he lies about.', 'Ropar "fore!" innan han slår ut en blotta. Har en solbränna så djup att den har eget postnummer, och ett handicap han ljuger om.'),
    'havana_garden', 'braggart', ['Hole in one. Checker on the bar.', 'Hole in one. Bricka på baren.'], '#fbc02d',
    { skin: SKIN[5], age: 0.7, hair: 'short', hairColor: HAIR.white, eyewear: 'aviators', hat: 'panama', hatColor: '#f8f1dc', hatBand: '#1565c0', outfit: 'polo', outfitColor: '#fdd835', pattern: 'check', patternColor: '#1565c0', acc: ['watch'], build: 'average', face: 'square', eyes: 'narrow', goldTooth: true }],
  ['luna', 24, 'Luna Starling', L('The Crystal Healer', 'Kristallhealern'),
    L('Charges her dice under the full moon and reads your aura before every move. Your aura, she says, is mostly "blot-coloured".', 'Laddar tärningarna under fullmånen och läser din aura före varje drag. Din aura, säger hon, är mest "blottfärgad".'),
    'havana_garden', 'mystic', ['Mercury is in retrograde. Your checkers are doomed.', 'Merkurius går baklänges. Dina brickor är dömda.'], '#9c27b0',
    { fem: true, skin: SKIN[2], age: 0.3, hair: 'long', hairColor: '#8d5a9e', hat: 'bandana', hatColor: '#4a148c', outfit: 'dress', outfitColor: '#2e1a47', pattern: 'floral', patternColor: '#e1bee7', patternColor2: '#ffd54f', acc: ['earrings', 'bangles', 'rings', 'chain'], eyeshadow: '#7b1fa2', lips: '#6a1b4a', build: 'slim', face: 'heart', eyes: 'almond', eyeColor: EYES.green }],
  ['hank', 25, 'Hank Bristow', L('The Grumpy Neighbour', 'Den sure grannen'),
    L('Complained about the noise, then about the music, then sat down to play just to complain about the dice.', 'Klagade på ljudet, sen på musiken, och satte sig sen för att spela bara för att kunna klaga på tärningarna.'),
    'havana_garden', 'grumpy', ['Keep it down. And get off my point.', 'Sänk volymen. Och kliv av min spets.'], '#6d4c41',
    { skin: SKIN[0], age: 0.8, hair: 'buzz', hairColor: HAIR.grey, facial: 'chinstrap', outfit: 'polo', outfitColor: '#8d8070', acc: ['watch'], build: 'broad', face: 'square', eyes: 'narrow', eyeColor: EYES.grey, jaw: 1.14, brow: 1.45, hairyArms: true }],

  // ---- 26–29 · The Crooked Pip Pub -------------------------------------------------------
  ['paddy', 26, 'Paddy Malone', L('The Pub Bore', 'Krogens pratkvarn'),
    L('Has a story for every roll and they\'re all about the time he nearly beat a world champion in 1994. He didn\'t.', 'Har en historia för varje slag, och alla handlar om när han nästan slog en världsmästare 1994. Det gjorde han inte.'),
    'pub', 'chatty', ['Did I ever tell you about ninety-four?', 'Har jag berättat om nittiofyra?'], '#2e7d32',
    { skin: SKIN[0], age: 0.6, hair: 'short', hairColor: HAIR.red, facial: 'beard', hat: 'flatcap', hatColor: '#4a5a3a', outfit: 'vest', outfitColor: '#2e5a32', pattern: 'check', patternColor: '#1e3a20', outfitColor2: '#f1ece0', acc: ['suspenders'], build: 'heavy', eyeColor: EYES.blue, freckles: true, face: 'round', hairyArms: true }],
  ['gloria', 27, 'Gloria "Bullseye" Grimes', L('The Darts Hustler', 'Dartbluffaren'),
    L('Pretends she\'s never played before, then takes your wallet and your dignity. Never misses a bullseye or a shot at a blot.', 'Låtsas att hon aldrig spelat förut, och tar sedan både plånboken och värdigheten. Missar aldrig en bullseye eller en blotta.'),
    'pub', 'hustler', ['Beginner, me? Oh, absolutely.', 'Nybörjare, jag? Absolut, helt säkert.'], '#00897b',
    { fem: true, skin: SKIN[4], age: 0.4, hair: 'ponytail', hairColor: HAIR.blonde, accent: '#00897b', outfit: 'polo', outfitColor: '#00897b', pattern: 'stripes', patternColor: '#004d40', acc: ['studs', 'rings', 'watch'], build: 'slim', eyes: 'narrow', eyeColor: EYES.grey, mole: true, lips: '#a04050', face: 'diamond' }],
  ['nigel', 28, 'Nigel Twigg', L('The Quiz-Night Champion', 'Frågesportsmästaren'),
    L('Knows the capital of every country and the equity of every position. Will tell you both, loudly, whether you asked or not.', 'Kan huvudstaden i varje land och värdet av varje position. Berättar båda, högt, oavsett om du frågat eller inte.'),
    'pub', 'braggart', ['Fun fact: you\'re about to lose.', 'Kul fakta: du är på väg att förlora.'], '#5c6bc0',
    { skin: SKIN[1], age: 0.35, hair: 'curly', hairColor: HAIR.brown, eyewear: 'glasses', frameColor: '#3a2a1a', outfit: 'polo', outfitColor: '#9fa8da', neck: 'none', build: 'slim', face: 'long', nose: 'straight', eyes: 'round', eyeColor: EYES.hazel, facial: 'soulpatch' }],
  ['sue', 29, 'Big Sue', L('The Landlady', 'Krogvärdinnan'),
    L('Runs The Crooked Pip with an iron fist and a heart of gold. Throws out cheats, sore losers and anyone who touches her dice.', 'Styr The Crooked Pip med järnhand och hjärta av guld. Kastar ut fuskare, dåliga förlorare och alla som rör hennes tärningar.'),
    'pub', 'grumpy', ['My pub, my board, my rules, love.', 'Min krog, mitt bräde, mina regler, raring.'], '#ad1457',
    { fem: true, skin: SKIN[6], age: 0.6, hair: 'curly', hairColor: HAIR.auburn, outfit: 'blouse', outfitColor: '#ad1457', acc: ['earrings', 'rings', 'bangles', 'chain'], lips: '#8e1a3a', eyeshadow: '#6a2a4a', build: 'curvy', face: 'round', eyes: 'hooded', eyeColor: EYES.dark, brow: 1.1 }],

  // ---- 31–35 · Night Club ------------------------------------------------------------
  ['marco', 31, 'Marco "Bottle Service" Bellucci', L('The VIP Show-off', 'VIP-skrytmånsen'),
    L('Orders sparklers with every bottle and every double. Wears sunglasses indoors at night, which tells you everything.', 'Beställer tomtebloss till varje flaska och varje dubbling. Bär solglasögon inomhus på natten, vilket säger allt.'),
    'club', 'braggart', ['VIP table, VIP dice, VIP win.', 'VIP-bord, VIP-tärningar, VIP-vinst.'], '#ffd700',
    { skin: SKIN[4], age: 0.3, hair: 'pompadour', hairColor: HAIR.black, facial: 'stubble', eyewear: 'aviators', frameColor: '#d4af37', outfit: 'suit', outfitColor: '#4a148c', outfitColor2: '#111111', acc: ['chain', 'rings', 'watch'], pocketSquare: '#ffd700', build: 'broad', face: 'square', goldTooth: true }],
  ['tiffany', 32, 'Tiffany Sparkle', L('The Party Influencer', 'Festinfluencern'),
    L('Two million followers, zero patience. Every win is "content", every loss is "a scam" and "totally fake".', 'Två miljoner följare, noll tålamod. Varje vinst är "content", varje förlust är "bluff" och "helt fejk".'),
    'club', 'influencer', ['OMG, this board is SO not my aesthetic.', 'Herregud, det här brädet är SÅ inte min estetik.'], '#ff80ab',
    { fem: true, skin: SKIN[1], age: 0.1, hair: 'wavy', hairColor: HAIR.platinum, outfit: 'dress', outfitColor: '#ff80ab', pattern: 'dots', patternColor: '#ffffff', acc: ['earrings', 'bangles', 'rings'], prop: 'cocktail', drink: '#ff5fa2', lips: '#ff2e7a', gloss: true, eyeshadow: '#ff80ab', build: 'slim', face: 'heart', eyes: 'round', eyeColor: EYES.blue, mole: true }],
  ['bones', 33, 'DJ Bones', L('The Bass Dropper', 'Basdropparen'),
    L('Drops the bass and the doubling cube at the same moment for maximum drama. Has never once taken off his headphones.', 'Släpper basen och dubblingskuben i exakt samma ögonblick för maximal dramatik. Har aldrig någonsin tagit av sig hörlurarna.'),
    'club', 'braggart', ['Wait for it... wait for it... DOUBLE!', 'Vänta... vänta... DUBBLA!'], '#00e5ff',
    { skin: SKIN[9], age: 0.25, hair: 'bald', hairColor: HAIR.black, facial: 'goatee', eyewear: 'aviators', frameColor: '#00e5ff', outfit: 'tank', outfitColor: '#121826', acc: ['chain', 'studs', 'rings'], build: 'broad', face: 'oval', eyes: 'almond', jaw: 1.1 }],
  ['olga', 34, 'Olga "The Door" Petrova', L('The Bouncer', 'Dörrvakten'),
    L('Nobody gets past Olga: not drunks, not VIPs, and definitely not your back checkers. Her six-prime has a guest list.', 'Ingen kommer förbi Olga: inte fyllon, inte VIP-gäster och definitivt inte dina bakre brickor. Hennes sexprime har gästlista.'),
    'club', 'grumpy', ['You\'re not on the list. Back to the bar.', 'Du står inte på listan. Tillbaka till baren.'], '#37474f',
    { fem: true, skin: SKIN[0], age: 0.4, hair: 'buzz', hairColor: HAIR.platinum, eyewear: 'sunglasses', outfit: 'suit', outfitColor: '#1a1a22', outfitColor2: '#2a2a33', neck: 'tie', tieColor: '#111111', acc: ['studs'], build: 'broad', face: 'square', jaw: 1.05, scar: true, eyes: 'narrow', brow: 1.2, lips: '#a05060' }],
  ['zara', 35, 'Zara Quick', L('The Card Counter', 'Kortraknaren'),
    L('Banned from four casinos for counting cards. Now she counts pips instead, at frightening speed, without ever smiling.', 'Portad från fyra kasinon för att ha räknat kort. Nu räknar hon prickar i stället, i skrämmande tempo, utan att någonsin le.'),
    'club', 'hustler', ['I\'ve already counted your next three rolls.', 'Jag har redan räknat ut dina tre nästa slag.'], '#e0e0e0',
    { fem: true, skin: SKIN[3], age: 0.3, hair: 'bob', hairColor: HAIR.black, eyewear: 'glasses', frameColor: '#e0e0e0', outfit: 'suit', outfitColor: '#f5f5f5', outfitColor2: '#111111', neck: 'tie', tieColor: '#c2185b', acc: ['earrings', 'watch'], lips: '#b0284a', eyeshadow: '#4a3a5a', build: 'slim', face: 'diamond', eyes: 'narrow', eyeColor: EYES.dark }],

  // ---- 36–39 · Penthouse Rooftop -------------------------------------------------------
  ['sterling', 36, 'Sterling Vance III', L('The Hedge-Fund Brat', 'Hedgefondsglinet'),
    L('Inherited a fortune and the belief he earned it. Offers the cube like he\'s buying a yacht, and loses it like one sinks.', 'Ärvde en förmögenhet och tron att han förtjänat den. Erbjuder kuben som om han köpte en yacht, och förlorar den som när en sjunker.'),
    'big_city_night', 'posh', ['Daddy says I\'m a genius at this.', 'Pappa säger att jag är ett geni på det här.'], '#1e88e5',
    { skin: SKIN[0], age: 0.15, hair: 'wavy', hairColor: HAIR.blonde, outfit: 'suit', outfitColor: '#1a237e', pattern: 'pinstripe', patternColor: '#5c6bc0', outfitColor2: '#ffffff', neck: 'tie', tieColor: '#e53935', pocketSquare: '#ffffff', acc: ['watch', 'cufflinks', 'tiepin'], build: 'average', face: 'oval', eyes: 'round', eyeColor: EYES.blue, cleft: true }],
  ['contessa', 37, 'Contessa Valentina di Lusso', L('The Faded Aristocrat', 'Den bleknade aristokraten'),
    L('Lost three castles at the backgammon table and is quite determined to win one back. Tonight. From you.', 'Har förlorat tre slott vid backgammonbordet och är fast besluten att vinna tillbaka ett. I kväll. Av dig.'),
    'big_city_night', 'posh', ['How quaint. You think you can win.', 'Så gulligt. Du tror att du kan vinna.'], '#8e24aa',
    { fem: true, skin: SKIN[2], age: 0.75, hair: 'wavy', hairColor: HAIR.white, outfit: 'gown', outfitColor: '#4a148c', accent: '#ce93d8', acc: ['pearls', 'earrings', 'rings', 'bangles'], prop: 'fan', fanA: '#1a1a1a', fanB: '#ce93d8', lips: '#8e1a5a', eyeshadow: '#6a3a7a', build: 'slim', face: 'diamond', eyes: 'hooded', eyeColor: EYES.grey, mole: true }],
  ['knox', 38, 'Harvey Knox', L('The Property Tycoon', 'Fastighetsmogulen'),
    L('Owns the penthouse, the building and the street outside. Wants to buy your checkers so he can knock them down.', 'Äger takvåningen, huset och gatan utanför. Vill köpa dina brickor bara för att kunna riva dem.'),
    'big_city_night', 'hustler', ['Everything has a price. Your blots are cheap.', 'Allt har ett pris. Dina blottor är billiga.'], '#bf9b30',
    { skin: SKIN[5], age: 0.7, hair: 'balding', hairColor: HAIR.grey, facial: 'moustache', outfit: 'suit', outfitColor: '#2b2b2b', outfitColor2: '#f5f0e0', neck: 'tie', tieColor: '#bf9b30', pocketSquare: '#bf9b30', acc: ['rings', 'cufflinks', 'watch', 'watchchain'], prop: 'cocktail', drink: '#c98a2a', build: 'heavy', face: 'round', eyes: 'hooded', eyeColor: EYES.dark, nose: 'wide' }],
  ['ada', 39, 'Grandmaster Ada Okafor', L('The Last Gatekeeper', 'Den sista grindvakten'),
    L('Retired world champion, undefeated since 1979. The King himself pays her to guard the last door to his rooftop.', 'Pensionerad världsmästare, obesegrad sedan 1979. Kungen själv betalar henne för att vakta sista dörren till hans takterrass.'),
    'big_city_night', 'oldtimer', ['Show me something I haven\'t seen in fifty years.', 'Visa mig något jag inte sett på femtio år.'], '#c5a028',
    { fem: true, skin: SKIN[8], age: 0.95, hair: 'afro', hairColor: HAIR.white, eyewear: 'reading', frameColor: '#c5a028', outfit: 'blouse', outfitColor: '#1b5e20', pattern: 'floral', patternColor: '#c5a028', patternColor2: '#ff7043', acc: ['earrings', 'bangles', 'medal'], lips: '#6a2a2a', build: 'slim', face: 'long', eyes: 'hooded', eyeColor: EYES.dark }],
];

// [id, level, kind, name, title, bio, scene, colour, boss type, traits]
const BOSSES = [
  ['eddie', 10, 'boss', 'Fast Eddie Gammon', L('Boss · The Dice Hustler', 'Boss · Tärningsbluffaren'),
    L('A sharkskin suit, a gold tooth and a pair of dice that land on six far too often. Nobody has ever checked them. Nobody dares.', 'Hajskinnskostym, guldtand och ett par tärningar som landar på sexa alldeles för ofta. Ingen har någonsin kontrollerat dem. Ingen vågar.'),
    'latino_cafe', '#29b6f6', 'shark',
    { skin: SKIN[2], age: 0.45, hair: 'slick', hairColor: HAIR.black, facial: 'pencil', eyes: 'narrow', eyeColor: EYES.grey, hat: 'fedora', hatColor: '#cfd8dc', hatBand: '#0e3a5a', outfit: 'suit', outfitColor: '#b0bec5', pattern: 'pinstripe', patternColor: '#90a4ae', outfitColor2: '#1b2a3a', neck: 'tie', tieColor: '#1565c0', acc: ['tiepin', 'rings', 'cufflinks', 'watch'], pocketSquare: '#29b6f6', prop: 'toothpick', goldTooth: true, build: 'broad', face: 'diamond', brow: 1.3, gem: '#29b6f6' }],
  ['doublet', 20, 'boss', 'Madame Doublet', L('Boss · Queen of Doubles', 'Boss · Dubbletternas drottning'),
    L('Rolls doubles the way other people breathe. Her sequins blind, her feathers distract, and her dice always seem to match.', 'Slår dubbletter som andra andas. Paljetterna bländar, fjädrarna distraherar och hennes tärningar verkar alltid matcha.'),
    'game_room', '#ff4fc3', 'diva',
    { fem: true, skin: SKIN[6], age: 0.35, hair: 'long', hairColor: HAIR.blueblack, outfit: 'gown', outfitColor: '#c2187a', accent: '#ff4fc3', acc: ['earrings', 'bangles', 'rings'], lips: '#e0115f', gloss: true, eyeshadow: '#b0208a', build: 'curvy', face: 'heart', eyes: 'almond', eyeColor: EYES.amber, gem: '#ff4fc3', mole: true, portraitBox: [60, 0, 280, 280] }],
  ['fumo', 30, 'boss', 'Don Fumo', L('Boss · The Smoke-Screen Godfather', 'Boss · Rökridåns gudfader'),
    L('Runs every back room from the pub to the docks. His cigar smoke hides your best moves, and his dice are loaded with "family values".', 'Styr varje bakrum från krogen till hamnen. Cigarrröken döljer dina bästa drag, och hans tärningar är laddade med "familjevärderingar".'),
    'pub', '#ff8a2a', 'smoke',
    { skin: SKIN[4], age: 0.72, hair: 'slick', hairColor: HAIR.grey, facial: 'beard', hat: 'wide', hatColor: '#2a1e18', hatBand: '#8a1a1a', outfit: 'suit', outfitColor: '#3a2418', pattern: 'pinstripe', patternColor: '#6a4a38', outfitColor2: '#efe4d0', neck: 'tie', tieColor: '#8a1a1a', acc: ['rings', 'cufflinks', 'chain'], prop: 'cigar', build: 'heavy', face: 'square', eyes: 'hooded', brow: 1.5, gem: '#d32f2f', portraitBox: [60, 14, 280, 280] }],
  ['bastardo', 40, 'megaboss', 'King Bastardo', L('Megaboss · The Bastard King of Backgammon', 'Megaboss · Backgammonets bastardkung'),
    L('Crowned in gold, wrapped in flame and utterly without shame. He cheats, he gloats, he has never lost on his own rooftop. Until tonight?', 'Krönt i guld, insvept i lågor och helt utan skam. Han fuskar, han skryter och han har aldrig förlorat på sin egen takterrass. Förrän i kväll?'),
    'big_city_night', '#ff5722', 'king',
    { skin: SKIN[3], age: 0.5, hair: 'curly', hairColor: HAIR.black, facial: 'handlebar', eyes: 'almond', outfit: 'royal', outfitColor: '#5a0a14', outfitColor2: '#1a0a06', acc: ['rings', 'chain', 'earrings'], goldTooth: true, build: 'broad', face: 'square', jaw: 1.12, brow: 1.5, gem: '#ff1744', portraitBox: [56, -10, 288, 288] }],
];

// [id, name, title, bio, colour, traits]
const PLAYERS = [
  ['max', 'Max', L('The Underdog', 'Underdogen'),
    L('Came to the garden party for the free sandwiches, left with a backgammon grudge. Cheerful, stubborn and secretly very good.', 'Kom till trädgårdsfesten för de gratis smörgåsarna och gick därifrån med ett backgammonagg. Glad, envis och i hemlighet väldigt duktig.'),
    '#1e88e5', { skin: SKIN[3], hair: 'short', hairColor: HAIR.brown, facial: 'stubble', outfit: 'polo', outfitColor: '#1e88e5', acc: ['watch'], build: 'average', age: 0.15, face: 'oval', eyes: 'almond', eyeColor: EYES.hazel }],
  ['sunny', 'Sunny', L('The Optimist', 'Optimisten'),
    L('Believes every roll could be boxcars. Wears a sundress, a big smile and a dice-shaped flower in her hair.', 'Tror att varje slag kan bli dubbelsexor. Bär solklänning, ett stort leende och en blomma i håret.'),
    '#ffc107', { fem: true, skin: SKIN[7], hair: 'curly', hairColor: HAIR.dark, outfit: 'dress', outfitColor: '#ffcf33', pattern: 'floral', patternColor: '#e65100', patternColor2: '#ffffff', leafColor: '#3f8a3a', acc: ['flower', 'earrings', 'bangles'], flowerColor: '#ff7043', build: 'slim', age: 0.05, face: 'heart', eyes: 'round', eyeColor: EYES.dark, freckles: true, lips: '#a0403a' }],
  ['ingrid', 'Mormor Ingrid', L('The Granny Grinder', 'Mormor Malmaskin'),
    L('A retired maths teacher from Gothenburg who plays slow, safe and merciless. Brings her own thermos and her own dice.', 'En pensionerad mattelärare från Göteborg som spelar långsamt, säkert och skoningslöst. Tar med egen termos och egna tärningar.'),
    '#8e24aa', { fem: true, skin: SKIN[0], age: 0.9, hair: 'bun', hairColor: HAIR.white, eyewear: 'glasses', frameColor: '#6a1b9a', outfit: 'blouse', outfitColor: '#9fa8da', pattern: 'dots', patternColor: '#ffffff', acc: ['pearls', 'studs'], build: 'curvy', face: 'round', eyes: 'hooded', eyeColor: EYES.blue }],
];

function entry(o) {
  return Object.freeze(o);
}

export const ROSTER = [
  ...PLAYERS.map(([id, name, title, bio, color, tr]) => entry({
    id, kind: 'player', name, title, bio, scene: 'florida_garden', color,
    quotes: quotesFor('player', null), traits: generateTraits(id, { ...tr, name }),
  })),
  ...REGULARS.map(([id, level, name, title, bio, scene, arch, catchphrase, color, tr]) => entry({
    id, kind: 'regular', level, name, title, bio, scene, color, archetype: arch,
    quotes: quotesFor(arch, catchphrase), traits: generateTraits(id, { ...tr, name }),
  })),
  ...BOSSES.map(([id, level, kind, name, title, bio, scene, color, boss, tr]) => entry({
    id, kind, level, name, title, bio, scene, color,
    quotes: BOSS_QUOTES[boss], traits: generateTraits(id, { ...tr, boss, name }),
  })),
].sort((a, b) => (a.kind === 'player' ? -1 : 0) - (b.kind === 'player' ? -1 : 0) || (a.level || 0) - (b.level || 0));
