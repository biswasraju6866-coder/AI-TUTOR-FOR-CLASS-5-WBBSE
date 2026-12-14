import type {
  AcademicTerm,
  LanguageOption,
  ResolvedRoutineItem,
  SmartRoutineItem,
  SubjectData,
  SubjectId,
} from '../types/tutor';

export const ACADEMIC_TERMS: Array<{
  id: AcademicTerm;
  label: string;
  bengaliLabel: string;
  months: string;
}> = [
  { id: 1, label: 'Term 1', bengaliLabel: '১ম পর্যায়', months: 'Jan – Apr' },
  { id: 2, label: 'Term 2', bengaliLabel: '২য় পর্যায়', months: 'May – Aug' },
  { id: 3, label: 'Term 3', bengaliLabel: '৩য় পর্যায়', months: 'Sep – Dec' },
];

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: 'bilingual',
    label: 'Bengali + English',
    nativeLabel: 'বাংলা + EN',
    greeting: 'নমস্কার! Hello!',
    bcp47: 'bn-IN',
    instruction:
      'Speak warmly in natural, friendly Bilingual Bengali and simple English suited for a Class 5 WBBSE student in West Bengal.',
  },
  {
    id: 'bengali',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    greeting: 'নমস্কার!',
    bcp47: 'bn-IN',
    instruction:
      'সম্পূর্ণ সহজ, আদরের ও বন্ধুত্বপূর্ণ বাংলা ভাষায় পঞ্চম শ্রেণির (WBBSE) ছাত্রছাত্রীদের মতো করে বোঝাও।',
  },
  {
    id: 'english',
    label: 'English',
    nativeLabel: 'English',
    greeting: 'Hello!',
    bcp47: 'en-IN',
    instruction:
      'Speak clearly in simple, warm, encouraging Class 5 English tailored for a West Bengal (WBBSE) student.',
  },
  {
    id: 'hindi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    greeting: 'नमस्ते!',
    bcp47: 'hi-IN',
    instruction:
      'Speak warmly in simple, friendly Class 5 Hindi (Devanagari) suited for a Class 5 student.',
  },
  {
    id: 'custom',
    label: 'Any Language',
    nativeLabel: 'Any…',
    greeting: 'Hello!',
    bcp47: 'en-US',
    instruction: 'Explain warmly in the student-requested language.',
  },
];

export const WBBSE_CLASS_5_SUBJECTS: SubjectData[] = [
  // =========================================================================
  // 1. আমার গণিত (Amar Ganit — Mathematics) — Official WBBSE Jan to Dec
  // =========================================================================
  {
    id: 'math',
    name: 'Mathematics',
    bengaliName: 'আমার গণিত',
    bookTitle: 'আমার গণিত (Amar Ganit)',
    accentHex: '#0284C7',
    pastelBg: '#DCF2FF',
    pastelText: '#075985',
    chapters: [
      {
        id: 'math-ch1',
        number: 1,
        term: 1,
        monthLabel: 'January',
        title: 'Recalling Previous Lessons (4-Digit Numbers)',
        bengaliTitle: 'আগের পড়া মনে করি',
        bookName: 'আমার গণিত · Pages 1–16',
        overview:
          'Start Class 5 in January with 4-digit numbers using colored place-value cards (1000, 100, 10, 1), expanded form, and forming greatest & smallest numbers.',
        visualQuery: 'Abacus',
        hasPlaceValueLab: true,
        keyPoints: [
          'Four houses from right to left: একক (1), দশক (10), শতক (100), হাজার (1000)',
          'Colored cards: Red = 1, Yellow = 10, Green = 100, Blue = 1000',
          'Smallest 4-digit number with 0 never puts 0 in the Thousands house!',
        ],
        starterQuiz: [
          {
            id: 'm1-q1',
            question: 'What is the Place Value (স্থানীয় মান) of 7 in 4,782?',
            options: ['7', '70', '700', '7,000'],
            correctIndex: 2,
            hint: 'Count from right: 2 is Ones, 8 is Tens, 7 is Hundreds (শতক).',
            explanation: '7 sits in the Hundreds (শতক) house, so 7 × 100 = 700.',
          },
          {
            id: 'm1-q2',
            question: 'Smallest 4-digit number formed from digits 5, 0, 8, 2 is:',
            options: ['0,258', '2,508', '2,058', '2,085'],
            correctIndex: 2,
            hint: 'A 4-digit number cannot start with 0 — put 0 in the 2nd spot!',
            explanation: 'Put smallest non-zero digit 2 first, then 0, 5, 8 → 2,058.',
          },
          {
            id: 'm1-q3',
            question: '3 Blue (1000) + 0 Green (100) + 5 Yellow (10) + 4 Red (1) = ?',
            options: ['3,540', '3,054', '3,504', '354'],
            correctIndex: 1,
            hint: 'There are 0 Hundreds cards.',
            explanation: '3000 + 0 + 50 + 4 = 3,054.',
          },
        ],
      },
      {
        id: 'math-ch2',
        number: 2,
        term: 1,
        monthLabel: 'February',
        title: 'Counting Village Population (5 & 6-Digit Numbers)',
        bengaliTitle: 'সহজে গ্রামের জনসংখ্যা গুনি',
        bookName: 'আমার গণিত · Pages 17–34',
        overview:
          'Step into 5-digit and 6-digit numbers: Ten-Thousands (অযুত) and Lakhs (লক্ষ) with Indian place-value commas.',
        visualQuery: 'Indian numbering system',
        keyPoints: [
          '9,999 + 1 = 10,000 (1 অযুত — smallest 5-digit number)',
          '99,999 + 1 = 1,00,000 (1 লক্ষ — smallest 6-digit number)',
          'Indian commas: first after 3 digits from right, then every 2 digits',
        ],
        starterQuiz: [
          {
            id: 'm2-q1',
            question: 'What is 9,999 + 1?',
            options: ['1,000', '10,000', '1,00,000', '9,990'],
            correctIndex: 1,
            hint: 'Adding 1 to the biggest 4-digit number gives the smallest 5-digit number.',
            explanation: '9,999 + 1 = 10,000 (এক অযুত / Ten Thousand).',
          },
        ],
      },
      {
        id: 'math-ch3',
        number: 3,
        term: 1,
        monthLabel: 'March',
        title: 'Easy Calculations with Cards (4 Operations)',
        bengaliTitle: 'কার্ড দিয়ে সহজে হিসাব করি',
        bookName: 'আমার গণিত · Pages 35–52',
        overview:
          'Large-number addition, subtraction, multiplication, and division check: ভাজ্য = ভাজক × ভাগফল + ভাগশেষ.',
        visualQuery: 'Multiplication table',
        keyPoints: [
          'Dividend (ভাজ্য) = Divisor (ভাজক) × Quotient (ভাগফল) + Remainder (ভাগশেষ)',
          'Remainder (ভাগশেষ) is ALWAYS smaller than Divisor (ভাজক)',
        ],
        starterQuiz: [
          {
            id: 'm3-q1',
            question: 'If Divisor = 6, Quotient = 8, Remainder = 4, what is Dividend (ভাজ্য)?',
            options: ['48', '52', '56', '44'],
            correctIndex: 1,
            hint: 'Multiply 6 × 8, then add 4.',
            explanation: '(6 × 8) + 4 = 48 + 4 = 52.',
          },
        ],
      },
      {
        id: 'math-ch4',
        number: 4,
        term: 1,
        monthLabel: 'April',
        title: 'Equal Sharing: Factors, Multiples, HCF & LCM',
        bengaliTitle: 'সব থেকে বেশি কতজনের মধ্যে সমান ভাগ করতে পারি (গ.সা.গু ও ল.সা.গু)',
        bookName: 'আমার গণিত · Pages 53–72',
        overview:
          'Prime & composite numbers (মৌলিক ও যৌগিক সংখ্যা), HCF (গ.সা.গু), and LCM (ল.সা.গু) for 1st Summative Exam.',
        visualQuery: 'Prime number',
        keyPoints: [
          'Prime numbers (মৌলিক সংখ্যা) have only 2 factors: 1 and itself (2, 3, 5, 7, 11, 13…)',
          'HCF (গ.সা.গু) finds the biggest equal group size; LCM (ল.সা.গু) finds when events meet again',
        ],
        starterQuiz: [
          {
            id: 'm4-q1',
            question: 'Which of these is a Prime Number (মৌলিক সংখ্যা)?',
            options: ['9', '15', '17', '21'],
            correctIndex: 2,
            hint: 'Check which number cannot be divided evenly by 2, 3, or 5.',
            explanation: '17 is only divisible by 1 and 17, so it is prime!',
          },
        ],
      },
      {
        id: 'math-ch5',
        number: 5,
        term: 2,
        monthLabel: 'May – June',
        title: 'Fractions & Equivalent Fractions',
        bengaliTitle: 'একটা গোটা জিনিসকে সমানভাগে ভাগ করে নিই (ভগ্নাংশ)',
        bookName: 'আমার গণিত · Pages 73–104',
        overview:
          'Numerator (লব), Denominator (হর), Equivalent Fractions (সমতুল্য ভগ্নাংশ), and adding/subtracting fractions.',
        visualQuery: 'Fraction (mathematics)',
        keyPoints: [
          'Fraction = Numerator (লব) / Denominator (হর)',
          'Multiply top & bottom by the same number to get equivalent fractions: 1/2 = 2/4 = 3/6',
        ],
        starterQuiz: [
          {
            id: 'm5-q1',
            question: 'Which fraction is equivalent (সমতুল্য) to 2/3?',
            options: ['4/5', '6/9', '3/6', '4/9'],
            correctIndex: 1,
            hint: 'Multiply both 2 and 3 by 3.',
            explanation: '(2 × 3) / (3 × 3) = 6/9.',
          },
        ],
      },
      {
        id: 'math-ch6',
        number: 6,
        term: 2,
        monthLabel: 'July',
        title: 'Decimals & Decimal Addition/Subtraction',
        bengaliTitle: 'দশমিক ভগ্নাংশ ও দশমিকের যোগ-বিয়োগ',
        bookName: 'আমার গণিত · Pages 105–126',
        overview:
          'Tenths (দশমাংশ = 1/10 = 0.1), Hundredths (শতাংশ = 1/100 = 0.01), and lining up decimal points.',
        visualQuery: 'Decimal',
        keyPoints: [
          '1/10 = 0.1 (এক দশমাংশ) and 1/100 = 0.01 (এক শতাংশ)',
          'Always align the decimal points vertically when adding or subtracting!',
        ],
        starterQuiz: [
          {
            id: 'm6-q1',
            question: 'How do we write 3/10 as a decimal?',
            options: ['0.03', '0.3', '3.0', '3.10'],
            correctIndex: 1,
            hint: 'One zero in 10 means one digit after the decimal point.',
            explanation: '3/10 = 0.3.',
          },
        ],
      },
      {
        id: 'math-ch7',
        number: 7,
        term: 2,
        monthLabel: 'August',
        title: 'Geometry: Point, Line Segment, Angles & Circle',
        bengaliTitle: 'জ্যামিতিক চিত্র — বিন্দু, রেখাংশ, কোণ ও বৃত্ত',
        bookName: 'আমার গণিত · Pages 127–142',
        overview:
          'Points, rays, line segments, Acute/Right/Obtuse angles, and Circle Radius (ব্যাসার্ধ) & Diameter (ব্যাস).',
        visualQuery: 'Angle',
        keyPoints: [
          'Right angle (সমকোণ) = 90°, Acute (সূক্ষ্মকোণ) < 90°, Obtuse (স্থূলকোণ) > 90°',
          'Diameter (ব্যাস) = 2 × Radius (ব্যাসার্ধ)',
        ],
        starterQuiz: [
          {
            id: 'm7-q1',
            question: 'A Right Angle (সমকোণ) measures exactly:',
            options: ['45°', '60°', '90°', '180°'],
            correctIndex: 2,
            hint: 'Think of the corner of your Amar Ganit textbook!',
            explanation: 'A right angle is always 90°.',
          },
        ],
      },
      {
        id: 'math-ch8',
        number: 8,
        term: 3,
        monthLabel: 'September – October',
        title: 'Area & Perimeter (Painting School Windows)',
        bengaliTitle: 'ক্ষেত্রফল ও পরিসীমা নির্ণয় (স্কুলবাড়ির জানালায় রং দিই)',
        bookName: 'আমার গণিত · Pages 143–175',
        overview:
          'Perimeter (পরিসীমা) around the border vs. Area (ক্ষেত্রফল) inside squares and rectangles.',
        visualQuery: 'Rectangle',
        keyPoints: [
          'Rectangle Perimeter = 2 × (Length + Breadth)',
          'Rectangle Area = Length × Breadth (in square units)',
        ],
        starterQuiz: [
          {
            id: 'm8-q1',
            question: 'What is the Area of a rectangle of length 8 cm and breadth 5 cm?',
            options: ['13 sq cm', '26 sq cm', '40 sq cm', '20 sq cm'],
            correctIndex: 2,
            hint: 'Area = Length × Breadth.',
            explanation: '8 cm × 5 cm = 40 sq cm.',
          },
        ],
      },
      {
        id: 'math-ch9',
        number: 9,
        term: 3,
        monthLabel: 'November – December',
        title: 'Unitary Method, Time & 3D Shapes (Cube & Cuboid)',
        bengaliTitle: 'ঐকিক নিয়ম, সময়-দূরত্ব এবং আয়তঘন ও ঘনক',
        bookName: 'আমার গণিত · Pages 176–End',
        overview:
          'Find the value of 1 item first (ঐকিক নিয়ম), time-distance sums, and faces/edges/vertices of a Cube & Cuboid.',
        visualQuery: 'Cube',
        keyPoints: [
          'Unitary Method: First find the value of 1 unit, then multiply for many units',
          'A Cube (ঘনক) and Cuboid (আয়তঘন) each have 6 faces, 12 edges, and 8 vertices',
        ],
        starterQuiz: [
          {
            id: 'm9-q1',
            question: 'How many faces (তল) does a Cube (ঘনক) have?',
            options: ['4', '6', '8', '12'],
            correctIndex: 1,
            hint: 'Count the sides on a ludo dice!',
            explanation: 'A cube has 6 equal square faces.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. পাতাবাহার (Patabahar — Bengali 1st Language) — Official WBBSE Jan to Dec
  // =========================================================================
  {
    id: 'bengali',
    name: 'Bengali',
    bengaliName: 'পাতাবাহার',
    bookTitle: 'পাতাবাহার (Patabahar)',
    accentHex: '#DB2777',
    pastelBg: '#FFE4F1',
    pastelText: '#9D174D',
    chapters: [
      {
        id: 'ben-ch1',
        number: 1,
        term: 1,
        monthLabel: 'January',
        title: 'Golpoburo (Poem by Sunirmal Basu)',
        bengaliTitle: 'গল্পবুড়ো — সুনির্মল বসু',
        bookName: 'পাতাবাহার · ১ম অধ্যায়',
        overview:
          'On a chilly winter morning, the storyteller old man walks down the lane with a magical sack full of fairy tales for children who wake up early!',
        visualQuery: 'Fairy tale book',
        keyPoints: [
          'কবি: সুনির্মল বসু — শীতের ভোরে ঝোলা কাঁধে গল্পবুড়ো ছোটোদের ডাকছে',
          'ঝোলায় আছে দৈত্য-দানব, যক্ষিরাজ, রাজপুত্র, কেশবতী নন্দিনী আর তেপান্তরের মাঠের গল্প',
        ],
        starterQuiz: [
          {
            id: 'b1-q1',
            question: '‘গল্পবুড়ো’ কবিতাটির কবি কে?',
            options: ['রবীন্দ্রনাথ ঠাকুর', 'সুনির্মল বসু', 'সুকুমার রায়', 'নজরুল ইসলাম'],
            correctIndex: 1,
            hint: 'নামটি শুরু হয় "সু" দিয়ে।',
            explanation: '‘গল্পবুড়ো’ কবিতাটি লিখেছেন কবি সুনির্মল বসু।',
          },
        ],
      },
      {
        id: 'ben-ch2',
        number: 2,
        term: 1,
        monthLabel: 'February',
        title: 'Buno Hans (Story by Leela Majumdar)',
        bengaliTitle: 'বুনো হাঁস — লীলা মজুমদার',
        bookName: 'পাতাবাহার · ২য় অধ্যায়',
        overview:
          'A touching story of Indian soldiers in snowy Ladakh who care for an injured migrating wild duck and its loyal mate through the harsh winter.',
        visualQuery: 'Ladakh',
        keyPoints: [
          'লেখিকা: লীলা মজুমদার — লাদাখের বরফে ঢাকা জোয়ানদের ঘাঁটির গল্প',
          'আহত বুনো হাঁসের প্রতি ভালোবাসা ও সঙ্গীর অটুট বন্ধুত্বের শিক্ষা',
        ],
        starterQuiz: [
          {
            id: 'b2-q1',
            question: '‘বুনো হাঁস’ গল্পে জোয়ানদের ঘাঁটি কোথায় ছিল?',
            options: ['দার্জিলিং', 'লাদাখ', 'সুন্দরবন', 'পুরুলিয়া'],
            correctIndex: 1,
            hint: 'এটি ভারতের উত্তরের বরফে ঢাকা পাহাড়ি অঞ্চল।',
            explanation: 'জোয়ানদের ঘাঁটি ছিল লাদাখের বরফঢাকা নির্জন অঞ্চলে।',
          },
        ],
      },
      {
        id: 'ben-ch3',
        number: 3,
        term: 1,
        monthLabel: 'March',
        title: 'Darogababu Ebong Habu',
        bengaliTitle: 'দারোগাবাবু এবং হাবু — ভবানীপ্রসাদ মজুমদার',
        bookName: 'পাতাবাহার · ৩য় অধ্যায়',
        overview:
          'A hilarious poem where Habu complains to the police inspector about his brothers keeping cats, dogs, and goats — while Habu himself keeps 150 pigeons!',
        visualQuery: 'Rock dove pigeon',
        keyPoints: [
          'কবি: ভবানীপ্রসাদ মজুমদার — হাসির ছড়ায় দারুণ মজার গল্প',
          'হাবুর নিজের পোষা দেড়শো পায়রার কথা শুনে দারোগাবাবু অবাক!',
        ],
        starterQuiz: [
          {
            id: 'b3-q1',
            question: 'হাবু নিজে কতগুলো পায়রা পুষত?',
            options: ['দশটা', 'পঞ্চাশটা', 'দেড়শোটা', 'সাতটা'],
            correctIndex: 2,
            hint: 'একশোর থেকেও বেশি!',
            explanation: 'হাবু নিজে দেড়শোটা পায়রা পুষত।',
          },
        ],
      },
      {
        id: 'ben-ch4',
        number: 4,
        term: 1,
        monthLabel: 'April',
        title: 'Etoya Munder Kahini & Chelebela',
        bengaliTitle: 'এতোয়া মুন্ডার কাহিনি ও ছেলেবেলা',
        bookName: 'পাতাবাহার · ১ম পর্যায়',
        overview:
          'Mahasweta Devi’s inspiring story of curious village boy Etoya who dreams of school, plus Rabindranath Tagore’s childhood memories.',
        visualQuery: 'Rabindranath Tagore',
        keyPoints: [
          'এতোয়া মুন্ডার কাহিনি (মহাশ্বেতা দেবী): পড়াশোনার প্রতি অদম্য আগ্রহ',
          'ছেলেবেলা (রবীন্দ্রনাথ ঠাকুর): কবির ছোটোবেলার কলকাতা ও ছাদের স্মৃতি',
        ],
        starterQuiz: [
          {
            id: 'b4-q1',
            question: '‘ছেলেবেলা’ রচনাটি কার লেখা?',
            options: ['শরৎচন্দ্র চট্টোপাধ্যায়', 'রবীন্দ্রনাথ ঠাকুর', 'বিভূতিভূষণ বন্দ্যোপাধ্যায়', 'সুকুমার রায়'],
            correctIndex: 1,
            hint: 'আমাদের বিশ্বকবি!',
            explanation: '‘ছেলেবেলা’ রবীন্দ্রনাথ ঠাকুরের আত্মজীবনীমূলক রচনা।',
          },
        ],
      },
      {
        id: 'ben-ch5',
        number: 5,
        term: 2,
        monthLabel: 'May – June',
        title: 'Madhu Ante Bagher Mukhe',
        bengaliTitle: 'মধু আনতে বাঘের মুখে — শিবশঙ্কর মিত্র',
        bookName: 'পাতাবাহার · ২য় পর্যায়',
        overview:
          'A thrilling Sundarbans adventure of honey collectors (মৌলে) Dhona, Arjan, and Kafe crossing dense mangrove forests.',
        visualQuery: 'Royal Bengal Tiger',
        keyPoints: [
          'সুন্দরবনের মধু সংগ্রাহকদের (মৌলে) সাহসী অভিযানের গল্প',
          'ধনাই, আর্জান ও কফিলের উপস্থিত বুদ্ধিতে বাঘের মুখ থেকে রক্ষা পাওয়া',
        ],
        starterQuiz: [
          {
            id: 'b5-q1',
            question: 'সুন্দরবনে যাঁরা মধু সংগ্রহ করেন, তাঁদের কী বলে?',
            options: ['বাওয়ালি', 'মৌলে', 'মাঝি', 'জেলে'],
            correctIndex: 1,
            hint: 'মৌমাছির মধু থেকে নামটি এসেছে।',
            explanation: 'সুন্দরবনের মধু সংগ্রাহকদের মৌলে বলে।',
          },
        ],
      },
      {
        id: 'ben-ch6',
        number: 6,
        term: 2,
        monthLabel: 'July – August',
        title: 'Boka Kumirer Katha & Masterda',
        bengaliTitle: 'বোকা কুমিরের কথা ও মাস্টারদা',
        bookName: 'পাতাবাহার · ২য় পর্যায়',
        overview:
          'Upendrakishore Ray Chowdhury’s witty folk tale of the clever fox and foolish crocodile, plus the heroic story of freedom fighter Masterda Surya Sen.',
        visualQuery: 'Surya Sen',
        keyPoints: [
          'বোকা কুমিরের কথা (উপেন্দ্রকিশোর রায়চৌধুরী): বুদ্ধির কাছে জোরের হার',
          'মাস্টারদা (অশোককুমার মুখোপাধ্যায়): চট্টগ্রাম অস্ত্রাগার লুণ্ঠন ও দেশপ্রেম',
        ],
        starterQuiz: [
          {
            id: 'b6-q1',
            question: '‘বোকা কুমিরের কথা’ গল্পের লেখক কে?',
            options: ['সুকুমার রায়', 'উপেন্দ্রকিশোর রায়চৌধুরী', 'লীলা মজুমদার', 'রবীন্দ্রনাথ ঠাকুর'],
            correctIndex: 1,
            hint: 'টুনটুনির বইয়ের লেখক!',
            explanation: '‘বোকা কুমিরের কথা’ লিখেছেন উপেন্দ্রকিশোর রায়চৌধুরী।',
          },
        ],
      },
      {
        id: 'ben-ch7',
        number: 7,
        term: 3,
        monthLabel: 'September – December',
        title: 'Talnabami & Bombagarer Raja',
        bengaliTitle: 'তালনবমী ও বোম্বাগড়ের রাজা',
        bookName: 'পাতাবাহার · ৩য় পর্যায়',
        overview:
          'Bibhutibhushan Bandyopadhyay’s heartwarming village tale Talnabami and Sukumar Ray’s hilariously upside-down kingdom of Bombagarh!',
        visualQuery: 'Sukumar Ray',
        keyPoints: [
          'তালনবমী (বিভূতিভূষণ বন্দ্যোপাধ্যায়): গ্রামবাংলার স্নেহ ও ভালোবাসার গল্প',
          'বোম্বাগড়ের রাজা (সুকুমার রায়): ছবির ফ্রেমে আমসত্ত্ব ভাজা, মজার কল্পনার জগৎ!',
        ],
        starterQuiz: [
          {
            id: 'b7-q1',
            question: '‘বোম্বাগড়ের রাজা’ কবিতাটি কার লেখা?',
            options: ['সুকুমার রায়', 'রবীন্দ্রনাথ ঠাকুর', 'কাজী নজরুল ইসলাম', 'শঙ্খ ঘোষ'],
            correctIndex: 0,
            hint: '‘আবোল তাবোল’-এর কবি!',
            explanation: '‘বোম্বাগড়ের রাজা’ লিখেছেন সুকুমার রায়।',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. Butterfly (English 2nd Language) — Official WBBSE Class V Contents
  // =========================================================================
  {
    id: 'english',
    name: 'English',
    bengaliName: 'বাটারফ্লাই',
    bookTitle: 'Butterfly (Class V)',
    accentHex: '#7C3AED',
    pastelBg: '#EDE5FF',
    pastelText: '#5B21B6',
    chapters: [
      {
        id: 'eng-ch0',
        number: 1,
        term: 1,
        monthLabel: 'January',
        title: 'Lesson 1: India — Superpower in Cricket',
        bengaliTitle: 'পাঠ ১: ইন্ডিয়া — সুপারপাওয়ার ইন ক্রিকেট',
        bookName: 'Butterfly · Revision & Lesson 1',
        overview:
          'Official Butterfly Lesson 1! Learn about India’s glorious cricket journey, Kapil Dev’s 1983 World Cup win, Sourav Ganguly, MS Dhoni, plus Nouns, Pronouns & Articles.',
        visualQuery: 'Cricket in India',
        keyPoints: [
          'India won its first Cricket World Cup in 1983 under captain Kapil Dev',
          'Grammar focus: Common & Proper Nouns, Subject & Predicate, Articles (a, an, the)',
        ],
        starterQuiz: [
          {
            id: 'e1-q1',
            question: 'In which year did India win its first Cricket World Cup?',
            options: ['1975', '1983', '1996', '2007'],
            correctIndex: 1,
            hint: 'Kapil Dev lifted the trophy at Lord’s!',
            explanation: 'India won its first Cricket World Cup in 1983.',
          },
          {
            id: 'e1-q2',
            question: 'Choose the right article: He is ___ honest player.',
            options: ['a', 'an', 'the', 'none'],
            correctIndex: 1,
            hint: 'The "h" in honest is silent, so it starts with a vowel sound!',
            explanation: 'We say "an honest" because "honest" begins with an "o" vowel sound.',
          },
        ],
      },
      {
        id: 'eng-ch2',
        number: 2,
        term: 1,
        monthLabel: 'February – March',
        title: 'Lesson 2: A Feat on Feet',
        bengaliTitle: 'পাঠ ২: এ ফিট অন ফিট (এভারেস্ট জয়)',
        bookName: 'Butterfly · Lesson 2',
        overview:
          'The historic climb to Mount Everest (8,848 m) on May 29, 1953 by Tenzing Norgay and Edmund Hillary, plus Past Tense verbs.',
        visualQuery: 'Mount Everest',
        keyPoints: [
          'Tenzing Norgay and Edmund Hillary reached the summit on May 29, 1953',
          'Grammar focus: Simple Past Tense & Synonyms',
        ],
        starterQuiz: [
          {
            id: 'e2-q1',
            question: 'Who reached the summit of Mount Everest together on May 29, 1953?',
            options: [
              'Tenzing Norgay and Edmund Hillary',
              'Neil Armstrong and Buzz Aldrin',
              'Kapil Dev and Sunil Gavaskar',
              'Rakesh Sharma and Kalpana Chawla',
            ],
            correctIndex: 0,
            hint: 'One brave Sherpa from Darjeeling and one climber from New Zealand!',
            explanation: 'Tenzing Norgay and Sir Edmund Hillary were the first to reach the summit.',
          },
        ],
      },
      {
        id: 'eng-ch3',
        number: 3,
        term: 1,
        monthLabel: 'April',
        title: 'Lesson 3: Phulmani’s India',
        bengaliTitle: 'পাঠ ৩: ফুলমণির ভারত',
        bookName: 'Butterfly · Lesson 3',
        overview:
          'Celebrate India’s rich folk dances (Chhau, Bihu, Kathakali), Ajanta paintings, and unity in diversity through little Phulmani’s eyes.',
        visualQuery: 'Chhau dance',
        keyPoints: [
          'Folk arts of Bengal & India: Chhau dance of Purulia, Kathakali, Bihu, Rock paintings of Bhimbetka',
          'Grammar focus: Singular & Plural, Gender, Prepositions',
        ],
        starterQuiz: [
          {
            id: 'e3-q1',
            question: 'Which famous mask dance comes from Purulia in West Bengal?',
            options: ['Bihu', 'Chhau', 'Bhangra', 'Garba'],
            correctIndex: 1,
            hint: 'Dancers wear colorful mythological masks!',
            explanation: 'Chhau is the famous traditional dance of Purulia, West Bengal.',
          },
        ],
      },
      {
        id: 'eng-ch4',
        number: 4,
        term: 2,
        monthLabel: 'May – June',
        title: 'Lesson 4: Memory in Marble & Lesson 5: My School Days',
        bengaliTitle: 'পাঠ ৪-৫: মেমোরি ইন মার্বেল ও মাই স্কুল ডেজ',
        bookName: 'Butterfly · Lessons 4 & 5',
        overview:
          'Discover the timeless beauty of the Taj Mahal built by Emperor Shah Jahan, and Satyajit Ray’s charming childhood memories of Ballygunge Government High School.',
        visualQuery: 'Taj Mahal',
        keyPoints: [
          'The Taj Mahal stands in Agra on the banks of river Yamuna',
          'Satyajit Ray fondly remembers his school teachers in "My School Days"',
        ],
        starterQuiz: [
          {
            id: 'e4-q1',
            question: 'On the bank of which river does the Taj Mahal stand?',
            options: ['Ganga', 'Yamuna', 'Hooghly', 'Kaveri'],
            correctIndex: 1,
            hint: 'This river flows past Agra and Delhi.',
            explanation: 'The Taj Mahal stands on the bank of the Yamuna River in Agra.',
          },
        ],
      },
      {
        id: 'eng-ch6',
        number: 6,
        term: 2,
        monthLabel: 'July – August',
        title: 'Lessons 6–8: The Clever Monkey, The Rebel Poet & Buildings to Remember',
        bengaliTitle: 'পাঠ ৬-৮: চতুর বানর, বিদ্রোহী কবি ও ঐতিহাসিক স্থাপত্য',
        bookName: 'Butterfly · Lessons 6, 7 & 8',
        overview:
          'Enjoy the clever monkey & crocodile fable, learn about Rebel Poet Kazi Nazrul Islam, and visit Bengal’s historic Bandel Church!',
        visualQuery: 'Kazi Nazrul Islam',
        keyPoints: [
          'Kazi Nazrul Islam is called the Rebel Poet (বিদ্রোহী কবি)',
          'Bandel Church in Hooghly is one of the oldest churches in West Bengal',
        ],
        starterQuiz: [
          {
            id: 'e6-q1',
            question: 'Who is famously known as "The Rebel Poet" (বিদ্রোহী কবি)?',
            options: [
              'Rabindranath Tagore',
              'Kazi Nazrul Islam',
              'Sukumar Ray',
              'Bankim Chandra Chattopadhyay',
            ],
            correctIndex: 1,
            hint: 'He wrote the famous poem "Bidrohi"!',
            explanation: 'Kazi Nazrul Islam is honored as the Rebel Poet.',
          },
        ],
      },
      {
        id: 'eng-ch9',
        number: 9,
        term: 3,
        monthLabel: 'September – December',
        title: 'Lessons 9–12: The Bird’s Eye, Social Reformer & Beyond Barriers',
        bengaliTitle: 'পাঠ ৯-১২: পাখির চোখ, সমাজ সংস্কারক ও মহাকাশ যাত্রা',
        bookName: 'Butterfly · Lessons 9 to 12',
        overview:
          'Arjuna’s focus from the Mahabharata, Begum Rokeya’s inspiring fight for girls’ education, PT Usha, and Indian astronaut Rakesh Sharma in space!',
        visualQuery: 'Rakesh Sharma',
        keyPoints: [
          'Begum Rokeya championed education for girls in Bengal',
          'Rakesh Sharma became the first Indian in space (1984) and said "Sare Jahan Se Accha"',
        ],
        starterQuiz: [
          {
            id: 'e9-q1',
            question: 'Who was the first Indian citizen to travel into space?',
            options: ['Rakesh Sharma', 'Kalpana Chawla', 'Sunita Williams', 'Vikram Sarabhai'],
            correctIndex: 0,
            hint: 'He flew aboard Soyuz T-11 in 1984.',
            explanation: 'Squadron Leader Rakesh Sharma was the first Indian in space.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. আমাদের পরিবেশ (Amader Poribesh — EVS) — Official WBBSE Jan to Dec
  // =========================================================================
  {
    id: 'science',
    name: 'Amader Poribesh',
    bengaliName: 'আমাদের পরিবেশ',
    bookTitle: 'আমাদের পরিবেশ (EVS)',
    accentHex: '#059669',
    pastelBg: '#D8F8EA',
    pastelText: '#065F46',
    chapters: [
      {
        id: 'sci-ch1',
        number: 1,
        term: 1,
        monthLabel: 'January – February',
        title: 'Human Body (Skin, Bones, Muscles & Heart)',
        bengaliTitle: 'অধ্যায় ১: মানবদেহ (ত্বক, হাড়, পেশি ও হৃৎপিণ্ড)',
        bookName: 'আমাদের পরিবেশ · অধ্যায় ১',
        overview:
          'How our skin protects us like armor (শরীরের বর্ম), melanin pigment, bones & joints (অস্থিসন্ধি), muscles, and how doctors listen to our heartbeat with a stethoscope.',
        visualQuery: 'Human skeleton',
        keyPoints: [
          'Melanin (মেলানিন) gives skin its color and protects from harsh UV rays',
          'Stethoscope (স্টেথোস্কোপ) lets doctors hear our heartbeat ("lub-dub")',
          'Bones + Muscles work together at joints so we can run, bend, and write',
        ],
        starterQuiz: [
          {
            id: 's1-q1',
            question: 'Which pigment gives color to our skin and protects it from sunlight?',
            options: ['Chlorophyll', 'Melanin (মেলানিন)', 'Hemoglobin', 'Calcium'],
            correctIndex: 1,
            hint: 'It starts with the letter M!',
            explanation: 'Melanin protects skin cells from harmful UV rays.',
          },
        ],
      },
      {
        id: 'sci-ch2',
        number: 2,
        term: 1,
        monthLabel: 'March – April',
        title: 'Physical Environment: Soil, Water & Biodiversity',
        bengaliTitle: 'অধ্যায় ২: ভৌত পরিবেশ (মাটি, জল ও জীববৈচিত্র্য)',
        bookName: 'আমাদের পরিবেশ · অধ্যায় ২',
        overview:
          'Types of soil (বেলে, এঁটেল, দোআঁশ মাটি), saving clean water, aquatic plants & fish, and protecting endangered animals.',
        visualQuery: 'Soil',
        keyPoints: [
          'Loamy soil (দোআঁশ মাটি) is best for growing crops and vegetables',
          'Water hyacinth (কচুরিপানা) and lotus float smoothly on pond water',
        ],
        starterQuiz: [
          {
            id: 's2-q1',
            question: 'Which soil is best for growing most crops?',
            options: ['Sandy soil (বেলে)', 'Loamy soil (দোআঁশ)', 'Rocky soil', 'Plastic'],
            correctIndex: 1,
            hint: 'It holds the right mix of sand, clay, water, and air!',
            explanation: 'Loamy soil (দোআঁশ মাটি) is fertile and balanced for plants.',
          },
        ],
      },
      {
        id: 'sci-ch3',
        number: 3,
        term: 2,
        monthLabel: 'May – June',
        title: 'General Introduction to West Bengal',
        bengaliTitle: 'অধ্যায় ৩: পশ্চিমবঙ্গের সাধারণ পরিচিতি',
        bookName: 'আমাদের পরিবেশ · অধ্যায় ৩',
        overview:
          'Explore West Bengal from snowy Sandakphu in Darjeeling to the fertile Ganga plains, Rarh plateau, and the Sundarbans mangrove delta!',
        visualQuery: 'Sundarbans',
        keyPoints: [
          'Highest peak of West Bengal: Sandakphu (সান্দাকফু — 3,636 m)',
          'Sundarbans is the world’s largest mangrove forest, home to the Royal Bengal Tiger',
        ],
        starterQuiz: [
          {
            id: 's3-q1',
            question: 'Which is the highest mountain peak in West Bengal?',
            options: ['Susunia', 'Sandakphu (সান্দাকফু)', 'Ajodhya Hill', 'Everest'],
            correctIndex: 1,
            hint: 'It lies in Darjeeling district!',
            explanation: 'Sandakphu (3,636 m) in Darjeeling is West Bengal’s highest peak.',
          },
        ],
      },
      {
        id: 'sci-ch4',
        number: 4,
        term: 2,
        monthLabel: 'July – August',
        title: 'Environment, Agriculture, Forests & Minerals',
        bengaliTitle: 'অধ্যায় ৪-৭: পরিবেশ, উৎপাদন, বনভূমি ও খনিজ সম্পদ',
        bookName: 'আমাদের পরিবেশ · অধ্যায় ৪–৭',
        overview:
          'Rice & jute farming in Bengal, forest conservation, coal from Raniganj, and clean solar/wind energy.',
        visualQuery: 'Rice paddy field',
        keyPoints: [
          'West Bengal is famous for Aman/Aus/Boro rice, Darjeeling tea, and jute',
          'Coal (কয়লা) is mined in Raniganj; solar energy is clean and renewable',
        ],
        starterQuiz: [
          {
            id: 's4-q1',
            question: 'Which place in West Bengal is famous for coal mines (কয়লা খনি)?',
            options: ['Raniganj (রানিগঞ্জ)', 'Digha', 'Sagar Island', 'Kalimpong'],
            correctIndex: 0,
            hint: 'It is in Paschim Bardhaman district!',
            explanation: 'Raniganj is India’s oldest coal-mining region in West Bengal.',
          },
        ],
      },
      {
        id: 'sci-ch5',
        number: 5,
        term: 3,
        monthLabel: 'September – December',
        title: 'Transport, Sky (Sun, Moon & Stars) & Human Values',
        bengaliTitle: 'অধ্যায় ৮-১১: পরিবহন, পরিবেশ ও আকাশ এবং মূল্যবোধ',
        bookName: 'আমাদের পরিবেশ · অধ্যায় ৮–১১',
        overview:
          'How Kolkata’s Metro Rail works, Solar System, Moon phases (পূর্ণিমা ও অমাবস্যা), eclipses, and caring human rights & values.',
        visualQuery: 'Solar System',
        keyPoints: [
          'Kolkata Metro was India’s very first underground Metro Rail (1984)',
          'Full Moon = পূর্ণিমা, New Moon = অমাবস্যা; Earth orbits the Sun in 365 days',
        ],
        starterQuiz: [
          {
            id: 's5-q1',
            question: 'Which city got India’s very first Metro Rail?',
            options: ['Delhi', 'Mumbai', 'Kolkata (কলকাতা)', 'Chennai'],
            correctIndex: 2,
            hint: 'The capital of West Bengal!',
            explanation: 'Kolkata Metro started in 1984 as India’s first metro railway.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. স্বাস্থ্য ও শারীরশিক্ষা (Swasthya o Sharirshiksha) — Jan to Dec
  // =========================================================================
  {
    id: 'health',
    name: 'Health & PE',
    bengaliName: 'স্বাস্থ্য ও শারীরশিক্ষা',
    bookTitle: 'স্বাস্থ্য ও শারীরশিক্ষা',
    accentHex: '#D97706',
    pastelBg: '#FEF3C7',
    pastelText: '#92400E',
    chapters: [
      {
        id: 'hlth-ch1',
        number: 1,
        term: 1,
        monthLabel: 'January – April',
        title: 'Health Protection, Cleanliness & Nutrition',
        bengaliTitle: 'অধ্যায় ১-২: স্বাস্থ্য রক্ষা, পরিচ্ছন্নতা ও পুষ্টি',
        bookName: 'স্বাস্থ্য ও শারীরশিক্ষা · ১ম পর্যায়',
        overview:
          'Personal hygiene, handwashing with soap, balanced diet (সুষম আহার), vitamins, and staying strong and active.',
        visualQuery: 'Healthy diet',
        keyPoints: [
          'Wash hands with soap for 20 seconds before meals and after play',
          'Eat a balanced diet: rice/roti, dal, green veggies, fruits, and clean water',
        ],
        starterQuiz: [
          {
            id: 'h1-q1',
            question: 'How long should we wash our hands with soap to remove germs?',
            options: ['2 seconds', '20 seconds', 'Only with water', 'Never'],
            correctIndex: 1,
            hint: 'Sing "Happy Birthday" twice!',
            explanation: 'Washing hands with soap for 20 seconds removes germs safely.',
          },
        ],
      },
      {
        id: 'hlth-ch2',
        number: 2,
        term: 2,
        monthLabel: 'May – August',
        title: 'Safe Drinking Water & Road Safety',
        bengaliTitle: 'অধ্যায় ৩-৪: পানীয় জল ও নিরাপদ চলাচল',
        bookName: 'স্বাস্থ্য ও শারীরশিক্ষা · ২য় পর্যায়',
        overview:
          'Boiling/filtering drinking water, ORS during dehydration, zebra crossing rules, and traffic signals.',
        visualQuery: 'Traffic light',
        keyPoints: [
          'Red = Stop, Yellow = Get Ready, Green = Go; always cross at Zebra Crossing',
          'Drink clean, covered water to prevent water-borne illness',
        ],
        starterQuiz: [
          {
            id: 'h2-q1',
            question: 'Where should pedestrians cross a busy road?',
            options: ['Anywhere', 'Zebra Crossing', 'Middle of a turn', 'Between buses'],
            correctIndex: 1,
            hint: 'Look for the black-and-white stripes!',
            explanation: 'Always use the Zebra Crossing and look left-right-left.',
          },
        ],
      },
      {
        id: 'hlth-ch3',
        number: 3,
        term: 3,
        monthLabel: 'September – December',
        title: 'Sports, Yoga Asanas & Disease Prevention',
        bengaliTitle: 'অধ্যায় ৫-৬: খেলাধুলা, আসন ও রোগ প্রতিরোধ',
        bookName: 'স্বাস্থ্য ও শারীরশিক্ষা · ৩য় পর্যায়',
        overview:
          'Fun outdoor games, simple yoga postures (পদ্মাসন, বৃক্ষাসন), keeping mosquito breeding away (preventing dengue/malaria).',
        visualQuery: 'Yoga',
        keyPoints: [
          'Never let stagnant water collect around home to stop dengue mosquitoes',
          'Daily play, stretching, and good sitting posture keep our spine strong!',
        ],
        starterQuiz: [
          {
            id: 'h3-q1',
            question: 'How can we stop dengue mosquitoes near our home?',
            options: [
              'Leave open water pots',
              'Do not let stagnant water collect',
              'Close all windows forever',
              'Skip playing outside',
            ],
            correctIndex: 1,
            hint: 'Mosquitoes lay eggs in still, uncovered water.',
            explanation: 'Keeping water covered and clearing stagnant water stops mosquitoes.',
          },
        ],
      },
    ],
  },
  // =========================================================================
  // 6. FUTURE SKILL: Money Management & Financial Smarts (টাকা-পয়সার বুদ্ধি)
  // =========================================================================
  {
    id: 'money',
    name: 'Money Smarts',
    bengaliName: 'টাকা-পয়সার বুদ্ধি',
    bookTitle: 'Future Skill · Money Management',
    isFutureSkill: true,
    accentHex: '#0D9488',
    pastelBg: '#CCFBF1',
    pastelText: '#115E59',
    chapters: [
      {
        id: 'mon-ch1',
        number: 1,
        term: 1,
        monthLabel: 'Future Skill · Jan–Apr',
        title: 'Needs vs. Wants & The Magic of Saving',
        bengaliTitle: 'প্রয়োজন বনাম শখ এবং সঞ্চয়ের জাদু',
        bookName: 'Money Management · Level 1',
        overview:
          'Learn the golden rule of smart kids: divide pocket money into Save (সঞ্চয়), Spend (খরচ), and Share (সাহায্য), and know Needs vs. Wants!',
        visualQuery: 'Piggy bank',
        keyPoints: [
          'Need (প্রয়োজন) = food, books, school uniform; Want (শখ) = extra toys or fancy snacks',
          'Smart 3-Jar Rule: Save 40%, Spend 50%, Share 10% of pocket money!',
        ],
        starterQuiz: [
          {
            id: 'mon1-q1',
            question: 'Which of these is a NEED (প্রয়োজন) rather than a WANT (শখ)?',
            options: ['A new video game', 'Healthy lunch & school notebook', 'Expensive toy car', 'Extra candy'],
            correctIndex: 1,
            hint: 'Needs keep us healthy and help us learn every day.',
            explanation: 'Healthy food and school notebooks are Needs; toys and candy are Wants!',
          },
        ],
      },
      {
        id: 'mon-ch2',
        number: 2,
        term: 2,
        monthLabel: 'Future Skill · May–Aug',
        title: 'How Banks, UPI & Compound Growth Work',
        bengaliTitle: 'ব্যাংক, ডিজিটাল পেমেন্ট ও টাকা বাড়ানোর জাদু',
        bookName: 'Money Management · Level 2',
        overview:
          'Understand how banks keep money safe, why saving early multiplies money over time (Compounding), and how to stay safe from online scams!',
        visualQuery: 'Bank',
        keyPoints: [
          'Banks pay Interest (সুদ) as a thank-you when you save money safely',
          'Never share OTP or PIN with anyone — digital safety protects your family!',
        ],
        starterQuiz: [
          {
            id: 'mon2-q1',
            question: 'Should you EVER share a bank OTP or PIN with a stranger on phone?',
            options: ['Yes, if they sound polite', 'NEVER — OTP & PIN are strictly secret', 'Only on weekends', 'Only for free gifts'],
            correctIndex: 1,
            hint: 'An OTP is like the key to your home vault!',
            explanation: 'Never share OTPs or PINs with anyone to keep family money safe.',
          },
        ],
      },
      {
        id: 'mon-ch3',
        number: 3,
        term: 3,
        monthLabel: 'Future Skill · Sep–Dec',
        title: 'Kid Entrepreneur: Solving Problems & Smart Budgeting',
        bengaliTitle: 'ছোট্ট উদ্যোক্তা: সমস্যা সমাধান ও স্মার্ট বাজেট',
        bookName: 'Money Management · Level 3',
        overview:
          'How young creators turn creative ideas into value, calculate Cost vs. Profit, and plan a fun mini budget for a school fair!',
        visualQuery: 'Entrepreneurship',
        keyPoints: [
          'Profit (লাভ) = Selling Price − Cost Price (creating real value for people)',
          'Planning a budget before shopping stops impulse spending!',
        ],
        starterQuiz: [
          {
            id: 'mon3-q1',
            question: 'If you make handmade bookmarks costing ₹30 and sell them for ₹50, what is your profit?',
            options: ['₹10', '₹20', '₹30', '₹80'],
            correctIndex: 1,
            hint: 'Profit = Selling Price − Cost Price.',
            explanation: '₹50 − ₹30 = ₹20 profit!',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 7. FUTURE SKILL: Mind & Psychology (মন ও সাইকোলজি)
  // =========================================================================
  {
    id: 'psychology',
    name: 'Mind & Psychology',
    bengaliName: 'মন ও সাইকোলজি',
    bookTitle: 'Future Skill · Psychology & Mindset',
    isFutureSkill: true,
    accentHex: '#E11D48',
    pastelBg: '#FFE4E6',
    pastelText: '#9F1239',
    chapters: [
      {
        id: 'psy-ch1',
        number: 1,
        term: 1,
        monthLabel: 'Future Skill · Jan–Apr',
        title: 'Super Focus, Memory Palace & Beating Exam Fear',
        bengaliTitle: 'সুপার মনোযোগ, মেমরি টেকনিক ও পরীক্ষার ভয় জয়',
        bookName: 'Mind & Psychology · Level 1',
        overview:
          'Train your brain like a superhero! Learn the 20-minute focus trick, turning boring facts into colorful stories, and calm breathing before tests.',
        visualQuery: 'Human brain',
        keyPoints: [
          'The brain remembers pictures & funny stories 5× faster than rote memorizing!',
          'Box Breathing (4s in, 4s hold, 4s out) calms nervous butterflies instantly',
        ],
        starterQuiz: [
          {
            id: 'psy1-q1',
            question: 'What is the smartest way to remember a hard Science chapter?',
            options: [
              'Read it angrily 20 times',
              'Picture it like a story & explain it aloud in your own words',
              'Skip sleeping at night',
              'Give up immediately',
            ],
            correctIndex: 1,
            hint: 'Teaching a topic aloud in your own words makes your brain lock it in!',
            explanation: 'Visualizing and explaining aloud builds deep, long-lasting memory.',
          },
        ],
      },
      {
        id: 'psy-ch2',
        number: 2,
        term: 2,
        monthLabel: 'Future Skill · May–Aug',
        title: 'Managing Anger, Feelings & Understanding Others (Empathy)',
        bengaliTitle: 'রাগ কমানো, অনুভূতি বোঝা ও সহানুভূতি (Empathy)',
        bookName: 'Mind & Psychology · Level 2',
        overview:
          'Understand why our brain feels angry or sad, how to pause for 5 seconds before reacting, and how reading others’ feelings makes you a great leader!',
        visualQuery: 'Empathy',
        keyPoints: [
          'All feelings (happy, sad, angry) are normal — how we ACT is our superpower!',
          'Empathy means stepping into a friend’s shoes to understand how they feel',
        ],
        starterQuiz: [
          {
            id: 'psy2-q1',
            question: 'When you feel suddenly angry at a friend, what helps your brain most first?',
            options: [
              'Shout loudly right away',
              'Pause, take 3 deep breaths, then talk calmly',
              'Break a pencil',
              'Hide forever',
            ],
            correctIndex: 1,
            hint: 'Give your calm thinking brain 5 seconds to wake up!',
            explanation: 'Taking 3 deep breaths calms the amygdala so you respond wisely.',
          },
        ],
      },
      {
        id: 'psy-ch3',
        number: 3,
        term: 3,
        monthLabel: 'Future Skill · Sep–Dec',
        title: 'Growth Mindset: Turning Mistakes Into Superpowers',
        bengaliTitle: 'গ্রোথ মাইন্ডসেট: ভুল থেকেই বড়ো সাফল্য',
        bookName: 'Mind & Psychology · Level 3',
        overview:
          'Replace "I cannot do this" with "I cannot do this YET!" Discover how every scientist, athlete, and inventor grows brain connections through practice.',
        visualQuery: 'Neuron',
        keyPoints: [
          'Magic word "YET": "I do not know fractions YET — I am learning!"',
          'Mistakes are brain workouts that make your neurons stronger',
        ],
        starterQuiz: [
          {
            id: 'psy3-q1',
            question: 'Which sentence shows a strong Growth Mindset?',
            options: [
              'I am bad at math forever.',
              'This sum is tricky right now, let me try another way!',
              'I will never try hard questions.',
              'Mistakes mean I failed.',
            ],
            correctIndex: 1,
            hint: 'Look for curiosity and willingness to practice!',
            explanation: 'A Growth Mindset sees tricky problems as a chance to grow smarter.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 8. FUTURE SKILL: Future Science, AI & Speed Math (ভবিষ্যতের বিজ্ঞান, এআই ও লজিক)
  // =========================================================================
  {
    id: 'future_tech',
    name: 'AI, Future Sci & Logic',
    bengaliName: 'ভবিষ্যতের বিজ্ঞান ও এআই',
    bookTitle: 'Future Skill · AI, Tech & Speed Math',
    isFutureSkill: true,
    accentHex: '#4F46E5',
    pastelBg: '#E0E7FF',
    pastelText: '#312E81',
    chapters: [
      {
        id: 'ft-ch1',
        number: 1,
        term: 1,
        monthLabel: 'Future Skill · Jan–Apr',
        title: 'How AI, Robots & Coding Logic Think',
        bengaliTitle: 'এআই, রোবট ও কোডিং লজিক কীভাবে কাজ করে',
        bookName: 'Future Tech · Level 1',
        overview:
          'Go beyond textbooks! Learn how Artificial Intelligence learns from patterns, what an Algorithm (step-by-step recipe) is, and how to use AI wisely and safely.',
        visualQuery: 'Robot',
        keyPoints: [
          'An Algorithm is just clear step-by-step instructions — like a recipe for Maggi!',
          'AI learns patterns from examples, but human curiosity & kindness always lead!',
        ],
        starterQuiz: [
          {
            id: 'ft1-q1',
            question: 'What is an "Algorithm" in computer science?',
            options: [
              'A kind of battery',
              'Clear step-by-step instructions to solve a problem',
              'A broken keyboard',
              'A loud speaker',
            ],
            correctIndex: 1,
            hint: 'Just like following step 1, step 2, step 3 in a recipe!',
            explanation: 'An algorithm is an ordered set of steps to complete any task.',
          },
        ],
      },
      {
        id: 'ft-ch2',
        number: 2,
        term: 2,
        monthLabel: 'Future Skill · May–Aug',
        title: 'Lightning Speed Math & Logic Puzzles',
        bengaliTitle: 'সুপার ফাস্ট মেন্টাল ম্যাথ ও বুদ্ধির ধাঁধা',
        bookName: 'Future Math · Level 2',
        overview:
          'Multiply by 11 in 2 seconds, calculate percentages in your head, spot hidden number patterns, and think like a young Math Olympiad champion!',
        visualQuery: 'Fibonacci sequence',
        keyPoints: [
          'Multiply any 2-digit number by 11 fast: 35 × 11 → put (3+5=8) in middle = 385!',
          'Break hard sums into friendly 10s: 48 + 27 = (48 + 20) + 7 = 75',
        ],
        starterQuiz: [
          {
            id: 'ft2-q1',
            question: 'Using the quick ×11 trick, what is 24 × 11?',
            options: ['244', '264', '254', '284'],
            correctIndex: 1,
            hint: 'Put 2 + 4 = 6 right between 2 and 4!',
            explanation: '2, then (2+4=6), then 4 → 264!',
          },
        ],
      },
      {
        id: 'ft-ch3',
        number: 3,
        term: 3,
        monthLabel: 'Future Skill · Sep–Dec',
        title: 'ISRO Space Missions, Clean Energy & Future Earth',
        bengaliTitle: 'ইসরোর মহাকাশ অভিযান, সৌরশক্তি ও ভবিষ্যতের পৃথিবী',
        bookName: 'Future Science · Level 3',
        overview:
          'Explore Chandrayaan-3 on the Moon’s South Pole, Aditya-L1 studying the Sun, solar cars, and how young inventors protect our planet!',
        visualQuery: 'Chandrayaan-3',
        keyPoints: [
          'India’s Chandrayaan-3 became the first mission to land near the Moon’s South Pole!',
          'Renewable solar & wind power give clean electricity without polluting Earth',
        ],
        starterQuiz: [
          {
            id: 'ft3-q1',
            question: 'Which Indian spacecraft made history landing near the Moon’s South Pole?',
            options: ['Apollo 11', 'Chandrayaan-3', 'Voyager 1', 'Sputnik'],
            correctIndex: 1,
            hint: 'ISRO launched it in 2023!',
            explanation: 'ISRO’s Chandrayaan-3 landed safely near the Moon’s South Pole in August 2023.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 9. FUTURE SKILL: Smart Spoken English & Confidence (স্মার্ট ইংলিশ ও কথা বলার কৌশল)
  // =========================================================================
  {
    id: 'spoken_english',
    name: 'Spoken English Pro',
    bengaliName: 'স্মার্ট স্পোকেন ইংলিশ',
    bookTitle: 'Future Skill · Smart English & Speaking',
    isFutureSkill: true,
    accentHex: '#9333EA',
    pastelBg: '#F3E8FF',
    pastelText: '#6B21A8',
    chapters: [
      {
        id: 'se-ch1',
        number: 1,
        term: 1,
        monthLabel: 'Future Skill · Jan–Apr',
        title: 'Confident Daily English Speaking (Roleplay with Aalo)',
        bengaliTitle: 'প্রতিদিনের স্মার্ট ইংলিশ কথাবার্তা (লাইভ প্র্যাকটিস)',
        bookName: 'Spoken English · Level 1',
        overview:
          'Practice speaking natural, fearless English out loud with Aalo: introducing yourself, talking with teachers, asking polite questions, and describing your day!',
        visualQuery: 'Public speaking',
        keyPoints: [
          'Speak slowly & clearly — fluency comes from speaking aloud every day, not memorizing grammar!',
          'Polite magic phrases: "Could you please explain…", "I think that…", "Thank you for helping!"',
        ],
        starterQuiz: [
          {
            id: 'se1-q1',
            question: 'Which is the most polite way to ask your teacher to repeat something?',
            options: [
              'Say it again!',
              'Excuse me Ma’am, could you please explain that once more?',
              'I didn’t hear you.',
              'Repeat fast.',
            ],
            correctIndex: 1,
            hint: 'Using "Excuse me" and "could you please" sounds smart and respectful!',
            explanation: '"Excuse me, could you please explain that once more?" is polite and confident.',
          },
        ],
      },
      {
        id: 'se-ch2',
        number: 2,
        term: 2,
        monthLabel: 'Future Skill · May–Aug',
        title: 'Storytelling, Stage Confidence & Smart Thinking in English',
        bengaliTitle: 'গল্প বলা, মঞ্চে কথা বলা ও ইংরেজিতে চিন্তা করা',
        bookName: 'Spoken English · Level 2',
        overview:
          'Learn how to speak in front of your whole class without shaking, tell exciting 1-minute stories, and think directly in English!',
        visualQuery: 'Storytelling',
        keyPoints: [
          '3-Part Story Formula: Beginning (Who?), Middle (Problem!), End (Smart Solution!)',
          'Smile, make eye contact, and breathe — confidence grows every time you try!',
        ],
        starterQuiz: [
          {
            id: 'se2-q1',
            question: 'What makes a 1-minute English speech exciting for listeners?',
            options: [
              'Reading silently at the floor',
              'Clear voice, warm smile, and a short real-life example',
              'Speaking as fast as possible',
              'Whispering every word',
            ],
            correctIndex: 1,
            hint: 'Listeners love warmth, clarity, and examples!',
            explanation: 'A clear voice, smile, and relatable example make any speech shine.',
          },
        ],
      },
      {
        id: 'se-ch3',
        number: 3,
        term: 3,
        monthLabel: 'Future Skill · Sep–Dec',
        title: 'Future Vocabulary, Debating Gently & Presenting Ideas',
        bengaliTitle: 'আধুনিক শব্দভাণ্ডার ও সুন্দরভাবে নিজের মত প্রকাশ',
        bookName: 'Spoken English · Level 3',
        overview:
          'Upgrade simple words ("very good" → "brilliant", "very big" → "enormous") and learn how to share your ideas respectfully in group discussions.',
        visualQuery: 'Dictionary',
        keyPoints: [
          'Power word upgrades: very happy → delighted, very smart → brilliant, very curious → eager',
          'Disagree politely: "I see your point, and I also think…"',
        ],
        starterQuiz: [
          {
            id: 'se3-q1',
            question: 'Which word is a smarter upgrade for "very big"?',
            options: ['Tiny', 'Enormous', 'Quiet', 'Slow'],
            correctIndex: 1,
            hint: 'Think of an elephant or the ocean!',
            explanation: '"Enormous" means very big and makes your English sound expressive.',
          },
        ],
      },
    ],
  },
];

export const SMART_DAILY_ROUTINE: SmartRoutineItem[] = [
  {
    id: 'rt-1',
    timeLabel: '4:00 PM',
    durationLabel: '20m',
    title: 'Amar Ganit + Speed Math',
    bengaliTitle: 'আমার গণিত + দ্রুত অঙ্ক',
    subjectId: 'math',
    chapterId: 'math-ch1',
  },
  {
    id: 'rt-2',
    timeLabel: '4:20 PM',
    durationLabel: '15m',
    title: 'Smart Spoken English',
    bengaliTitle: 'স্মার্ট স্পোকেন ইংলিশ',
    subjectId: 'spoken_english',
    chapterId: 'se-ch1',
    isFutureSkill: true,
  },
  {
    id: 'rt-3',
    timeLabel: '4:35 PM',
    durationLabel: '15m',
    title: 'Patabahar (Bengali)',
    bengaliTitle: 'পাতাবাহার (বাংলা সাহিত্য)',
    subjectId: 'bengali',
    chapterId: 'ben-ch1',
  },
  {
    id: 'rt-4',
    timeLabel: '4:50 PM',
    durationLabel: '15m',
    title: 'Butterfly (WBBSE English)',
    bengaliTitle: 'বাটারফ্লাই (ইংরেজি বই)',
    subjectId: 'english',
    chapterId: 'eng-ch0',
  },
  {
    id: 'rt-5',
    timeLabel: '5:10 PM',
    durationLabel: '15m',
    title: 'Money Management Smarts',
    bengaliTitle: 'টাকা-পয়সার বুদ্ধি (Money)',
    subjectId: 'money',
    chapterId: 'mon-ch1',
    isFutureSkill: true,
  },
  {
    id: 'rt-6',
    timeLabel: '5:25 PM',
    durationLabel: '15m',
    title: 'Amader Poribesh (Science & EVS)',
    bengaliTitle: 'আমাদের পরিবেশ (বিজ্ঞান)',
    subjectId: 'science',
    chapterId: 'sci-ch1',
  },
  {
    id: 'rt-7',
    timeLabel: '5:40 PM',
    durationLabel: '15m',
    title: 'Future Science, AI & Logic',
    bengaliTitle: 'ভবিষ্যতের বিজ্ঞান ও এআই',
    subjectId: 'future_tech',
    chapterId: 'ft-ch1',
    isFutureSkill: true,
  },
  {
    id: 'rt-8',
    timeLabel: '5:55 PM',
    durationLabel: '10m',
    title: 'Mind & Psychology',
    bengaliTitle: 'মন ও সাইকোলজি (ফোকাস ও শান্তি)',
    subjectId: 'psychology',
    chapterId: 'psy-ch1',
    isFutureSkill: true,
  },
];

export function getSubjectById(id: SubjectId): SubjectData {
  return WBBSE_CLASS_5_SUBJECTS.find((s) => s.id === id) ?? WBBSE_CLASS_5_SUBJECTS[0];
}

/**
 * Dynamically binds each Smart Routine slot to the student's next uncompleted chapter
 * in that subject, and highlights the exact next incomplete routine step so study always
 * resumes right where they left off (and advances automatically after each full cycle).
 */
export function resolveSmartRoutine(
  completedChapterIds: string[],
  completedRoutineStepIds: string[]
): ResolvedRoutineItem[] {
  let foundNextUp = false;

  return SMART_DAILY_ROUTINE.map((slot) => {
    const subj = getSubjectById(slot.subjectId);
    const isDoneInCycle = completedRoutineStepIds.includes(slot.id);

    // Pick the first uncompleted chapter for this subject; if all completed, use the last chapter
    const nextChapter =
      subj.chapters.find((ch) => !completedChapterIds.includes(ch.id)) ??
      subj.chapters[subj.chapters.length - 1];

    // If this routine step was already done in this cycle, display the most recently completed chapter of this subject (or fallback)
    let targetChapter = nextChapter;
    if (isDoneInCycle) {
      const doneForSubj = subj.chapters.filter((ch) => completedChapterIds.includes(ch.id));
      if (doneForSubj.length > 0) {
        targetChapter = doneForSubj[doneForSubj.length - 1];
      }
    }

    const isNextUp = !isDoneInCycle && !foundNextUp;
    if (isNextUp) foundNextUp = true;

    return {
      ...slot,
      chapterId: targetChapter.id,
      targetChapter,
      isDoneInCycle,
      isNextUp,
    };
  });
}

