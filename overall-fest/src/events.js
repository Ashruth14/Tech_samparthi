export const MAIL = 'nnrgcsepaperpresentation@gmail.com';
export const UPI_ID = '6281345910@ptsbi';
export const PAYEE_NAME = 'Rakam Sai Dhanush Kumar';

// Official Faculty Members by event (Names & designation only — no phone numbers)
export const EVENT_FACULTY_COORDINATORS = {
  'paper-presentation': [
    ['Mr. M Vijayakanth', 'Assistant Professor, CSE · Coordinator'],
    ['Mrs. V Mounica', 'Assistant Professor, CSE · Coordinator'],
    ['Mrs. K Sruthi', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. Murthujavali', 'Assistant Professor, CSE · Coordinator'],
  ],
  'pro-champs': [
    ['Mr. V Satish', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. B. Lokesh', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. T. Madhu', 'Associate Professor, CSE · Member'],
    ['Mr. B. Durga Prasad', 'Assistant Professor, CSE · Member'],
  ],
  'app-expo': [
    ['Mrs. N. Shravani', 'Assistant Professor, CSE · Coordinator'],
    ['Mrs. B. Manasa', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. K. Neelesh', 'Assistant Professor, CSE · Member'],
  ],
  'mind-freak': [
    ['Ms. E Babina', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. M Praneeth', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. A. Sridhar Reddy', 'Assistant Professor, CSE · Member'],
  ],
  cluetron: [
    ['Mr. Ch Ravi', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. Shaik Asif', 'Assistant Professor, CSE · Coordinator'],
  ],
  'tech-trio': [
    ['Mr. S Srikanth Reddy', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. Syed Noor Ahmed', 'Assistant Professor, CSE · Coordinator'],
  ],
  technova: [
    ['Mr. M. Hari Prasad', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. V. Shiva Kumar', 'Assistant Professor, CSE · Coordinator'],
  ],
  esports: [
    ['Mr. Newton', 'Assistant Professor, CSE · Coordinator'],
    ['Mr. Naresh', 'Assistant Professor, CSE · Coordinator'],
  ],
};

export const EVENT_STUDENT_COORDINATORS = {
  'paper-presentation': [
    ['B Akshara', '6304293390', 'IV CSE A'],
    ['ND Lokesh', '6304318353', 'IV CSE B'],
    ['R Sai Dhanush', '6281345910', 'IV CSE C'],
    ['P Srihitha', '7981876041', 'IV IT A'],
  ],
  'pro-champs': [
    ['Belde Karthik', '8978885089', 'IV CSE-A'],
    ['Menni Mohana Rama Krishna', '7013191063', 'III CSE-C'],
    ['Kota Bhanu Akshaya Reddy', '6303470657', 'III CSE-C'],
    ['Chalkapalli Pennidhi Ram', '8121486053', 'III CSE-A'],
  ],
  'app-expo': [
    ['K. Gnaneshwar Reddy', '9059778259', 'IV CSE-B'],
    ['K. Shyam', '7032338483', 'IV CSE-B'],
    ['Balla Bharath Kumar', '6302654082', 'III CSE-A'],
    ['Ushanpriya', '7386406349', 'III CSE-A'],
  ],
  'mind-freak': [
    ['Shaik Raziya Begum', '8074802840', 'III CSE-D'],
    ['K. Bharathwaz Reddy', '6305277679', 'III CSE-B'],
    ['T. Kamalakar Reddy', '7207421915', 'III CSE-E'],
    ['Anjali', '8688385374', 'II CSE-E'],
  ],
  cluetron: [
    ['Ajay Kumar', '9966599000', 'III-CSE-D'],
    ['G. Vignesh', '9182242866', 'III-CSE-B'],
    ['M. Sahithi Reddy', '9493847659', 'II CSE-D'],
    ['Jyosna', '9390804738', 'II CSE-D'],
  ],
  'tech-trio': [
    ['Manikanta', '7601023545', 'IV IT'],
    ['N. Shivani', '7674082242', 'III CSE-C'],
    ['L. Sharanya', '7396837679', 'II CSE-C'],
    ['M. Bhargavi', '9063270088', 'II CSE-C'],
  ],
  technova: [
    ['D. Saikumar', '9014765638', 'IV-CSE-C'],
    ['P. Deepak', '6309562519', 'IV-CSE-C'],
    ['Thaduri Vamshi', '6309510906', 'III CSE-D'],
    ['Telugu Akhil', '8688273194', 'III CSE-D'],
  ],
  esports: [
    ['Manchikatla Abhiram', '9390409410', 'III CSE-C'],
    ['B. Raghavendra', '7995189702', 'III CSE-A'],
    ['C. Venkata Sai Mohith', '8897446561', 'III CSE-A'],
    ['V. Pranay Reddy', '6302057940', 'II CSE-E'],
  ],
};

export const EVENTS = {
  'paper-presentation': {
    num: '01',
    name: 'Paper Presentation',
    badge: 'Team of up to 2',
    category: 'technical',
    featured: true,
    feeShort: '₹400',
    feeSub: 'for 2 participants',
    amount: 400,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College Seminar Hall',
    roundsSummary: 'Shortlist + 8+2 min Oral',
    recognitionSummary: '1st, 2nd & 3rd Awards',
    tagline: 'Present your research on any CSE topic to a panel of judges.',
    heroIntro:
      'Present your research. Share your perspective. Submit an IEEE-format paper on any CSE-related topic and present before an expert panel at TECH SAMPRATHI 2K27.',
    chips: ['₹400 / team of 2', 'IEEE .docx Format', '8 min + 2 min Q&A', 'Cross-College Teams Allowed'],
    aboutTitle: 'Ideas that move technology forward.',
    aboutLead:
      'Hosted by the Department of Computer Science & Engineering, School of Engineering, NNRG. Teams may consist of participants from different colleges.',
    metrics: [
      { k: 'Team Format', v: 'Max. 2', t: 'Participants per paper', d: 'Teams may consist of participants from different colleges.' },
      { k: 'Registration Fee', v: '₹400/-', t: 'For 2 participants', d: 'Complete UPI payment and submit UTR with payment screenshot.' },
      { k: 'Presentation', v: '8 + 2', t: 'Minutes per team', d: '8 minutes for presentation and 2 minutes for Q&A session.' },
    ],
    maxTeam: 2,
    reqMembers: 2,
    sections: [
      {
        id: 'dates',
        nav: 'Dates',
        tag: 'Plan Ahead',
        title: 'Important deadlines & venue',
        dark: true,
        metrics: [
          { k: 'Full Paper · Email', v: '18 JAN 2027', t: 'Submission deadline', d: `Email abstract & full paper (.docx) to ${MAIL}.` },
          { k: 'Registration Payment', v: '22 JAN 2027', t: 'Payment deadline', d: 'Last date for completing ₹400 registration payment.' },
          { k: 'Oral Presentation File', v: '29 JAN 2027', t: 'Final PPT deadline', d: 'Final presentation slides accepted only in .pptx format.' },
        ],
        notice: 'Event Day: 29 January 2027 · Venue: NNRG College Seminar Hall',
      },
      {
        id: 'guidelines',
        nav: 'Guidelines',
        tag: 'Rules for Presenters',
        title: 'General event guidelines',
        cards: [
          {
            tag: 'Submission & Review',
            title: 'Participation & selection rules',
            list: [
              'A maximum of 2 participants per paper is permitted.',
              'Teams may consist of participants from different colleges.',
              'The paper must be prepared in IEEE document format.',
              'Papers can be submitted on any topic related to CSE.',
              'Participants must submit a soft copy of the paper along with the abstract.',
              'Front page must include the title at the top, followed by names, contact numbers, email IDs, and college name.',
              'Abstract submission email must include the abstract, references, email ID, and mobile number.',
              'After review by a panel of judges, selected papers will be notified via email.',
            ],
          },
          {
            tag: 'Presentation Day',
            title: 'On-stage rules & compliance',
            list: [
              'All participants must bring a hard copy of the paper on the day of the event.',
              'Selected participants get 8 minutes for presentation and 2 minutes for Q&A.',
              'Videos (if any) are permitted but must be included within the given time limit.',
              'Time limit must be strictly followed; exceeding it may result in mark deduction.',
              'Violation of any rule may result in rejection of the paper.',
              'The decision of the judges is final; no arguments or appeals will be entertained.',
              'All participants will receive participation certificates.',
            ],
          },
        ],
      },
      {
        id: 'paper-format',
        nav: 'Paper Format',
        tag: 'Submission Specifications',
        title: 'Paper structure & PPT rules',
        cards: [
          {
            tag: 'Paper Requirements',
            title: '250-word abstract · Max 15 pages · .docx',
            ordered: true,
            list: [
              'Index',
              'List of Figures',
              'List of Tables',
              'Abstract (max 250 words)',
              'Introduction',
              'Point-wise description of the subject',
              'Conclusion',
              'Results',
              'References',
            ],
          },
          {
            tag: 'Oral Presentation (.pptx)',
            title: 'Slide rules & required slides',
            list: [
              'Minimum font size 18; slide titles around 40; first-level bullets at least 28.',
              'Maximum 8–9 lines per slide; avoid full sentences or paragraphs; highlight keywords.',
              'Prefer figures, diagrams, and clear graphs visible from the last rows.',
              'Do not read directly from the slides; final file must be .pptx format.',
              'Required deck: 1 Background slide, 1 Hypothesis & Objectives slide, 1 Methodology slide, 4–5 Results & Key Findings slides, 1 Conclusions slide.',
            ],
          },
        ],
        notice: `Email your abstract, full paper (.docx), and PPT (.pptx) to ${MAIL}. Cover page must precede the paper with title, author names, college names, contact numbers, and email IDs.`,
      },
      {
        id: 'awards',
        nav: 'Awards',
        tag: 'Recognition',
        title: 'Awards & certificates',
        metrics: [
          { k: 'First Place', v: '1st', t: 'Highest final score', d: '1st place award presented to top scoring team.' },
          { k: 'Second Place', v: '2nd', t: 'Second highest score', d: '2nd place award presented to runner-up team.' },
          { k: 'Third Place', v: '3rd', t: 'Third highest score', d: '3rd place award presented to third-place team.' },
        ],
        notice: 'All participants receive participation certificates.',
      },
    ],
  },

  'pro-champs': {
    num: '02',
    name: 'Pro Champs',
    badge: 'Individual · C Programming',
    category: 'technical',
    featured: false,
    feeShort: '₹100',
    feeSub: 'per participant',
    amount: 100,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: '3 Rounds (MCQ, Debug, Code)',
    recognitionSummary: 'Top 2 Appreciation Certs',
    tagline: 'Quiz, debug, and code in C across three progressive rounds.',
    heroIntro:
      'Three competitive rounds testing your command of C: objective MCQs, debugging faulty programs, and building solutions to pass test cases.',
    chips: ['Individual Entry Only', '₹100 / participant', '3 Rounds', 'Participation Certificate'],
    aboutTitle: 'Where your C skills get tested.',
    aboutLead:
      'Pro Champs is an individual C programming competition at TECH SAMPRATHI 2K27, hosted by the Department of CSE, NNRG.',
    metrics: [
      { k: 'Format', v: 'Solo', t: 'Individual participation only', d: 'Every participant competes independently.' },
      { k: 'Participation Fee', v: '₹100', t: 'Per participant', d: 'Pay via UPI and submit transaction details.' },
      { k: 'Competition', v: '3 Rounds', t: 'MCQ, Debug, Build', d: 'Top-performing participants qualify through each stage.' },
    ],
    maxTeam: 1,
    reqMembers: 1,
    sections: [
      {
        id: 'schedule',
        nav: 'Schedule',
        tag: 'Plan Ahead',
        title: 'Event schedule',
        dark: true,
        metrics: [
          { k: 'Event Date', v: 'TBA', t: 'Schedule to be announced', d: 'Exact slot will be shared with registered participants.' },
          { k: 'Eligibility', v: 'Individual', t: 'Solo entry only', d: '1 participant per registration.' },
          { k: 'Certificates', v: 'All', t: 'Participation certificate', d: 'Every participant receives a participation certificate.' },
        ],
      },
      {
        id: 'rounds',
        nav: 'Rounds',
        tag: 'Competition Format',
        title: 'Three rounds, one champion',
        rounds: [
          {
            tag: 'Round – 1',
            title: 'Objective Type Questions on C',
            list: [
              'Participants will be given multiple-choice questions based on the C programming language.',
              'Each question consists of four options from which participants must choose the correct answer.',
              'The top-performing participants will qualify for the next round.',
            ],
          },
          {
            tag: 'Round – 2',
            title: 'Debugging of Given Program',
            list: [
              'Participants will be provided with a program containing errors.',
              'They must identify and correct the errors to ensure the program executes correctly.',
              'Evaluation is based on the number of errors identified and fixed, as well as correctness of the final output.',
            ],
          },
          {
            tag: 'Round – 3',
            title: 'Developing a Program & Test Cases',
            list: [
              'Participants will be given a problem statement along with a set of test cases.',
              'They must develop a program that successfully passes all the given test cases.',
              'Evaluation is based on correctness, efficiency, and adherence to coding standards.',
            ],
          },
        ],
      },
      {
        id: 'awards',
        nav: 'Awards',
        tag: 'Recognition',
        title: 'Prizes & certificates',
        metrics: [
          { k: 'Prizes', v: 'Top 2', t: 'Appreciation certificates', d: 'The top two participants will be awarded appreciation certificates.' },
          { k: 'All Entrants', v: '100%', t: 'Participation certificate', d: 'All participants will receive a participation certificate.' },
          { k: 'Entry Fee', v: '₹100', t: 'Per participant', d: 'Individual participation only.' },
        ],
      },
    ],
  },

  'app-expo': {
    num: '03',
    name: 'App Expo',
    badge: 'Team of 2',
    category: 'technical',
    featured: false,
    feeShort: '₹200',
    feeSub: 'per team',
    amount: 200,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: '1 Round (8+2 min Pitch)',
    recognitionSummary: 'Top 2 Team Certificates',
    tagline: 'Pitch an application or an innovative idea in a single round.',
    heroIntro:
      'The primary objective of App Expo is to bring out the innovative ideas of students. Present your application or concept in a focused 10-minute pitch.',
    chips: ['Exactly 2 Members', '₹200 / team', 'Single Round', '8 min + 2 min Queries'],
    aboutTitle: 'Show the world your idea.',
    aboutLead:
      'Present an application or an innovative idea in a single-round showcase at TECH SAMPRATHI 2K27.',
    metrics: [
      { k: 'Team Format', v: '2', t: 'Members per team', d: 'Each team must have exactly 2 members.' },
      { k: 'Participation Fee', v: '₹200/-', t: 'Per team', d: 'Submit UPI payment details during registration.' },
      { k: 'Time Split', v: '8 + 2', t: '10 minutes total', d: '8 minutes for presentation and 2 minutes for queries and discussion.' },
    ],
    maxTeam: 2,
    reqMembers: 2,
    sections: [
      {
        id: 'schedule',
        nav: 'Schedule',
        tag: 'Plan Ahead',
        title: 'Event schedule',
        dark: true,
        metrics: [
          { k: 'Event Date', v: 'TBA', t: 'Schedule to be announced', d: 'Slot details will be shared with registered teams.' },
          { k: 'Rounds', v: '1 Round', t: 'Direct showcase', d: 'The event consists of only one round.' },
          { k: 'Total Time', v: '10 min', t: '8 min pitch + 2 min Q&A', d: 'Strict adherence to the 10-minute slot.' },
        ],
      },
      {
        id: 'guidelines',
        nav: 'Guidelines',
        tag: 'Event Rules',
        title: 'General guidelines',
        cards: [
          {
            tag: 'Format & Eligibility',
            title: 'Team & round rules',
            ordered: true,
            list: [
              'The event will consist of only one round.',
              'Each team must have exactly 2 members.',
              'Teams are required to present an application or an innovative idea.',
              'Total presentation time is 10 minutes: 8 minutes for presentation, 2 minutes for queries and discussion.',
            ],
          },
          {
            tag: 'Recognition',
            title: 'Prizes & certificates',
            list: [
              'The top two teams will be awarded certificates.',
              'All participants will receive a participation certificate.',
            ],
          },
        ],
      },
    ],
  },

  'mind-freak': {
    num: '04',
    name: 'Mind Freak',
    badge: 'Team of 2–3 · Quiz',
    category: 'technical',
    featured: false,
    feeShort: '₹300',
    feeSub: 'per team',
    amount: 300,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: '2 Rounds (50 MCQs + Rapid Fire)',
    recognitionSummary: 'Top 2 Appreciation Certs',
    tagline: 'A 50-question core-subject quiz and a rapid-fire finale.',
    heroIntro:
      'Fifty MCQs framed from core subjects with automatic scoring and a live leaderboard, followed by a rapid-fire round for the top 15 teams.',
    chips: ['2–3 Members / Team', '₹300 / team', '50 MCQs + Rapid Fire', 'Top 15 Advance'],
    aboutTitle: 'Fast minds. Faster answers.',
    aboutLead:
      'Mind Freak challenges speed and accuracy across core computer science subjects across two monitored rounds.',
    metrics: [
      { k: 'Team Format', v: '2–3', t: 'Participants per team', d: 'Register as a team of 2 or 3 members.' },
      { k: 'Participation Fee', v: '₹300', t: 'Per team', d: 'Complete payment via UPI before submitting entry.' },
      { k: 'Round 1 Quiz', v: '50 MCQs', t: 'Top 15 advance', d: 'Typically 60 seconds per question; live leaderboard.' },
    ],
    maxTeam: 3,
    reqMembers: 2,
    sections: [
      {
        id: 'rounds',
        nav: 'Rounds',
        tag: 'Competition Format',
        title: 'Two rounds, zero pauses',
        dark: true,
        rounds: [
          {
            tag: 'Round – 1',
            title: 'Quiz Round (50 MCQs)',
            list: [
              '50 multiple-choice questions framed from core subjects.',
              'Fixed time limit per question, typically 60 seconds.',
              'Automatic scoring evaluates responses with instant results and live leaderboard.',
              'Ties resolved using a bonus question or fastest-finger-first rule.',
              'Top 15 teams advance to Round 2.',
            ],
          },
          {
            tag: 'Round – 2',
            title: 'Rapid Fire Round',
            list: [
              'Questions must be answered quickly, usually within 10–30 seconds.',
              'No long pauses between questions to maintain momentum.',
              'Both speed and accuracy are considered.',
              'Incorrect answers, even if given quickly, receive no marks.',
              'Leaderboard/rankings displayed to encourage competitive performance.',
            ],
          },
        ],
      },
      {
        id: 'guidelines',
        nav: 'Guidelines',
        tag: 'Event Guidelines',
        title: 'Registration, fair play & awards',
        cards: [
          {
            tag: 'Registration & Fair Play',
            title: 'Conduct rules',
            list: [
              'Sign-Up: Participants must register in advance, if required.',
              'Time Awareness: Be aware of the time zone and ensure timely participation.',
              'Login: Teams must log in before the quiz begins to avoid last-minute issues.',
              'Fair Play: Use of external sources (search engines, books, or assistance from others) is strictly prohibited.',
              'Monitoring: The quiz may be monitored by organizers to ensure fair conduct.',
            ],
          },
          {
            tag: 'Recognition',
            title: 'Prizes & certificates',
            list: [
              'The top two teams will be awarded appreciation certificates.',
              'All participants will receive a participation certificate.',
            ],
          },
        ],
      },
    ],
  },

  esports: {
    num: '05',
    name: 'Esports',
    badge: 'Team of 4 / Solo TDM · Online',
    category: 'non-technical',
    featured: false,
    feeShort: '₹400',
    feeSub: 'squad · ₹100 solo TDM',
    amount: 400,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'Online (BYO Device & Net)',
    roundsSummary: '80 Team Slots',
    recognitionSummary: 'Top 2 Team Certificates',
    tagline: 'An online competitive tournament capped at 80 team slots.',
    heroIntro:
      'Squad up for an 80-team online tournament or enter Solo Player (TDM). Bring your own device and internet connection.',
    chips: ['80 Slots Only', '₹400 Squad / ₹100 Solo TDM', 'Online Mode', 'BYO Device & Internet'],
    aboutTitle: 'Squad up. Play to win.',
    aboutLead:
      'Esports is an online tournament at TECH SAMPRATHI 2K27 open exclusively to registered players across 80 competitive team slots.',
    metrics: [
      { k: 'Team Size', v: '4 / Solo', t: 'Squad or Solo TDM', d: '4 players per team, or solo entry for TDM.' },
      { k: 'Entry Fee', v: '₹400 / ₹100', t: 'Team / Solo TDM', d: '₹400/- per team of 4 · ₹100/- solo TDM entry.' },
      { k: 'Total Slots', v: '80 Teams', t: 'Limited registration', d: 'Only 80 slots are available; registered players only.' },
    ],
    maxTeam: 4,
    reqMembers: 4,
    entryOptions: [
      { label: 'Team of 4 (₹400)', amount: 400, minMembers: 4 },
      { label: 'Solo player, TDM (₹100)', amount: 100, minMembers: 1 },
    ],
    sections: [
      {
        id: 'entry',
        nav: 'Entry Options',
        tag: 'Tournament Slots',
        title: 'Entry options & capacity',
        dark: true,
        metrics: [
          { k: 'Team Entry', v: '₹400/-', t: 'Squad of 4 players', d: 'Full 4-player squad registration.' },
          { k: 'Solo TDM', v: '₹100/-', t: 'Single player entry', d: 'Individual entry fee for TDM mode.' },
          { k: 'Capacity', v: '80 Slots', t: 'Online tournament', d: '80 teams total will compete in the event.' },
        ],
      },
      {
        id: 'rules',
        nav: 'Rules',
        tag: 'Event Details & Rules',
        title: 'Mandatory online rules',
        cards: [
          {
            tag: 'Match Requirements',
            title: 'Online participation rules',
            ordered: true,
            list: [
              'This is an online event.',
              'Internet connectivity will not be provided by the management, and organizers are not responsible for technical issues.',
              'Participants must bring their own devices.',
              'Only registered players are allowed to participate.',
              'A total of 80 teams will compete in the event.',
            ],
          },
          {
            tag: 'Prizes & Certificates',
            title: 'Awards',
            list: [
              'The top two teams will be awarded certificates.',
              'All participants will receive a participation certificate.',
            ],
          },
        ],
      },
    ],
  },

  technova: {
    num: '06',
    name: 'Technova',
    badge: 'Solo or Team of 2',
    category: 'technical',
    featured: false,
    feeShort: '₹200',
    feeSub: 'team · ₹100 individual',
    amount: 200,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: '3 Rounds (Logos, Charades, Blind Code)',
    recognitionSummary: 'Top 2 Cert + Cash Prize',
    tagline: 'Think smart. Play smart — blurred logos, code errors, charades & blind coding.',
    heroIntro:
      'Three high-energy rounds testing rapid recognition, communication, and blind keyboard coding without a monitor. Mobile phones and internet are strictly barred.',
    chips: ['Solo ₹100 / Team of 2 ₹200', '29 & 30 Jan 2027', 'Cash Prize for Top 2', 'Blind Coding Finale'],
    aboutTitle: 'Think smart. Play smart.',
    aboutLead:
      'Technova runs on 29th & 30th Jan 2027 at NNRG College. Register individually or as a team of 2 members.',
    metrics: [
      { k: 'Team Size', v: '1 or 2', t: 'Solo or Team of 2', d: 'Register individually or in a team of 2 members.' },
      { k: 'Registration Fee', v: '₹100 / ₹200', t: 'Solo / Team', d: '₹100/- per individual · ₹200/- per team.' },
      { k: 'Schedule', v: '29 & 30 Jan', t: 'NNRG College', d: 'Top two students win appreciation certificate + cash prize.' },
    ],
    maxTeam: 2,
    reqMembers: 1,
    entryOptions: [
      { label: 'Team of 2 (₹200)', amount: 200, minMembers: 2 },
      { label: 'Individual (₹100)', amount: 100, minMembers: 1 },
    ],
    sections: [
      {
        id: 'rounds',
        nav: 'Rounds',
        tag: 'Competition Format',
        title: 'Three rounds, zero phones',
        dark: true,
        rounds: [
          {
            tag: 'Round 1',
            title: 'Logos, Images and Errors',
            list: [
              'Activities: Guess the blurred logo, guess the app inventor, identify real vs AI-generated images, identify errors in given code.',
              '10 seconds time limit for images and logos; 10 marks per correct answer.',
              'Team discussion is allowed; no external help permitted.',
              'Participants scoring more than 70% proceed to Round 2.',
            ],
          },
          {
            tag: 'Round 2',
            title: 'Word Identification & Drum Charades',
            list: [
              'Identify the word from the given number (20 seconds time limit).',
              'Pick a chit from a box and explain it to your team member through actions / drum charades (1 minute time limit).',
              'Participants scoring more than 50% proceed to Round 3.',
            ],
          },
          {
            tag: 'Round 3',
            title: 'Blind Coding',
            list: [
              'Type the code using a keyboard without using a computer.',
              'Each team gets 2 minutes.',
              'The team that completes the task within the given time wins the round.',
            ],
          },
        ],
      },
      {
        id: 'rules',
        nav: 'Rules',
        tag: 'General Rules & Awards',
        title: 'Regulations & recognition',
        cards: [
          {
            tag: 'Rules & Regulations',
            title: 'Event conduct',
            list: [
              'Register individually or in a team of 2 members.',
              'Highest-scoring teams in Round 1 advance.',
              'Mobile phones and internet access are not allowed.',
              'Any unfair practices lead to disqualification; judges’ decision is final.',
              'Participants must report to the venue on time.',
            ],
          },
          {
            tag: 'Prizes & Certificates',
            title: 'Awards',
            list: [
              'Top two students receive an appreciation certificate with a cash prize.',
              'All participants receive a participant certificate.',
            ],
          },
        ],
      },
    ],
  },

  'tech-trio': {
    num: '07',
    name: 'Tech Trio',
    badge: 'Individual',
    category: 'technical',
    featured: false,
    feeShort: '₹100',
    feeSub: 'per individual',
    amount: 100,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: '3 Rounds (Detective, Twist, Vision)',
    recognitionSummary: 'Top 2 Appreciation Certs',
    tagline: 'Think Smart. Play Smart. Innovate Smart! — output puzzles to real-world pitches.',
    heroIntro:
      'Predict program output, decode scrambled tech clues and emojis, and pitch an innovative solution to a real-world problem in minutes.',
    chips: ['Individual Entry', '₹100 / individual', '29 & 30 Jan 2027', '3-Stage Challenge'],
    aboutTitle: 'Think smart. Innovate smart.',
    aboutLead:
      'Tech Trio runs on 29th & 30th Jan 2027 at NNRG College. Theme: Think Smart. Play Smart. Innovate Smart!',
    metrics: [
      { k: 'Format', v: 'Individual', t: 'Solo registration', d: 'Participants register and compete individually.' },
      { k: 'Registration Fee', v: '₹100', t: 'Per individual', d: 'Submit UPI transaction ID during registration.' },
      { k: 'Schedule', v: '29 & 30 Jan', t: '2027 · NNRG College', d: 'Three rounds: Tech Detective, Tech Twist, Tech Vision.' },
    ],
    maxTeam: 1,
    reqMembers: 1,
    sections: [
      {
        id: 'rounds',
        nav: 'Rounds',
        tag: 'Competition Format',
        title: 'Three rounds, one big idea',
        dark: true,
        rounds: [
          {
            tag: 'Round 1',
            title: 'Tech Detective',
            list: [
              'Activities: Guess the Output of a program, Guess the Technology using clues, Identify Programming Concepts from code snippets.',
              '20-second time limit per question; 10 points per correct answer.',
              'Discussion and external help are strictly not allowed.',
            ],
          },
          {
            tag: 'Round 2',
            title: 'Tech Twist',
            list: [
              'Activities: Decode Scrambled Technical Words, Guess Technology through Emojis, Solve Technical Puzzles.',
              '30-second time limit per challenge (unless announced otherwise); 10 points per correct answer.',
              'Submit answers within time; no hints from other participants allowed.',
            ],
          },
          {
            tag: 'Round 3',
            title: 'Tech Vision',
            list: [
              'Each participant receives a real-world problem and develops an innovative technological solution.',
              'Preparation time: 3–5 minutes; Presentation time: 2–3 minutes.',
              'Evaluated on creativity, technical knowledge, feasibility, and presentation.',
            ],
          },
        ],
      },
      {
        id: 'rules',
        nav: 'Rules',
        tag: 'General Rules & Awards',
        title: 'Regulations & recognition',
        cards: [
          {
            tag: 'General Rules',
            title: 'Event conduct',
            list: [
              'Participants register individually; highest Round 1 scorers qualify.',
              'Mobile phones and internet access are not allowed during challenges.',
              'Any unfair practices may lead to disqualification; judges’ decision is final.',
              'Participants must report to the venue on time.',
            ],
          },
          {
            tag: 'Prizes & Certificates',
            title: 'Awards',
            list: [
              'Top two participants will be awarded an appreciation certificate.',
              'All participants will receive a participation certificate.',
            ],
          },
        ],
      },
    ],
  },
  cluetron: {
    num: '08',
    name: 'Cluetron',
    badge: 'Team of up to 2',
    category: 'non-technical',
    featured: false,
    feeShort: '₹200',
    feeSub: 'per team',
    amount: 200,
    dateSummary: '29 & 30 Jan 2027',
    venue: 'NNRG College',
    roundsSummary: 'Clue Hunt + Rapid Decode',
    recognitionSummary: 'Winners & Certificates',
    tagline: 'Decode technical clues, crack logic trails, and race to the final solution.',
    heroIntro:
      'Step into Cluetron — a high-energy technical clue-hunting and logical deduction challenge where speed, accuracy, and CSE intuition decide the winners.',
    chips: ['Team of up to 2', 'Clue & Logic Challenge', '29–30 Jan 2027', 'Participation Certificates'],
    aboutTitle: 'Follow the trail. Crack the logic.',
    aboutLead:
      'Hosted by the Department of Computer Science & Engineering, School of Engineering, NNRG. Cluetron puts your problem-solving instincts to the test across progressive clue rounds.',
    metrics: [
      { k: 'Event Track', v: 'CLUETRON', t: 'Clue & Logic Arena', d: 'Technical clue-solving and rapid deduction rounds.' },
      { k: 'Student Leads', v: '04', t: 'CSE Coordinators', d: 'Ajay Kumar, G. Vignesh, M. Sahithi Reddy & Jyosna.' },
      { k: 'Recognition', v: 'Top Teams', t: 'Awards & Certificates', d: 'Participation certificates for all registered participants.' },
    ],
    maxTeam: 2,
    reqMembers: 1,
    sections: [
      {
        id: 'rules',
        nav: 'Rules',
        tag: 'Guidelines & Conduct',
        title: 'Event structure & rules',
        cards: [
          {
            tag: 'Format',
            title: 'Challenge guidelines',
            list: [
              'Report to the venue on time as announced by the faculty coordinators.',
              'Follow every clue sequence in order; skipping or sharing clues leads to disqualification.',
              'External help or unfair practices are strictly prohibited.',
              'Complete details and round timings will be briefed on-site by the event coordinators.',
            ],
          },
          {
            tag: 'Awards',
            title: 'Recognition',
            list: [
              'Top-performing teams receive winners recognition and appreciation certificates.',
              'All participants receive official participation certificates.',
              'Judges’ and coordinators’ decisions are final.',
            ],
          },
        ],
      },
    ],
  },
};

export const EVENT_KEYS = Object.keys(EVENTS);
