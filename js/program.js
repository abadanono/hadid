/* The training plan, taken from the 6-day PDF. m = muscle, eq = how the load is counted:
   'load' machine, cable or dumbbell; 'bar' plates on a bar; 'bw' bodyweight plus or minus a load.
   Three lifts are handwritten in the PDF without numbers: wrist curl and reverse curl take the numbers of
   the lift printed above them, the overhead single-arm extension those of the row it was written under. */
const HEAVY = [120, 180], TWO = [120, 120], SHORT = [60, 90], NINETY = [90, 90], MIN = [60, 60];
const x = (id, en, ar, m, sets, lo, hi, rir, rest, more = {}) => ({ id, en, ar, m, sets, lo, hi, rir, rest, eq: 'load', ...more });

export const PLAN = {
  1: {
    en: 'Chest & Triceps A', ar: 'صدر وترايسبس A', subEn: 'Heavy pressing', subAr: 'ضغط ثقيل',
    ex: [
      x('m-bench', 'Barbell Bench Press', 'بنش برس بالبار', 'chest', 3, 5, 8, [1, 2], HEAVY, { eq: 'bar', bar: 20 }),
      x('m-incline', 'Incline Chest Press Machine', 'ضغط صدر علوي على الجهاز', 'chest', 3, 8, 10, [1, 2], TWO),
      x('m-fly', 'Pec-Deck or Flat Cable Fly', 'تفتيح صدر بالجهاز أو الكيبل', 'chest', 3, 12, 15, [0, 2], SHORT),
      x('m-pressdown', 'Cable Triceps Pressdown', 'دفع ترايسبس بالكيبل', 'triceps', 3, 10, 15, [0, 2], SHORT),
      x('m-overhead', 'Overhead Cable Triceps Extension', 'ترايسبس كيبل فوق الرأس', 'triceps', 3, 10, 15, [0, 2], SHORT),
    ],
    cardio: { en: 'Treadmill, steady climb', ar: 'صعود بسرعة ثابتة على جهاز المشي' },
  },
  2: {
    en: 'Back & Biceps A', ar: 'ظهر وبايسبس A', subEn: 'Thickness and lower back', subAr: 'سماكة الظهر وأسفل الظهر',
    ex: [
      x('t-tbar', 'Chest-Supported T-Bar Row', 'سحب تي بار بإسناد الصدر', 'back', 3, 6, 10, [1, 2], HEAVY),
      x('t-onearm', 'One-Arm Cable Row', 'سحب كيبل بيد واحدة', 'back', 3, 8, 12, [1, 2], TWO, { cue: 'hip' }),
      x('t-pulldown', 'Neutral-Grip Lat Pulldown', 'سحب علوي بقبضة محايدة', 'back', 3, 8, 12, [1, 2], TWO),
      x('t-pullover', 'Machine or Cable Pullover', 'بول أوفر بالجهاز أو الكيبل', 'back', 2, 12, 15, [0, 1], SHORT),
      x('t-extension', '45° Weighted Back Extension', 'تمديد ظهر 45° بوزن', 'lowerback', 3, 10, 15, [1, 2], TWO, { cue: 'lowback' }),
      x('t-ezcurl', 'EZ-Bar Curl', 'بايسبس ببار EZ', 'biceps', 3, 8, 12, [1, 2], NINETY, { eq: 'bar', bar: 10 }),
      x('t-inclinecurl', 'Incline Dumbbell Curl', 'بايسبس دمبل على بنش مائل', 'biceps', 2, 10, 15, [0, 2], SHORT),
      x('t-wrist', 'Wrist Curl', 'ثني الرسغ للساعد', 'forearms', 2, 10, 15, [0, 2], SHORT),
    ],
  },
  3: {
    en: 'Shoulders & Core A', ar: 'أكتاف وبطن A', subEn: 'Overhead strength, side delts, traps', subAr: 'قوة الضغط العلوي، كتف جانبي، ترابيس',
    ex: [
      x('w-press', 'Seated Dumbbell or Machine Shoulder Press', 'ضغط أكتاف جالس بالدمبل أو الجهاز', 'frontdelt', 3, 6, 10, [1, 2], HEAVY, { cue: 'shoulder' }),
      x('w-lateral', 'Cable Lateral Raise', 'رفرفة جانبية بالكيبل', 'sidedelt', 4, 12, 20, [0, 2], SHORT),
      x('w-reverse', 'Reverse Pec-Deck', 'فراشة عكسية للكتف الخلفي', 'reardelt', 3, 12, 20, [0, 2], SHORT),
      x('w-shrug', 'Dumbbell or Machine Shrug', 'شرق ترابيس بالدمبل أو الجهاز', 'traps', 3, 10, 15, [1, 2], NINETY),
      x('w-crunch', 'Cable Crunch', 'كرنش بطن بالكيبل', 'core', 3, 10, 15, [1, 2], MIN),
    ],
    cardio: { en: 'Treadmill, incline walk', ar: 'مشي بارتفاع على جهاز المشي' },
  },
  4: {
    en: 'Chest & Triceps B', ar: 'صدر وترايسبس B', subEn: 'Upper and lower chest', subAr: 'أعلى الصدر وأسفله',
    ex: [
      x('h-incline', 'Incline Smith or Barbell Press', 'ضغط صدر علوي سميث أو بار', 'chest', 3, 6, 10, [1, 2], HEAVY, { eq: 'bar', bar: 20 }),
      x('h-flat', 'Flat Machine Chest Press', 'ضغط صدر مستوي على الجهاز', 'chest', 3, 8, 12, [1, 2], TWO),
      x('h-lowfly', 'High-to-Low Cable Fly', 'تفتيح كيبل من فوق لتحت', 'chest', 3, 12, 15, [0, 2], SHORT, { cue: 'lowchest' }),
      x('h-closegrip', 'Close-Grip Machine Press or Dip Machine', 'ضغط قبضة ضيقة أو جهاز المتوازي', 'triceps', 2, 8, 12, [1, 2], TWO),
      x('h-skull', 'Skull Crusher', 'سكل كراشر', 'triceps', 3, 12, 15, [0, 2], SHORT, { eq: 'bar', bar: 10 }),
      x('h-overhead', 'Overhead Single-Arm Triceps Extension', 'ترايسبس فوق الرأس بيد واحدة', 'triceps', 3, 12, 15, [0, 2], SHORT),
    ],
  },
  5: {
    en: 'Back & Biceps B', ar: 'ظهر وبايسبس B', subEn: 'Width and lower-lat isolation', subAr: 'عرض الظهر وأسفل اللاتس',
    ex: [
      x('f-pullup', 'Pull-Up', 'عقلة', 'back', 3, 6, 10, [1, 2], HEAVY, { eq: 'bw' }),
      x('f-iliac', 'Single-Arm 45° Iliac Cable Lat Pulldown', 'سحب كيبل 45° بيد واحدة لأسفل اللاتس', 'back', 3, 10, 15, [1, 2], [90, 120], { cue: 'hip' }),
      x('f-row', 'Chest-Supported Row (Wide Grip)', 'سحب بإسناد الصدر بقبضة واسعة', 'back', 3, 8, 12, [1, 2], TWO),
      x('f-facepull', 'Face Pull', 'فيس بول', 'reardelt', 3, 12, 20, [0, 2], SHORT),
      x('f-straight', 'Straight-Arm Cable Pulldown', 'سحب كيبل بذراع مستقيمة', 'back', 2, 12, 15, [0, 2], SHORT, { cue: 'lean' }),
      x('f-preacher', 'Preacher Curl', 'بايسبس على بنش لاري', 'biceps', 3, 8, 12, [1, 2], NINETY),
      x('f-hammer', 'Hammer Curl', 'هامر كيرل', 'biceps', 2, 10, 15, [0, 2], SHORT),
      x('f-reverse', 'Reverse EZ-Bar Curl', 'بايسبس عكسي ببار EZ', 'forearms', 2, 10, 15, [0, 2], SHORT, { eq: 'bar', bar: 10 }),
    ],
    cardio: { en: 'Treadmill, easy walk', ar: 'مشي خفيف على جهاز المشي' },
  },
  6: {
    en: 'Legs & Delts', ar: 'أرجل وأكتاف', subEn: 'Quads, hamstrings, calves, delt finisher', subAr: 'فخذ أمامي وخلفي، سمانة، ختام أكتاف',
    ex: [
      x('s-squat', 'Hack Squat or Leg Press', 'هاك سكوات أو ليق برس', 'quads', 3, 8, 12, [1, 2], HEAVY),
      x('s-rdl', 'Romanian Deadlift', 'رومانيان ديدلفت', 'hamstrings', 3, 8, 10, [2, 2], HEAVY, { eq: 'bar', bar: 20, cue: 'rdl' }),
      x('s-legcurl', 'Seated Leg Curl', 'ثني أرجل جالس', 'hamstrings', 3, 10, 15, [0, 2], NINETY),
      x('s-extension', 'Leg Extension', 'تمديد أرجل (رفس أمامي)', 'quads', 2, 12, 15, [0, 2], SHORT),
      x('s-calf', 'Standing or Seated Calf Raise', 'رفع سمانة واقف أو جالس', 'calves', 3, 10, 15, [0, 2], SHORT),
      x('s-lateral', 'Dumbbell Lateral Raise', 'رفرفة جانبية بالدمبل', 'sidedelt', 4, 12, 20, [0, 2], SHORT),
      x('s-rear', 'Cable Rear-Delt Fly', 'رفرفة خلفية بالكيبل', 'reardelt', 2, 12, 20, [0, 2], SHORT),
      x('s-yraise', 'Cable Y-Raise', 'رفع Y بالكيبل', 'sidedelt', 2, 12, 15, [0, 2], SHORT),
      x('s-hanging', 'Hanging Knee or Leg Raise', 'رفع ركب أو أرجل معلّق', 'core', 3, 10, 15, [1, 2], MIN, { eq: 'bw' }),
    ],
  },
};

export const MUSCLES = {
  back: ['Back', 'الظهر'], chest: ['Chest', 'الصدر'], triceps: ['Triceps', 'الترايسبس'], biceps: ['Biceps', 'البايسبس'],
  sidedelt: ['Side delts', 'الكتف الجانبي'], reardelt: ['Rear delts', 'الكتف الخلفي'], frontdelt: ['Front delts', 'الكتف الأمامي'], traps: ['Traps', 'الترابيس'],
  quads: ['Quads', 'الفخذ الأمامي'], hamstrings: ['Hamstrings', 'الفخذ الخلفي'], calves: ['Calves', 'السمانة'],
  lowerback: ['Lower back', 'أسفل الظهر'], core: ['Core', 'البطن'], forearms: ['Forearms', 'الساعد'],
};

/* Form cues from the PDF: [title, text] in each language. */
export const CUES = {
  hip: { en: ['Lower lats', 'Keep the elbow tucked and drive it down toward your hip pocket, not behind your back. Stop the pull when the elbow lines up with the torso.'], ar: ['أسفل اللاتس', 'الكوع ملاصق للجسم ويتجه لأسفل نحو جيب الورك، مو خلف الظهر. السحب يوقف لما يصير الكوع بمحاذاة الجذع.'] },
  lowback: { en: ['Lower back', 'Hinge at the hips with a braced neutral spine. Lower into a deep hamstring and back stretch, then extend until the torso aligns with the legs. Do not hyperextend.'], ar: ['أسفل الظهر', 'الثني من الورك مع شد البطن وظهر مستقيم. نزول لين تمدد الفخذ الخلفي والظهر، ثم رفع لين يصير الجذع على خط الأرجل بدون تقوس زائد.'] },
  lowchest: { en: ['Lower chest', 'Slight forward lean, hands meeting in front of the lower abdomen, chest lifted, shoulders depressed.'], ar: ['أسفل الصدر', 'ميلان بسيط للأمام، اليدين تلتقي قدام أسفل البطن، الصدر مرفوع والأكتاف نازلة.'] },
  rdl: { en: ['Romanian deadlift', 'Soft knees, hips travel back, bar stays close to the legs. Stop when the hamstrings are fully stretched. It follows Friday’s back session, so leave 2 reps in reserve.'], ar: ['رومانيان ديدلفت', 'ثني بسيط في الركب، الورك يرجع للخلف، والبار قريب من الأرجل. التوقف لما يتمدد الفخذ الخلفي بالكامل. يجي بعد يوم الظهر، فلازم تبقى عدّتين احتياط.'] },
  shoulder: { en: ['Shoulder protection', 'Front delts get indirect work from all pressing. If the front shoulder feels beaten up, reduce this press by one set before cutting anything else.'], ar: ['حماية الكتف', 'الكتف الأمامي يشتغل مع كل تمارين الضغط. إذا صار متعب، تنقص جولة من هذا التمرين قبل أي شي ثاني.'] },
  lean: { en: ['Straight-arm pulldown', 'Keep a slight forward lean.'], ar: ['سحب بذراع مستقيمة', 'ميلان بسيط للأمام طول التمرين.'] },
};

/* Cardio after weights on Monday, Wednesday and Friday, in four two-week stages.
   walk: minutes, km/h, incline in percent. climb: minutes on the stairs, all at one speed.
   as: s steady, h hard, e easy. Every session opens and closes with an easy walk. */
const walk = (min, kmh, up, as = 's') => ({ min, kmh, up, as }), climb = (min) => ({ min, lv: 3, as: 's' });
/* The gym's stair machine has a SPEED window in a unit of its own: 4.6 was counted as 40 stairs a minute.
   So it gets one steady speed to start from, and the Slower and Faster buttons do the rest. */
export const STAIR = 6;
export const stairPace = (speed) => Math.round((speed * 40) / 4.6);
const stage = (reps, ...steps) => ({ reps, steps });
export const WARM = walk(5, 4.5, 0), COOL = walk(5, 4, 0);
export const WEEKS = [[1, 2], [3, 4], [5, 6], [7, 8]];
export const CARDIO = {
  1: [
    stage(1, walk(10, 5, 5)),
    stage(1, walk(15, 5, 5)),
    stage(1, walk(20, 5, 6)),
    stage(1, walk(20, 5, 7)),
  ],
  3: [
    stage(1, walk(10, 5, 4)),
    stage(1, walk(15, 5, 6)),
    stage(6, walk(1, 6, 6, 'h'), walk(2, 5, 2, 'e')),
    stage(7, walk(1, 6, 8, 'h'), walk(2, 5, 3, 'e')),
  ],
  5: [
    stage(1, walk(10, 5, 2)),
    stage(1, walk(15, 5.3, 3)),
    stage(1, walk(20, 5.5, 3)),
    stage(1, walk(25, 5.5, 4)),
  ],
};
/* Monday on the stairs instead, for those who prefer it: the same minutes. */
export const CLIMB = [10, 15, 20, 20].map((min) => stage(1, climb(min)));
export const minutes = (st) => WARM.min + COOL.min + st.reps * st.steps.reduce((a, x) => a + x.min, 0);

export const TIPS = {
  en: [
    ['The right level', 'You can say a full sentence while moving. In the hard minutes, a few words is fine.'],
    ['Too hard', 'Lower the incline by 2% first, then the speed by 0.5. On the stairs, lower the speed by 0.5.'],
    ['Too easy', 'Tap Faster, one step at a time. Stop where you can say only a few words in the hard minutes.'],
    ['Could not finish', 'Repeat the same two weeks before moving on.'],
    ['Handrails', 'A light touch for balance only.'],
    ['On the stairs', 'One speed for the whole session. Tap Faster or Slower until you can say only a short sentence, then stay there. If the machine changes speed by itself, it is running a program: start it again with Quick Start or Manual.'],
    ['Stop and see a doctor', 'For chest pain or pressure, dizziness, wheezing, or severe breathlessness even at an easy walk or at rest.'],
  ],
  ar: [
    ['المستوى المناسب', 'تقدر تقول جملة كاملة وأنت تتمرن. في الدقائق القوية عادي كم كلمة بس.'],
    ['إذا كان صعب', 'ينزل الارتفاع 2% أول، وبعدها السرعة 0.5. وعلى الدرج تنزل السرعة 0.5.'],
    ['إذا كان سهل', 'اضغط أسرع، خطوة خطوة. ووقف عند السرعة اللي تقدر تقول عليها كم كلمة بس في الدقائق القوية.'],
    ['إذا ما اكتملت الحصة', 'إعادة نفس الأسبوعين قبل الانتقال للي بعدهم.'],
    ['المقابض', 'لمسة خفيفة للتوازن بس.'],
    ['على الدرج', 'سرعة وحدة طول الحصة. اضغط أسرع أو أبطأ لين تقدر تقول جملة قصيرة بس، واثبت عليها. إذا الجهاز يغيّر السرعة لحاله فهو على برنامج: شغّله من جديد على Quick Start أو Manual.'],
    ['التوقف ومراجعة طبيب', 'مع ألم أو ضغط في الصدر، دوخة، صفير في النفس، أو ضيق نفس شديد حتى مع المشي السهل أو وقت الراحة.'],
  ],
};

export const RULES = {
  en: [
    ['Double progression', 'Keep the same load until you hit the top of the rep range on all sets with clean form at the target RIR. Then add 2–5% and build reps back up.'],
    ['Warm-up', '2–4 ramp-up sets before the first compound lift of each session. 0–2 light sets for later exercises.'],
    ['Deload', 'If strength stalls, sleep drops, or joints stay sore for 1–2 weeks, cut weekly working sets by 30–50% for 5–7 days at 3–4 RIR.'],
    ['Cardio', 'Always after weights. Start slowly for 5 minutes, breathe in a steady rhythm, and finish with 3–5 minutes of easy walking. If breathlessness stays severe even at easy pace, see a doctor.'],
    ['Rest day', 'Sunday is full rest. Never double up sessions on Monday.'],
  ],
  ar: [
    ['التدرج المزدوج', 'نفس الوزن لين توصل أعلى عدد في كل الجولات بأداء نظيف وبنفس العدات الاحتياطية المطلوبة. بعدها يزيد الوزن 2 إلى 5% وترجع تبني العدات.'],
    ['الإحماء', 'من 2 إلى 4 جولات تصاعدية قبل أول تمرين مركب. ومن 0 إلى 2 جولات خفيفة للتمارين اللي بعده.'],
    ['أسبوع التخفيف', 'إذا وقفت القوة أو قل النوم أو استمر ألم المفاصل أسبوع إلى أسبوعين، تنقص جولات الأسبوع 30 إلى 50% لمدة 5 إلى 7 أيام مع 3 إلى 4 عدات احتياط.'],
    ['الكارديو', 'دائماً بعد الحديد. أول 5 دقائق ببطء، تنفس منتظم، وآخر 3 إلى 5 دقائق مشي سهل. إذا استمر ضيق النفس الشديد حتى مع السرعة السهلة، لازم مراجعة طبيب.'],
    ['يوم الراحة', 'الأحد راحة كاملة. لا يُجمع تمرينين يوم الاثنين.'],
  ],
};
