// 30-Day Curriculum Map
// The AI uses this structure to generate contextual lessons

export type Language = 'french' | 'portuguese-br' | 'portuguese-pt'

export type AudioComplexity = 'slow' | 'moderate' | 'natural' | 'fast'

export interface DayTheme {
  day: number
  week: number
  title: string
  theme: string
  keywords: Record<Language, string[]>
  scenario: string
  audioComplexity: AudioComplexity
  focusArea: 'survival' | 'navigation' | 'connection' | 'fluency'
}

// Voice configurations per language
export const VOICE_CONFIG: Record<Language, { tutor: string; character: string }> = {
  french: {
    tutor: 'fr-FR-DeniseNeural', // Warm female tutor
    character: 'fr-FR-HenriNeural', // Male roleplay character
  },
  'portuguese-br': {
    tutor: 'pt-BR-FranciscaNeural', // Warm female tutor
    character: 'pt-BR-AntonioNeural', // Male roleplay character
  },
  'portuguese-pt': {
    tutor: 'pt-PT-RaquelNeural', // Warm female tutor
    character: 'pt-PT-DuarteNeural', // Male roleplay character
  },
}

// The 30-Day Curriculum Map
export const CURRICULUM_MAP: DayTheme[] = [
  // ═══════════════════════════════════════════════════════════════
  // WEEK 1: ARRIVAL ESSENTIALS (Days 1-7)
  // Slow pace for first-week relocation survival
  // ═══════════════════════════════════════════════════════════════
  {
    day: 1,
    week: 1,
    title: 'Arrival Greeting',
    theme: 'Introductions at Check-In',
    keywords: {
      french: ['bonjour', 'bonsoir', 'merci', 'excusez-moi', 's\'il vous plaît', 'au revoir', 'pardon'],
      'portuguese-br': ['olá', 'bom dia', 'obrigado', 'com licença', 'por favor', 'tchau', 'desculpa'],
      'portuguese-pt': ['olá', 'bom dia', 'obrigado', 'com licença', 'por favor', 'adeus', 'desculpe'],
    },
    scenario: 'Checking in at a temporary stay after arrival',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 2,
    week: 1,
    title: 'First Grocery Run',
    theme: 'Groceries & Checkout Basics',
    keywords: {
      french: ['un café', 'un thé', 'l\'addition', 'je voudrais', 'c\'est combien', 'avec', 'sans'],
      'portuguese-br': ['um café', 'um chá', 'a conta', 'eu quero', 'quanto custa', 'com', 'sem'],
      'portuguese-pt': ['um café', 'um chá', 'a conta', 'queria', 'quanto custa', 'com', 'sem'],
    },
    scenario: 'Buying first-day essentials at a neighborhood market',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 3,
    week: 1,
    title: 'Prices That Matter',
    theme: 'Numbers, Prices, and Unit Costs',
    keywords: {
      french: ['un', 'deux', 'trois', 'dix', 'vingt', 'euros', 'centimes'],
      'portuguese-br': ['um', 'dois', 'três', 'dez', 'vinte', 'reais', 'centavos'],
      'portuguese-pt': ['um', 'dois', 'três', 'dez', 'vinte', 'euros', 'cêntimos'],
    },
    scenario: 'Comparing prices and paying for household staples',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 4,
    week: 1,
    title: 'Neighborhood Navigation',
    theme: 'Essential Directions',
    keywords: {
      french: ['où est', 'à gauche', 'à droite', 'tout droit', 'près de', 'loin de', 'ici'],
      'portuguese-br': ['onde fica', 'à esquerda', 'à direita', 'em frente', 'perto de', 'longe de', 'aqui'],
      'portuguese-pt': ['onde fica', 'à esquerda', 'à direita', 'em frente', 'perto de', 'longe de', 'aqui'],
    },
    scenario: 'Finding pharmacy, grocery, and transit stops near home',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 5,
    week: 1,
    title: 'Mobile Connection',
    theme: 'SIM Card & Data Setup',
    keywords: {
      french: ['aidez-moi', 'je suis perdu', 'je ne comprends pas', 'parlez-vous anglais', 'urgence', 'police'],
      'portuguese-br': ['me ajuda', 'estou perdido', 'não entendo', 'fala inglês', 'emergência', 'polícia'],
      'portuguese-pt': ['ajude-me', 'estou perdido', 'não compreendo', 'fala inglês', 'emergência', 'polícia'],
    },
    scenario: 'Buying and activating a local SIM card',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 6,
    week: 1,
    title: 'Arrival Review',
    theme: 'Consolidation Day',
    keywords: {
      french: ['répétez', 'encore une fois', 'je comprends', 'oui', 'non', 'd\'accord'],
      'portuguese-br': ['repita', 'mais uma vez', 'entendi', 'sim', 'não', 'tá bom'],
      'portuguese-pt': ['repita', 'mais uma vez', 'compreendi', 'sim', 'não', 'está bem'],
    },
    scenario: 'Mixed arrival scenarios: housing, shopping, and mobile setup',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },
  {
    day: 7,
    week: 1,
    title: 'Meeting the Landlord',
    theme: 'Housing Introduction Talk',
    keywords: {
      french: ['je m\'appelle', 'je suis', 'je viens de', 'enchanté', 'et vous', 'américain'],
      'portuguese-br': ['me chamo', 'eu sou', 'sou de', 'prazer', 'e você', 'americano'],
      'portuguese-pt': ['chamo-me', 'eu sou', 'sou de', 'prazer', 'e o senhor', 'americano'],
    },
    scenario: 'Introducing yourself during a housing visit',
    audioComplexity: 'slow',
    focusArea: 'survival',
  },

  // ═══════════════════════════════════════════════════════════════
  // WEEK 2: BUREAUCRACY (Days 8-14)
  // Moderate pace for administrative interactions
  // ═══════════════════════════════════════════════════════════════
  {
    day: 8,
    week: 2,
    title: 'Town Hall Visit',
    theme: 'Registration & Documents',
    keywords: {
      french: ['la carte', 'le menu', 'je prends', 'saignant', 'à point', 'l\'entrée', 'le plat'],
      'portuguese-br': ['o cardápio', 'quero', 'mal passado', 'ao ponto', 'entrada', 'prato principal'],
      'portuguese-pt': ['a ementa', 'queria', 'mal passado', 'no ponto', 'entrada', 'prato principal'],
    },
    scenario: 'Asking for residency registration requirements',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 9,
    week: 2,
    title: 'At the Bank',
    theme: 'Opening an Account',
    keywords: {
      french: ['quelle taille', 'trop grand', 'trop petit', 'essayer', 'combien', 'en solde', 'la caisse'],
      'portuguese-br': ['que tamanho', 'muito grande', 'muito pequeno', 'experimentar', 'quanto', 'promoção', 'caixa'],
      'portuguese-pt': ['que tamanho', 'muito grande', 'muito pequeno', 'experimentar', 'quanto', 'saldos', 'caixa'],
    },
    scenario: 'Opening a bank account and confirming required documents',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 10,
    week: 2,
    title: 'Post Office Basics',
    theme: 'Address, Forms, and Deliveries',
    keywords: {
      french: ['quelle heure', 'à midi', 'demain', 'aujourd\'hui', 'hier', 'la semaine prochaine', 'rendez-vous'],
      'portuguese-br': ['que horas', 'ao meio-dia', 'amanhã', 'hoje', 'ontem', 'semana que vem', 'encontro'],
      'portuguese-pt': ['que horas', 'ao meio-dia', 'amanhã', 'hoje', 'ontem', 'próxima semana', 'encontro'],
    },
    scenario: 'Sending official mail and confirming your address format',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 11,
    week: 2,
    title: 'Appointments & Queues',
    theme: 'Scheduling and Waiting Systems',
    keywords: {
      french: ['il fait beau', 'il pleut', 'il fait froid', 'il fait chaud', 'le temps', 'demain', 'parfait'],
      'portuguese-br': ['tá calor', 'tá frio', 'vai chover', 'tempo bom', 'que calor', 'amanhã', 'perfeito'],
      'portuguese-pt': ['está calor', 'está frio', 'vai chover', 'bom tempo', 'que calor', 'amanhã', 'perfeito'],
    },
    scenario: 'Booking an appointment at a local office',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 12,
    week: 2,
    title: 'Utilities Counter',
    theme: 'Electricity, Water, and Billing',
    keywords: {
      french: ['le métro', 'le bus', 'un taxi', 'un billet', 'la gare', 'l\'aéroport', 'arrêt'],
      'portuguese-br': ['o metrô', 'o ônibus', 'um táxi', 'passagem', 'estação', 'aeroporto', 'parada'],
      'portuguese-pt': ['o metro', 'o autocarro', 'um táxi', 'bilhete', 'estação', 'aeroporto', 'paragem'],
    },
    scenario: 'Setting up first utility contracts',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 13,
    week: 2,
    title: 'Bureaucracy Review',
    theme: 'Consolidation Day',
    keywords: {
      french: ['je voudrais réserver', 'c\'est parfait', 'pas de problème', 'bien sûr', 'avec plaisir'],
      'portuguese-br': ['quero reservar', 'tá ótimo', 'sem problema', 'claro', 'com prazer'],
      'portuguese-pt': ['queria reservar', 'está ótimo', 'sem problema', 'claro', 'com prazer'],
    },
    scenario: 'Mixed bureaucracy scenarios: bank, post office, registration',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },
  {
    day: 14,
    week: 2,
    title: 'Phone Support Call',
    theme: 'Explaining a Service Issue',
    keywords: {
      french: ['réserver', 'pour deux personnes', 'ce soir', 'confirmer', 'annuler', 'disponible', 'complet'],
      'portuguese-br': ['reservar', 'para duas pessoas', 'hoje à noite', 'confirmar', 'cancelar', 'disponível', 'lotado'],
      'portuguese-pt': ['reservar', 'para duas pessoas', 'esta noite', 'confirmar', 'cancelar', 'disponível', 'cheio'],
    },
    scenario: 'Calling support for a utilities or address issue',
    audioComplexity: 'moderate',
    focusArea: 'navigation',
  },

  // ═══════════════════════════════════════════════════════════════
  // WEEK 3: SOCIAL ROOTS (Days 15-21)
  // Natural pace focused on local belonging
  // ═══════════════════════════════════════════════════════════════
  {
    day: 15,
    week: 3,
    title: 'Neighbor Introductions',
    theme: 'Building Local Rapport',
    keywords: {
      french: ['j\'ai mal', 'la tête', 'le ventre', 'médicament', 'ordonnance', 'pharmacie', 'allergique'],
      'portuguese-br': ['tô com dor', 'cabeça', 'barriga', 'remédio', 'receita', 'farmácia', 'alérgico'],
      'portuguese-pt': ['tenho dor', 'cabeça', 'barriga', 'medicamento', 'receita', 'farmácia', 'alérgico'],
    },
    scenario: 'Introducing yourself to neighbors in the building',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 16,
    week: 3,
    title: 'School Conversations',
    theme: 'Local Schools & Family Logistics',
    keywords: {
      french: ['louer', 'appartement', 'chambre', 'charges', 'caution', 'meublé', 'libre'],
      'portuguese-br': ['alugar', 'apartamento', 'quarto', 'contas', 'depósito', 'mobiliado', 'disponível'],
      'portuguese-pt': ['alugar', 'apartamento', 'quarto', 'despesas', 'caução', 'mobilado', 'disponível'],
    },
    scenario: 'Asking practical questions at a local school office',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 17,
    week: 3,
    title: 'Community Services',
    theme: 'Health Center & Local Support',
    keywords: {
      french: ['ouvrir un compte', 'retirer', 'virement', 'distributeur', 'carte bancaire', 'solde', 'frais'],
      'portuguese-br': ['abrir conta', 'sacar', 'transferência', 'caixa eletrônico', 'cartão', 'saldo', 'taxa'],
      'portuguese-pt': ['abrir conta', 'levantar', 'transferência', 'multibanco', 'cartão', 'saldo', 'taxa'],
    },
    scenario: 'Getting oriented with local community services',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 18,
    week: 3,
    title: 'Café Small Talk',
    theme: 'Casual Conversation Openers',
    keywords: {
      french: ['forfait', 'données', 'wifi', 'mot de passe', 'réseau', 'appeler', 'numéro'],
      'portuguese-br': ['plano', 'dados', 'wifi', 'senha', 'rede', 'ligar', 'número'],
      'portuguese-pt': ['tarifário', 'dados', 'wifi', 'palavra-passe', 'rede', 'ligar', 'número'],
    },
    scenario: 'Starting a small talk conversation with locals',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 19,
    week: 3,
    title: 'Invitations & Plans',
    theme: 'Social Calendar Language',
    keywords: {
      french: ['ça ne marche pas', 'c\'est cassé', 'rembourser', 'échanger', 'responsable', 'réclamation'],
      'portuguese-br': ['não funciona', 'tá quebrado', 'reembolsar', 'trocar', 'responsável', 'reclamação'],
      'portuguese-pt': ['não funciona', 'está avariado', 'reembolsar', 'trocar', 'responsável', 'reclamação'],
    },
    scenario: 'Accepting and proposing simple neighborhood plans',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 20,
    week: 3,
    title: 'Social Roots Review',
    theme: 'Consolidation Day',
    keywords: {
      french: ['je dois', 'il faut', 'est-ce que', 'pourriez-vous', 'serait-il possible'],
      'portuguese-br': ['preciso', 'tem que', 'será que', 'poderia', 'seria possível'],
      'portuguese-pt': ['preciso', 'é preciso', 'será que', 'poderia', 'seria possível'],
    },
    scenario: 'Mixed social roots scenarios with neighbors and schools',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },
  {
    day: 21,
    week: 3,
    title: 'Belonging Conversations',
    theme: 'Identity and Everyday Belonging',
    keywords: {
      french: ['travail', 'bureau', 'réunion', 'collègue', 'patron', 'projet', 'délai'],
      'portuguese-br': ['trabalho', 'escritório', 'reunião', 'colega', 'chefe', 'projeto', 'prazo'],
      'portuguese-pt': ['trabalho', 'escritório', 'reunião', 'colega', 'chefe', 'projeto', 'prazo'],
    },
    scenario: 'Explaining your new life rhythm to local acquaintances',
    audioComplexity: 'natural',
    focusArea: 'connection',
  },

  // ═══════════════════════════════════════════════════════════════
  // WEEK 4: PROFESSIONAL / DEEP LIFE (Days 22-30)
  // Faster pace for long-term integration contexts
  // ═══════════════════════════════════════════════════════════════
  {
    day: 22,
    week: 4,
    title: 'Workplace Dynamics',
    theme: 'Work Culture and Expectations',
    keywords: {
      french: ['je pense que', 'à mon avis', 'je trouve que', 'd\'accord', 'pas d\'accord', 'peut-être'],
      'portuguese-br': ['acho que', 'na minha opinião', 'pra mim', 'concordo', 'discordo', 'talvez'],
      'portuguese-pt': ['penso que', 'na minha opinião', 'parece-me', 'concordo', 'discordo', 'talvez'],
    },
    scenario: 'Understanding team norms in a new workplace',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 23,
    week: 4,
    title: 'Career Conversations',
    theme: 'Professional Goals and Feedback',
    keywords: {
      french: ['content', 'triste', 'fatigué', 'énervé', 'surpris', 'déçu', 'excité'],
      'portuguese-br': ['feliz', 'triste', 'cansado', 'irritado', 'surpreso', 'decepcionado', 'animado'],
      'portuguese-pt': ['contente', 'triste', 'cansado', 'irritado', 'surpreendido', 'desiludido', 'entusiasmado'],
    },
    scenario: 'Talking with a manager about objectives',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 24,
    week: 4,
    title: 'Home Maintenance',
    theme: 'Utilities and Home Logistics',
    keywords: {
      french: ['je vais', 'j\'aimerais', 'un jour', 'bientôt', 'l\'année prochaine', 'rêver', 'espérer'],
      'portuguese-br': ['vou', 'queria', 'um dia', 'em breve', 'ano que vem', 'sonhar', 'esperar'],
      'portuguese-pt': ['vou', 'gostaria', 'um dia', 'em breve', 'próximo ano', 'sonhar', 'esperar'],
    },
    scenario: 'Resolving a home utility issue with a provider',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 25,
    week: 4,
    title: 'Long-Term Planning',
    theme: 'Residency Timeline and Milestones',
    keywords: {
      french: ['j\'ai fait', 'c\'était', 'j\'ai vu', 'il y avait', 'soudain', 'finalement', 'ensuite'],
      'portuguese-br': ['eu fiz', 'era', 'eu vi', 'tinha', 'de repente', 'finalmente', 'depois'],
      'portuguese-pt': ['eu fiz', 'era', 'eu vi', 'havia', 'de repente', 'finalmente', 'depois'],
    },
    scenario: 'Planning long-term integration milestones',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 26,
    week: 4,
    title: 'Professional Register',
    theme: 'Formal and Informal Communication',
    keywords: {
      french: ['c\'est cool', 'génial', 'nul', 'mec', 'truc', 'bouquin', 'bosser'],
      'portuguese-br': ['legal', 'massa', 'cara', 'mano', 'parada', 'trampo', 'rolar'],
      'portuguese-pt': ['fixe', 'giro', 'gajo', 'pá', 'cena', 'currar', 'bué'],
    },
    scenario: 'Switching tone between workplace and neighborhood contexts',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 27,
    week: 4,
    title: 'Deep Life Review',
    theme: 'Consolidation Day',
    keywords: {
      french: ['en fait', 'quand même', 'du coup', 'bref', 'enfin', 'justement'],
      'portuguese-br': ['na verdade', 'mesmo assim', 'então', 'enfim', 'aliás', 'justamente'],
      'portuguese-pt': ['na verdade', 'mesmo assim', 'então', 'enfim', 'aliás', 'justamente'],
    },
    scenario: 'Mixed professional and long-term life scenarios',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 28,
    week: 4,
    title: 'Service Negotiation',
    theme: 'Contracts and Clarifications',
    keywords: {
      french: ['allô', 'vous m\'entendez', 'je rappelle', 'en ligne', 'raccrocher', 'messagerie'],
      'portuguese-br': ['alô', 'tá me ouvindo', 'eu ligo de volta', 'na linha', 'desligar', 'caixa postal'],
      'portuguese-pt': ['está lá', 'está a ouvir', 'eu ligo de volta', 'em linha', 'desligar', 'voicemail'],
    },
    scenario: 'Clarifying contract details over the phone',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 29,
    week: 4,
    title: 'Complex Environments',
    theme: 'High-Noise Real-Life Interaction',
    keywords: {
      french: ['pardon', 'plus fort', 'répétez', 'je n\'ai pas compris', 'comment', 'quoi'],
      'portuguese-br': ['desculpa', 'mais alto', 'repete', 'não entendi', 'como', 'o quê'],
      'portuguese-pt': ['desculpe', 'mais alto', 'repita', 'não percebi', 'como', 'o quê'],
    },
    scenario: 'Managing a complex errand day across offices',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
  {
    day: 30,
    week: 4,
    title: 'Integration Challenge',
    theme: 'Full Relocation Day Roleplay',
    keywords: {
      french: ['félicitations', 'vous avez réussi', 'prêt', 'confiant', 'aventure', 'merci'],
      'portuguese-br': ['parabéns', 'você conseguiu', 'pronto', 'confiante', 'aventura', 'obrigado'],
      'portuguese-pt': ['parabéns', 'conseguiu', 'pronto', 'confiante', 'aventura', 'obrigado'],
    },
    scenario: 'A full integration day: admin, social, and professional interactions',
    audioComplexity: 'fast',
    focusArea: 'fluency',
  },
]

// Helper to get today's theme
export const getDayTheme = (day: number): DayTheme | null => {
  if (day < 1 || day > 30) return null
  return CURRICULUM_MAP[day - 1]
}

// Helper to get week number
export const getWeekFromDay = (day: number): number => {
  if (day <= 7) return 1
  if (day <= 14) return 2
  if (day <= 21) return 3
  return 4
}

// Get the focus area label
export const getFocusAreaLabel = (focusArea: DayTheme['focusArea']): string => {
  const labels: Record<DayTheme['focusArea'], string> = {
    survival: 'ARRIVAL ESSENTIALS',
    navigation: 'BUREAUCRACY',
    connection: 'SOCIAL ROOTS',
    fluency: 'PROFESSIONAL / DEEP LIFE',
  }
  return labels[focusArea]
}

// ═══════════════════════════════════════════════════════════════
// getDayContent - Primary API for the Session Player
// Returns the theme and power words for a given day and language
// ═══════════════════════════════════════════════════════════════
export interface DayContent {
  day: number
  week: number
  title: string
  theme: string
  scenario: string
  focusArea: DayTheme['focusArea']
  focusAreaLabel: string
  audioComplexity: AudioComplexity
  powerWords: string[]
  speakingRate: number // 0.8 (slow) to 1.15 (fast)
}

export const getDayContent = (day: number, lang: Language): DayContent | null => {
  const theme = getDayTheme(day)
  if (!theme) return null

  // Map audio complexity to speaking rate
  const rateMap: Record<AudioComplexity, number> = {
    slow: 0.8,
    moderate: 0.95,
    natural: 1.0,
    fast: 1.15,
  }

  return {
    day: theme.day,
    week: theme.week,
    title: theme.title,
    theme: theme.theme,
    scenario: theme.scenario,
    focusArea: theme.focusArea,
    focusAreaLabel: getFocusAreaLabel(theme.focusArea),
    audioComplexity: theme.audioComplexity,
    powerWords: theme.keywords[lang],
    speakingRate: rateMap[theme.audioComplexity],
  }
}

// Get all power words for a week (useful for review)
export const getWeekPowerWords = (week: number, lang: Language): string[] => {
  const weekDays = CURRICULUM_MAP.filter(d => d.week === week)
  return weekDays.flatMap(d => d.keywords[lang])
}

// Check if day is a review day (consolidation)
export const isReviewDay = (day: number): boolean => {
  return [6, 13, 20, 27].includes(day)
}
