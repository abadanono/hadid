/* Every word on screen: [English, Arabic]. {x} is filled in by t(). */
const T = {
  app: ['Hadid', 'حديد'], other: ['عربي', 'English'], settings: ['Settings', 'الإعدادات'], close: ['Close', 'إغلاق'], save: ['Save', 'حفظ'], cancel: ['Cancel', 'إلغاء'], undo: ['Undo', 'تراجع'], back: ['Back', 'رجوع'],
  today: ['Today', 'اليوم'], progress: ['Progress', 'التطور'], body: ['Body', 'الوزن'], plan: ['Plan', 'البرنامج'],
  kg: ['kg', 'كجم'], lb: ['lb', 'رطل'], reps: ['Reps', 'العدات'], set: ['Set', 'جولة'], min: ['min', 'دقيقة'], sec: ['s', 'ثانية'],
  thisWeek: ['This week', 'هذا الأسبوع'], prevWeek: ['Previous week', 'الأسبوع السابق'], nextWeek: ['Next week', 'الأسبوع التالي'],
  start: ['Start', 'بدء التمرين'], resume: ['Continue', 'متابعة'], finish: ['Finish workout', 'إنهاء التمرين'], summary: ['See summary', 'عرض الملخص'], doToday: ['Do this workout today', 'هذا التمرين اليوم'],
  change: ['Change workout', 'تغيير التمرين'], changeTitle: ['Which workout?', 'أي تمرين؟'], changeNote: ['This date already has sets logged for another workout.', 'هذا التاريخ مسجل فيه جولات لتمرين ثاني.'],
  rest: ['Rest day', 'يوم راحة'], restText: ['Sunday is full rest. Never double up sessions on Monday.', 'الأحد راحة كاملة. لا يُجمع تمرينين يوم الاثنين.'], trainAnyway: ['Pick a workout anyway', 'اختيار تمرين'],
  weekLine: ['{n} of 6 workouts, {s}, {v}', '{n} من 6 أيام، {s}، {v}'],
  firstTime: ['First time', 'أول مرة'], sameLoad: ['Same weight', 'نفس الوزن'], ofSets: ['{a} of {b} sets', 'تم {a} من {b}'], repeat: ['Repeat', 'إعادة'],
  cardio: ['Cardio', 'كارديو'], minS: ['min', 'د'], speed: ['Speed, km/h', 'السرعة كم/س'], incline: ['Incline', 'الارتفاع'], level: ['Speed', 'السرعة'], pace: ['stairs a minute', 'درجة بالدقيقة'], cWarm: ['Warm up on the treadmill', 'إحماء على جهاز المشي'], cCool: ['Cool down on the treadmill', 'تهدئة على جهاز المشي'],
  onStairs: ['Stair climber', 'الدرج المتحرك'], onWalk: ['Treadmill', 'جهاز المشي'], cAt: ['Speed {v} km/h, incline {u}', 'السرعة {v} كم/س، الارتفاع {u}'],
  stairHow: ['The stairs have speed only, no incline. Change it until the SPEED window shows the number below.', 'الدرج له سرعة بس، ما له ارتفاع. غيّرها لين يطلع الرقم اللي تحت في خانة SPEED.'],
  slower: ['Slower', 'أبطأ'], faster: ['Faster', 'أسرع'], pStairs: ['Speed on the stairs', 'سرعة الدرج'], pWalk: ['Speed on the treadmill', 'سرعة جهاز المشي'],
  cGo: ['Start with the timer', 'ابدأ مع المؤقت'], cBack: ['Back to the timer', 'رجوع للمؤقت'], c_w: ['Warm-up', 'إحماء'], c_c: ['Cool-down', 'تهدئة'],
  cToStairs: ['Get on the stair climber', 'اطلع على الدرج المتحرك'], cToWalk: ['Get on the treadmill', 'اطلع على جهاز المشي'], cSetTo: ['Set it to this, then tap the button.', 'اضبطه على هذا، وبعدها اضغط الزر.'],
  cReady: ['Ready, start', 'جاهز، ابدأ'], cPause: ['Pause', 'إيقاف مؤقت'], cPaused: ['Paused', 'موقوف'], cResume: ['Continue', 'متابعة'], cSkip: ['Next step', 'الخطوة التالية'], cRound: ['Round {a} of {b}', 'الجولة {a} من {b}'],
  cNext: ['Next: {s}', 'التالي: {s}'], cLast: ['Last step', 'آخر خطوة'], cLeft: ['{n} left in all', 'باقي {n} على النهاية'], cSound: ['Want to hear the beep? Turn silent mode off.', 'تبي تسمع التنبيه؟ شيل الجوال من الصامت.'],
  cEnd: ['End cardio', 'إنهاء الكارديو'], cEndQ: ['{n} will be saved.', 'ينحفظ لك {n}.'], cEndNone: ['Nothing to save yet.', 'ما فيه شي ينحفظ لسه.'], cEndYes: ['End and save', 'إنهاء وحفظ'],
  cFin: ['Cardio done', 'خلصت الكارديو'], cFinT: ['{n} saved.', 'انحفظ لك {n}.'], cFinQ: ['The time ran out while the app was closed. Did you do it all?', 'الوقت خلص والتطبيق مسكّر. كملت الكارديو كله؟'], cFinYes: ['Yes, save {n}', 'ايوه، احفظ {n}'], cFinNo: ['No, don’t save', 'لا، بدون حفظ'],
  cRep: ['Do these two steps {n}, one after the other, without stopping:', 'سوّ هالخطوتين {n}، ورا بعض بدون توقف:'], cSeq: ['One after the other, without stopping:', 'ورا بعض بدون توقف:'], cSame: ['The same speed the whole time:', 'نفس السرعة طول الوقت:'], c_s: ['Steady', 'ثابت'], c_h: ['Hard', 'قوي'], c_e: ['Easy', 'خفيف'],
  tWalk: ['{m} at {v} km/h, {u} incline', '{m} سرعة {v} ارتفاع {u}'], tClimb: ['{m} at speed {l}', '{m} على سرعة {l}'], then: [', then ', '، ثم '], cHard: ['Too hard or too easy?', 'صعب أو سهل؟'], cPick: ['Which weeks fit you now?', 'أي أسابيع تناسبك الآن؟'], cPickNote: ['The plan goes on from your choice, starting this week.', 'الجدول يكمل من اختيارك، بداية من هذا الأسبوع.'], cSet: ['Cardio is now on weeks {a}–{b}', 'الكارديو صار على الأسبوع {a}–{b}'], cEach: ['Every session starts on the treadmill with {a}, and ends with {b}.', 'كل حصة تبدأ على جهاز المشي بـ {a}، وتنتهي بـ {b}.'], weekN: ['Week {n}', 'الأسبوع {n}'], done: ['Done', 'تم'], minutes: ['Minutes', 'الدقائق'],
  bw: ['Bodyweight', 'وزن الجسم'], weighted: ['Added weight', 'وزن إضافي'], assisted: ['Assisted', 'بمساعدة'],
  goal: ['{s} × {r} reps', '{s} × {r} عدات'], rir: ['{n} reps in reserve', '{n} عدات احتياط'], restShort: ['rest {n}', 'راحة {n}'],
  kFirst: ['First time. Pick a weight you can lift {r} times with {i} reps left.', 'أول مرة. اختر وزن تقدر ترفعه {r} عدات ويبقى لك {i} احتياط.'],
  kUp: ['You hit {hi} on every set last time. Go up {d}.', 'وصلت {hi} في كل الجولات المرة الماضية. زيادة {d}.'],
  kHold: ['Same weight. Last time: {l}. One more rep is progress.', 'نفس الوزن. المرة الماضية: {l}. عدّة زيادة تعتبر تقدم.'],
  kRir: ['You reached {hi} on every set with too little in reserve. Repeat it cleaner, then go up.', 'وصلت {hi} في كل الجولات لكن بدون احتياط كافي. إعادة بأداء أنظف وبعدها يزيد الوزن.'],
  kDown: ['Most sets fell under {lo} last time. Drop {d} and build back up.', 'أغلب الجولات كانت تحت {lo} المرة الماضية. تنزيل {d} والبناء من جديد.'],
  kStall: ['No progress here for three sessions. Try once more, or take a deload week from Plan.', 'ثلاث حصص بدون تقدم في هذا التمرين. محاولة أخيرة، أو أسبوع تخفيف من صفحة البرنامج.'],
  kDeload: ['Deload week: fewer sets, stop with 3–4 reps in reserve.', 'أسبوع تخفيف: جولات أقل، والتوقف مع 3 إلى 4 عدات احتياط.'],
  nUp: ['Next time: {w}', 'المرة الجاية: {w}'], nHold: ['Next time: stay at {w}', 'المرة الجاية: نفس الوزن {w}'], nDown: ['Next time: drop to {w}', 'المرة الجاية: تنزيل إلى {w}'],
  why_up: ['Every set reached {hi}.', 'كل الجولات وصلت {hi}.'], why_hold: ['Get every set to {hi} and the weight goes up.', 'لما توصل كل الجولات {hi} يزيد الوزن.'], why_rir: ['You reached {hi}, but keep {i} in reserve before adding weight.', 'وصلت {hi}، لكن لازم يبقى {i} احتياط قبل زيادة الوزن.'], why_down: ['Most sets fell under {lo}.', 'أغلب الجولات كانت تحت {lo}.'], why_stall: ['Three sessions without progress. A deload week may help.', 'ثلاث حصص بدون تقدم. أسبوع التخفيف ممكن يساعد.'], why_deload: ['Deload sessions do not change your target.', 'حصص التخفيف ما تغيّر هدفك.'],
  target: ['Target', 'الهدف'], perSide: ['Per side: {p}. Bar: {b}.', 'كل جهة: {p}. البار: {b}.'], barOnly: ['Empty bar, {b}.', 'البار فاضي، {b}.'], plateRest: ['{w} short with standard plates.', 'ناقص {w} بالأقراص المعتادة.'],
  warmup: ['Warm-up', 'الإحماء'], cue: ['How to do it', 'طريقة الأداء'],
  addSet: ['Add a set', 'إضافة جولة'], dropSet: ['Remove last', 'حذف الأخيرة'], tick: ['Mark set {n} done', 'تأشير الجولة {n}'], more: ['Increase', 'زيادة'], less: ['Decrease', 'إنقاص'],
  rirAsk: ['Reps you had left on the last set', 'كم عدّة كانت باقية في آخر جولة'], note: ['Note', 'ملاحظة'], notePh: ['Seat height, grip, how it felt', 'ارتفاع الكرسي، القبضة، الإحساس'],
  before: ['Last sessions', 'الحصص السابقة'], seeAll: ['See progress', 'عرض التطور'], nextEx: ['Next: {n}', 'التالي: {n}'], toList: ['Back to workout', 'رجوع للتمرين'], record: ['Record', 'رقم قياسي'],
  needW: ['Enter the weight first.', 'لازم تكتب الوزن أول.'], pastNote: ['Editing {d}', 'تعديل {d}'],
  restLabel: ['Rest', 'راحة'], restWait: ['Starts when you tick ✓', 'الراحة تبدأ لما تأشر ✓'], restStart: ['Start', 'بدء'], restGo: ['Ready for the next set', 'جاهز للجولة التالية'], skip: ['Skip', 'تخطي'],
  sumTitle: ['Workout done', 'انتهى التمرين'], sumSets: ['Sets', 'الجولات'], sumVol: ['Weight moved', 'إجمالي الحمل'], sumTime: ['Time', 'المدة'], sumPr: ['Records', 'أرقام قياسية'], sumNext: ['Next time you go up on', 'المرة الجاية يزيد الوزن في'], sumNone: ['No increases yet. Fill the rep range on every set and the weight goes up.', 'ما فيه زيادة هالمرة. لما تكتمل العدات في كل الجولات يزيد الوزن.'], ton: ['t', 'طن'],
  pEmpty: ['Your progress starts with the first set you log.', 'تطورك يبدأ من أول جولة تسجلها.'], pEmptyBtn: ['Open today’s workout', 'فتح تمرين اليوم'],
  pUp: ['Stronger by {p}', 'قوتك زادت {p}'], pSame: ['Holding steady', 'قوتك ثابتة'], pDown: ['Down {p}', 'قوتك نزلت {p}'], pOne: ['First sessions logged', 'أول الحصص مسجلة'],
  pSince: ['Average change in estimated strength since {d}, over {n}.', 'متوسط تغير القوة التقديرية من {d}، على {n}.'], pOneText: ['Repeat an exercise and the change shows here.', 'أعد أي تمرين ويظهر الفرق هنا.'],
  lifts: ['Your lifts', 'أوزانك'], volume: ['Weight moved per week', 'إجمالي الحمل كل أسبوع'], muscles: ['Sets this week', 'جولات هذا الأسبوع'], musclesNote: ['Done against your plan.', 'المنجز مقابل البرنامج.'], notYet: ['Not logged yet', 'ما تسجل بعد'], 
  mWeight: ['Weight', 'الوزن'], m1rm: ['Est. 1RM', 'أقصى رفعة'], mVol: ['Volume', 'الحمل'], m1rmNote: ['The most you could likely lift once, estimated from your best set.', 'أقصى وزن متوقع ترفعه مرة واحدة، محسوب من أفضل جولة.'],
  best: ['Heaviest set', 'أثقل جولة'], best1: ['Best est. 1RM', 'أعلى رفعة تقديرية'], since: ['since your first session', 'من أول حصة'], history: ['History', 'السجل'], deloadTag: ['Deload', 'تخفيف'], tapEdit: ['Tap a session to edit it.', 'اضغط على الحصة لتعديلها.'],
  bToday: ['Weight today', 'وزنك اليوم'], bOn: ['Weight on {d}', 'وزنك يوم {d}'], bSave: ['Save weight', 'حفظ الوزن'], bUpdate: ['Update weight', 'تحديث الوزن'], bSaved: ['Weight saved', 'انحفظ الوزن'], bDate: ['Date', 'التاريخ'], bHow: ['Weigh in the morning, before eating.', 'الأفضل الصباح قبل الأكل.'], bInput: ['Body weight', 'وزن الجسم'],
  bTrend: ['Trend', 'المسار'], bEmpty: ['Save a second day to see your trend.', 'سجل يوم ثاني ويظهر المسار.'], bRate: ['Per week', 'في الأسبوع'], bAvg: ['7-day average', 'متوسط 7 أيام'], bChange: ['Since {d}', 'من {d}'], bGoal: ['Goal', 'الهدف'], bSetGoal: ['Set a goal', 'تحديد هدف'], bLeft: ['{w} to go', 'باقي {w}'], bGoalHit: ['Goal reached', 'وصلت للهدف'], bEta: ['About {n} at this pace', 'تقريباً {n} بهذا المعدل'], bDaily: ['Weigh-in', 'الوزن اليومي'], bWeeks: ['Weekly average', 'متوسط كل أسبوع'], bLog: ['Weigh-ins', 'الأوزان المسجلة'], bDel: ['Delete', 'حذف'], bDeleted: ['Weigh-in deleted', 'انحذف الوزن'], showAll: ['Show all', 'عرض الكل'], r30: ['30 days', '30 يوم'], r90: ['90 days', '90 يوم'], rAll: ['All', 'الكل'], goalClear: ['Remove goal', 'إلغاء الهدف'],
  plTitle: ['Six-day program', 'برنامج ستة أيام'], plSub: ['Back priority, one leg day, Sunday off.', 'أولوية للظهر، يوم أرجل واحد، والأحد راحة.'], plAdd: ['Add an exercise', 'إضافة تمرين'], plEdit: ['Edit exercise', 'تعديل التمرين'], plNew: ['New exercise', 'تمرين جديد'], plRemoved: ['Removed', 'محذوف'], plRestore: ['Restore', 'استرجاع'], plCardio: ['Cardio by week', 'الكارديو حسب الأسبوع'], plRules: ['Rules', 'القواعد'], plCues: ['Form cues', 'طريقة الأداء'], plNow: ['Now', 'الآن'], weeks: ['Weeks {a}–{b}', 'الأسبوع {a}–{b}'], plReset: ['Restore the original plan', 'استرجاع البرنامج الأصلي'], plResetQ: ['Your edits to the plan go away. Logged sets stay.', 'تعديلاتك على البرنامج تنمسح. الجولات المسجلة تبقى.'],
  deload: ['Deload week', 'أسبوع تخفيف'], deloadText: ['If strength stalls or joints stay sore: 7 days with 30–50% fewer sets. Your targets wait for you.', 'إذا وقفت القوة أو استمر ألم المفاصل: 7 أيام بجولات أقل 30 إلى 50%. أهدافك تبقى محفوظة.'], deloadOn: ['Start deload week', 'بدء أسبوع التخفيف'], deloadOff: ['End deload now', 'إنهاء التخفيف الآن'], deloadUntil: ['Until {d}', 'لغاية {d}'],
  fName: ['Name', 'الاسم'], fSets: ['Sets', 'الجولات'], fLo: ['Reps from', 'العدات من'], fHi: ['Reps to', 'العدات إلى'], fRest: ['Rest (seconds)', 'الراحة (ثواني)'], fStep: ['Smallest increase', 'أصغر زيادة'], fBar: ['Bar weight', 'وزن البار'], fType: ['Type', 'النوع'], tyLoad: ['Machine, cable, dumbbell', 'جهاز، كيبل، دمبل'], tyBar: ['Bar with plates', 'بار بأقراص'], tyBw: ['Bodyweight', 'وزن الجسم'], fMuscle: ['Muscle', 'العضلة'], up: ['Move up', 'تحريك فوق'], down: ['Move down', 'تحريك تحت'], remove: ['Remove from plan', 'حذف من البرنامج'], fBad: ['Enter a name first.', 'لازم تكتب الاسم أول.'],
  sLang: ['Language', 'اللغة'], sUnit: ['Units', 'وحدة الوزن'], sStart: ['Program started', 'بداية البرنامج'], sStartNote: ['Sets the cardio week.', 'يحدد أسبوع الكارديو.'], sSound: ['Sound when rest ends', 'صوت عند نهاية الراحة'], sAwake: ['Keep the screen on while training', 'إبقاء الشاشة شغالة وقت التمرين'], sBackup: ['Backup', 'نسخة احتياطية'], sBackupNote: ['Your data stays on this phone only. Save a copy to Files or iCloud once a month.', 'بياناتك محفوظة على جوالك فقط. الأفضل حفظ نسخة في الملفات أو iCloud كل شهر.'], sLast: ['Last backup: {d}', 'آخر نسخة: {d}'], never: ['never', 'ما فيه'], sExport: ['Save a backup', 'حفظ نسخة'], sImport: ['Restore a backup', 'استرجاع نسخة'], sErase: ['Erase everything', 'مسح كل البيانات'], sEraseQ: ['All workouts and weigh-ins on this phone are erased. Save a backup first if you may need them.', 'كل التمارين والأوزان على هذا الجوال تنمسح. احفظ نسخة قبل إذا ممكن تحتاجها.'], sEraseYes: ['Erase', 'مسح'], sErased: ['Everything erased', 'انمسحت البيانات'], sImportQ: ['This backup holds {n} and {b}. It replaces what is on this phone.', 'النسخة فيها {n} و{b}. وتحل محل الموجود على الجوال.'], sImportYes: ['Replace', 'استبدال'], sImported: ['Backup restored', 'انرجعت النسخة'], sBad: ['This file is not a Hadid backup.', 'هذا الملف مو نسخة من حديد.'],
  ver: ['version {n}', 'النسخة {n}'], offYes: ['Ready to work without internet', 'جاهز للعمل بدون إنترنت'], offNo: ['Not saved for offline use yet. Keep the app open for a moment while online.', 'لسه ما انحفظ للعمل بدون إنترنت. خل التطبيق مفتوح لحظة مع اتصال.'],
  saveFail: ['Could not save. The phone’s storage is full or blocked.', 'ما انحفظ. ذاكرة الجوال ممتلئة أو محجوبة.'],
  hint: ['Add to your Home Screen before you start: tap Share, then Add to Home Screen. The app there keeps its own data.', 'أضف التطبيق للشاشة الرئيسية قبل ما تبدأ: زر المشاركة، ثم إضافة إلى الشاشة الرئيسية. التطبيق هناك له بيانات مستقلة.'], hintOk: ['Got it', 'تمام'],
};
export const words = Object.keys(T);
export const has = (k, i) => typeof T[k]?.[i] === 'string' && T[k][i].length > 0;
/* Numbers and ranges keep their left-to-right order inside Arabic text. */
export const L = (s) => '\u2066' + s + '\u2069';
export function make(lang) {
  const i = lang === 'ar' ? 1 : 0;
  return (k, v) => {
    const s = T[k]?.[i];
    if (s == null) throw new Error('No text for ' + k);
    return v ? s.replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '') : s;
  };
}

/* Counted nouns. Arabic: one, two, a few (3-10), many (11 and up). */
const NOUN = {
  exercise: [['exercise', 'exercises'], ['تمرين واحد', 'تمرينين', 'تمارين', 'تمرين']],
  session: [['session', 'sessions'], ['حصة واحدة', 'حصتين', 'حصص', 'حصة']],
  workout: [['workout', 'workouts'], ['تمرين واحد', 'تمرينين', 'تمارين', 'تمرين']],
  set: [['set', 'sets'], ['جولة واحدة', 'جولتين', 'جولات', 'جولة']],
  week: [['week', 'weeks'], ['أسبوع واحد', 'أسبوعين', 'أسابيع', 'أسبوع']],
  minute: [['min', 'min'], ['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة']],
  time: [['time', 'times'], ['مرة واحدة', 'مرتين', 'مرات', 'مرة']],
  weighin: [['weigh-in', 'weigh-ins'], ['قياس واحد', 'قياسين', 'قياسات', 'قياس']],
};
export function count(lang, n, noun) {
  const [en, ar] = NOUN[noun];
  if (lang !== 'ar') return `${n} ${en[n === 1 ? 0 : 1]}`;
  if (n === 1) return ar[0];
  if (n === 2) return ar[1];
  const h = n % 100;
  return `${L(n)} ${h >= 3 && h <= 10 ? ar[2] : ar[3]}`;
}
