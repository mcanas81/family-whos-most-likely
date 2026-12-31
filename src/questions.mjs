/**
 * Built-in family-friendly question packs (English & Spanish).
 * Keep questions playful, lighthearted, and fun across generations.
 */
export const QUESTION_PACKS = {
  en: [
    'Who is the one always arriving late?',
    'Who takes the longest to get ready to leave the house?',
    'Who is most likely to fall asleep during a movie?',
    'Who tells the best stories at family dinners?',
    'Who is most likely to forget where they parked the car?',
    'Who always insists on taking way too many group photos?',
    'Who is the biggest snack thief in the kitchen?',
    'Who is most likely to miss a flight or train?',
    'Who secretly controls the music playlist on every trip?',
    'Who is the most competitive during board games?',
    'Who is most likely to adopt a stray animal on vacation?',
    'Who always knows the latest gossip first?',
    'Who is the first one on the dance floor at any party?',
    'Who would survive the longest on a deserted island?',
    'Who is most likely to lose their phone while holding it?',
    'Who gives the most thoughtful gifts?',
    'Who always complains that it is too cold?',
    'Who is most likely to order the weirdest item on the menu?',
    'Who laughs the hardest at their own jokes?',
    'Who is the official family tech support?',
    'Who is most likely to start a spontaneous road trip?',
    'Who always leaves their coffee or tea sitting until it gets cold?',
    'Who is the best cook in the room?',
    'Who is most likely to talk to strangers in the elevator?',
    'Who always says "I will be there in 5 minutes" when they have not left yet?',
    'Who is most likely to win a karaoke battle?',
    'Who takes the most seriously getting the best seat at the table?',
    'Who is the most likely to binge-watch an entire series in one weekend?',
    'Who is always losing the TV remote?',
    'Who brings the best energy to every family gathering?',
  ],
  es: [
    '¿Quién es el que siempre llega tarde?',
    '¿Quién tarda más en prepararse para salir de casa?',
    '¿Quién es más probable que se quede dormido viendo una película?',
    '¿Quién cuenta las mejores historias en las comidas familiares?',
    '¿Quién es más probable que olvide dónde aparcó el coche?',
    '¿Quién insiste siempre en hacer demasiadas fotos de grupo?',
    '¿Quién es el mayor ladrón de picoteo en la cocina?',
    '¿Quién es más probable que pierda un vuelo o un tren?',
    '¿Quién controla en secreto la música en cada viaje?',
    '¿Quién es el más competitivo en los juegos de mesa?',
    '¿Quién es más probable que adopte un animal en vacaciones?',
    '¿Quién se entera siempre primero de todos los chismes?',
    '¿Quién sale primero a la pista de baile en cualquier fiesta?',
    '¿Quién sobreviviría más tiempo en una isla desierta?',
    '¿Quién es más probable que busque el móvil mientras lo tiene en la mano?',
    '¿Quién hace siempre los regalos más pensados?',
    '¿Quién se queja siempre de que hace demasiado frío?',
    '¿Quién pide siempre el plato más raro de la carta?',
    '¿Quién se ríe más de sus propios chistes?',
    '¿Quién es el soporte técnico oficial de la familia?',
    '¿Quién organizaría un viaje por carretera improvisado?',
    '¿Quién deja siempre enfriar el café o el té?',
    '¿Quién cocina mejor de todos?',
    '¿Quién se pone a hablar con desconocidos en el ascensor?',
    '¿Quién dice "llego en 5 minutos" cuando aún no ha salido de casa?',
    '¿Quién ganaría una batalla de karaoke?',
    '¿Quién se toma más en serio coger el mejor sitio en la mesa?',
    '¿Quién se ve una serie entera en un solo fin de semana?',
    '¿Quién pierde siempre el mando de la tele?',
    '¿Quién trae la mejor energía a cada reunión familiar?',
  ],
};

/**
 * Returns a shuffled copy of the requested question pack plus any custom questions.
 * @param {'en' | 'es'} language
 * @param {string[]} customQuestions
 * @param {() => number} [rng]
 * @returns {string[]}
 */
export function buildDeck(language, customQuestions = [], rng = Math.random) {
  const base = QUESTION_PACKS[language] ?? QUESTION_PACKS.en;
  const deck = [...customQuestions, ...base];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
