/**
 * «دليل نظامي» — the in-app guide content.
 *
 * Every section is written twice: a plain everyday explanation (`simple`) and a
 * formal, organised one (`formal`), in both site languages. Section titles are
 * never stored here: the page reads them from the dashboard dictionary so the
 * guide always matches the menu exactly.
 */

export type GuideSectionId =
  | 'daily'
  | 'monthlyHabits'
  | 'schedules'
  | 'templates'
  | 'spirituality'
  | 'analytics'
  | 'subscription'
  | 'profile'
  | 'notifications'

export type GuideMode = 'simple' | 'formal'

export interface GuideItem {
  /** Arabic source name, translated with `tr()` so sub-entries match their own page. Empty when the item has no fixed name. */
  name: string
  text: string
}

export interface GuideRelated {
  section: GuideSectionId
  text: string
}

export interface GuideBody {
  intro: string
  items: GuideItem[]
  effects: string[]
  related: GuideRelated[]
}

export type GuideContent = Record<GuideMode, Record<GuideSectionId, GuideBody>>

const ar: GuideContent = {
  simple: {
    daily: {
      intro:
        'ده الجدول اللي بتخطط فيه يومك بالساعة. بتضيف مهامك وتحدد لكل مهمة وقتها وأولوليتها، وتعلّم اللي خلصته أول بأول عشان تشوف انت فين.',
      items: [
        { name: 'جدولي اليومي العام', text: 'الجدول الأساسي اللي بيشتغل عليه الموقع كله، وفيه كل مهامك مرتبة بالساعة.' },
        { name: 'إضافة مهمة جديدة', text: 'بتكتب اسم المهمة، وتحدد وقت البداية والنهاية، وتختار أولويتها: عالية أو متوسطة أو منخفضة.' },
        { name: 'شريط الشهر', text: 'فوق الجدول فيه شريط فيه الشهر كله متواصل، بتتنقل بين الأيام بالسحب أو بالأسهم، والدوسة على أي يوم بتفتحه.' },
        { name: 'ربط العادات', text: 'تقدر تربط مهمة بعادة، ولما تعلّم المهمة بتتعلم العادة معاها من غير ما تعلمها مرتين.' },
        { name: 'التنبيهات', text: 'بتوصلك تنبيهات قبل ميعاد المهام، وتقدر تظبط وقت الهدوء اللي مفيش فيه تنبيهات.' },
      ],
      effects: [
        'تعلم مهمة → نسبة إنجاز اليوم بتزيد في نفس اللحظة.',
        'تعلم مهمة مربوطة بعادة → العادة بتتعلم كمان، وبتظهر في جدول الشهر.',
        'تخلص مهام اليوم كلها → اليوم بيتحسب مكتمل في سلسلة الالتزام.',
      ],
      related: [
        { section: 'monthlyHabits', text: 'المهمة اللي بتعملها كل يوم تقدر تخليها عادة وتتابعها على الشهر كله.' },
        { section: 'templates', text: 'لو مش عارف تبدأ منين، تختار قالب جاهز وبيتملا جدولك بمهامه.' },
        { section: 'analytics', text: 'كل تعليم أو تأجيل هنا بيروح للتحليلات، وهي اللي بتحسب منها نسبة إنجازك.' },
      ],
    },
    monthlyHabits: {
      intro:
        'ده جدول الشهر كله بعاداتك. كل عادة ليها خانة في كل يوم، بتعلّم فيها اللي عملته، وبتشوف قدامك انت منتظم ولا لأ.',
      items: [
        { name: 'مركز متابعة العادات الشهرية', text: 'شبكة فيها أيام الشهر كلها وعاداتك، تعليم يوم بيوم في ثانية.' },
        { name: 'الالتزام اليومي والالتزام الشهري', text: 'بيحسبلك نسبة التزامك في اليوم وفي الشهر، ويعرضلك باقي كام عادة للهدف.' },
        { name: 'أضف عاداتك للهدف', text: 'تحدد عاداتك وهدفك، والموقع بيقولك باقي كام عادة عشان توصله.' },
        { name: 'المساعد الذكي لتحليل العادات', text: 'بيفضفضلك أداءك ويقولك انت ماشي إزاي على العادات.' },
      ],
      effects: [
        'تعلم عادة → الخانة بتتلوّن، ونسبة الالتزام اليومي والشهري بتتحدّث.',
        'تضيف عادة جديدة → بتظهر في الشهر كله من يوم الإضافة.',
        'تسيب أيام من غير تعليم → نسبة الشهر بتنزل، وده اللي بتشوفه في التحليلات.',
      ],
      related: [
        { section: 'daily', text: 'العادة المربوطة بمهمة بتتعلم من الجدول اليومي لوحدها.' },
        { section: 'analytics', text: 'نسبة التزامك بتدخل في تحليل الأداء وسلسلة الالتزام.' },
        { section: 'spirituality', text: 'الورد والصيام والصدقة في الروحانيات بيتسجلوا كعادة هنا.' },
      ],
    },
    schedules: {
      intro:
        'هنا بتدير الجداول نفسها: تنشئ جدول جديد، تختار مدته، وتعدّل أو تمسح اللي خلص.',
      items: [
        { name: 'إنشاء جدول جديد', text: 'بتكتب اسم الجدول وتختار مدته: أسبوعي ٧ أيام، شهري ٣٠ يوم، أو سنوي سنة كاملة.' },
        { name: 'تاريخ البداية والنهاية', text: 'بتحدد الجدول بيبدأ امتى وينتهي امتى، والموقع بيملا الأيام لوحده.' },
        { name: 'تعديل وحذف', text: 'تقدر تعدّل اسم الجدول أو مدته، وتمسحه بعد تأكيد.' },
        { name: 'تصدير وطباعة PDF', text: 'تطلّع الجدول ورقة PDF لو حبيت تطبعه أو تحتفظ بيه.' },
      ],
      effects: [
        'تنشئ جدول → بيتفعّل ويظهر في الجدول اليومي على طول.',
        'تغيّر مدة الجدول → الأيام بتتظبط على المدى الجديد.',
        'تمسح جدول → مهامه بتتشال معاه بعد ما تأكد الحذف.',
      ],
      related: [
        { section: 'daily', text: 'الجدول النشط هو اللي بيظهر في صفحة الجدول اليومي.' },
        { section: 'templates', text: 'القالب الجاهز بينشئ جدول جاهز بمهامه بدل ما تبدأ من صفحة بيضاء.' },
        { section: 'subscription', text: 'عدد الجداول المسموح بيه بيعتمد على باقتك.' },
      ],
    },
    templates: {
      intro:
        'لو مش عارف تبدأ منين، هنا قوالب جاهزة جاهزة بمهامها. تختار قالب وبيتعمل جدول جديد فيه مهامه على طول.',
      items: [
        { name: 'معرض القوالب الجاهزة', text: 'كل القوالب في مكان واحد، تختار اللي يشبه يومك.' },
        { name: 'قالب العمل والإنتاجية', text: 'مهام شغل مرتبة: مراجعة الخطة، الرد على البريد، جلسة تركيز، واجتماع متابعة.' },
        { name: 'قالب الدراسة والتحصيل', text: 'مهام مذاكرة: مراجعة المحاضرات، حل التمارين، وقراءة شاملة.' },
        { name: 'قالب الحياة المتوازنة', text: 'يوم فيه عبادة ورياضة وشغل ووقت عائلي، مقسوم على الساعات.' },
      ],
      effects: [
        'تختار قالب → بيتعمل جدول جديد بمهامه، وبيتنقلك عليه.',
        'تعدّل مهام القالب بعد كده → التعديل بيمس الجدول اللي اتعمل بس، القالب نفسه بيفضل زي ما هو.',
        'تعمل جدول جديد من غير قالب → بيبدأ فاضي وتضيف مهامك بنفسك.',
      ],
      related: [
        { section: 'schedules', text: 'كل قالب بيعمل جدول في إدارة الجداول.' },
        { section: 'daily', text: 'بعد ما الجدول يتعمل، مهامه بتظهر في الجدول اليومي.' },
      ],
    },
    spirituality: {
      intro:
        'ده الجانب الديني في نظامي. بيجمعلك المصحف والورد والأذكار والصلوات والصيام والصدقة وجدول رمضان في مكان واحد، وكله مربوط بجدولك اليومي.',
      items: [
        { name: 'المصحف', text: 'المصحف كامل ٦٠٤ صفحة زي المصحف الورقي. تدوس على أي آية يفتحلك تفسيرها، وتسمع التلاوة، وتحط علامة ترجعلك لنفس الصفحة.' },
        { name: 'الورد والختمة', text: 'أكتر من ورد في نفس الوقت، ولكل ورد صفحاته وهدفه ومدته، مع قوالب جاهزة للختمة.' },
        { name: 'الأذكار', text: 'أذكار الصباح والمساء جاهزة، وفي «أذكاري» تضيف أذكارك انت وبتتحفظ في حسابك.' },
        { name: 'الصلوات', text: 'مواقيت الصلاة على محافظتك انت، ومعروضة في خط يوم كامل تعرف منه انت فين.' },
        { name: 'الصيام والسنن', text: 'الرواتب والوتر والقيام والأيام البيض، وكل واحدة ليها عدّاد لوحدها.' },
        { name: 'الصدقة', text: 'سجل صدقاتك، والصفحة محمية بكلمة سر محدش يشوفها غيرك.' },
        { name: 'جدول رمضان', text: 'يوم رمضان بالساعة، والشهر كله ٣٠ يوم في ٣ صفوف، ومربوط بالورد والصدقة والصيام والأذكار والتراويح.' },
      ],
      effects: [
        'تخلص ورد النهاردة → بيتعلم في «وردي»، وسلسلة الالتزام بتزيد يوم.',
        'تعلم صلاة أو صيام → بيتحسب في نفس اللحظة، ولو حاططه كمهمة في جدولك بيتعلم هناك كمان.',
        'تسجل صدقة → بتتحفظ في حسابك ومحدش يشوفها غيرك.',
      ],
      related: [
        { section: 'daily', text: 'لو ضفت الورد أو الصيام كمهمة في جدولك، لما تخلصها بتتعلم في الاتنين مع بعض.' },
        { section: 'monthlyHabits', text: 'الصيام والورد بيظهروا كعادة في جدول الشهر.' },
        { section: 'analytics', text: 'اللي بتعلمه هنا بيدخل في نسبة إنجازك الأسبوعية.' },
      ],
    },
    analytics: {
      intro:
        'هنا بتشوف أرقامك: انت خلصت قد إيه، ساعات ذروتك امتى، وسلسلة التزامك وصلت لكام يوم.',
      items: [
        { name: 'تحليل الأداء والإحصائيات', text: 'نسبة إنجازك ومعدل طاقتك في اليوم والأسبوع والشهر، في رسومات تقراها بسرعة.' },
        { name: 'سلسلة الالتزام', text: 'عدد الأيام المتتابعة اللي خلصت فيها مهامك، عشان تفضل مكمل.' },
        { name: 'تحديث البيانات', text: 'زرار بيجيب أحدث أرقامك من جدولك وعاداتك على طول.' },
      ],
      effects: [
        'تعلّم مهمة أو عادة → الأرقام بتتحدّث في التحليلات.',
        'تغيب يوم → سلسلة الالتزام بتبدأ من جديد، والتقويم بيوضح اليوم اللي اتقطع فيه.',
        'تشوف ساعات ذروتك → تعرف ترتب مهامك الصعبة في الوقت اللي انت فيه أقوى.',
      ],
      related: [
        { section: 'daily', text: 'كل تعليم في الجدول اليومي هو مصدر الأرقام دي.' },
        { section: 'monthlyHabits', text: 'نسبة التزامك بالعادات داخلة في التحليل.' },
        { section: 'spirituality', text: 'الورد والصلاة والصيام بيدخلوا في نسبة إنجازك.' },
      ],
    },
    subscription: {
      intro:
        'هنا باقتك: انت على إيه دلوقتي، وامتى بتخلص، وإزاي تجدد. الدفع بكارت الشحن وبيتفعل بعد المراجعة.',
      items: [
        { name: 'الباقة الأساسية', text: 'الجدول اليومي والعادات الشهرية، وجداول محدودة وقوالب محدودة.' },
        { name: 'باقة برو', text: 'كل حاجة في الأساسية مع الروحانيات كاملة، تحليلات متقدمة، وقوالب وجداول غير محدودة.' },
        { name: 'شهري أو سنوي', text: 'تختار الدفع شهري أو سنوي، والسنوي فيه توفير.' },
        { name: 'تفعيل الدفع', text: 'بتحوّل المبلغ، وترفع الإيصال، والاشتراك بيتفعل بعد ما يتمراجع.' },
      ],
      effects: [
        'تجدد الاشتراك → المميزات المدفوعة بتفضل شغالة من غير انقطاع.',
        'يخلص الاشتراك → بترجع للباقة المجانية لحد ما تجدد.',
        'ترفع إيصال → الطلب بيبان في التنبيهات لحد ما يتمراجع.',
      ],
      related: [
        { section: 'profile', text: 'بيانات حسابك وإعداداته في الملف الشخصي.' },
        { section: 'spirituality', text: 'الروحانيات كاملة جزء من باقة برو.' },
      ],
    },
    notifications: {
      intro: 'التذكير في نظامي بيوصلك لوحده حتى لو الموقع مقفول، بعد ما تسمح بالإشعارات مرة واحدة من المتصفح.',
      items: [
        { name: 'الإشعارات والتذكير', text: 'من ☰ → الإشعارات والتذكير، أو من كارت الإشعارات في الملف الشخصي. اضغط «اسمح» ووافق من المتصفح، وبعدها هتلاقي سطر «الإشعارات مسموحة».' },
        { name: 'مفتاح كل قسم', text: 'كل قسم ليه مفتاح لوحده، ومفتاح «إشعارات كل الأقسام» بيوقف الكل مرة واحدة.' },
        { name: 'تذكير جديد', text: 'من صفحة القسم اضغط «تذكير جديد»: اختار المهمة أو العادة، وحدد «قبلها بـ» (١٠ د / ٣٠ د / ساعة / ساعتين) أو «وقت محدد».' },
        { name: 'التكرار', text: 'كل يوم، أيام محددة، كل أسبوع، كل شهر، أو كل كام ساعة — ومفيش حد أقصى لعدد التذكيرات في اليوم.' },
        { name: 'الصوت والتقديم الافتراضي', text: 'من الملف الشخصي: «الصوت» بيخلي الإشعار يوصلك بصوت أو صامت، و«التذكير قبل المهمة بـ» هو اللي شيت التذكير بيبدأ بيه.' },
        { name: 'لو الإشعارات مقفولة', text: 'التذكير بيفضل مستني في جرس نظامي جوّه الموقع، وتقدر تسمح بالإشعارات من إعدادات الموقع في المتصفح في أي وقت.' },
      ],
      effects: [
        'التذكير بيوصل والتطبيق مقفول، بعد السماح بالإشعارات مرة واحدة.',
        'كل تذكير بيتسجل كمان في جرس الموقع، فمفيش حاجة بتضيع.',
      ],
      related: [
        { section: 'daily', text: 'تذكيرات مهام اليوم من الجدول اليومي.' },
        { section: 'monthlyHabits', text: 'تذكيرات العادات من متابعة العادات الشهرية.' },
      ],
    },
    profile: {
      intro:
        'هنا بياناتك انت: اسمك وصورتك، ولغة الموقع، وشكل الصفحة، والتنبيهات، وكلمة السر.',
      items: [
        { name: 'البيانات الشخصية', text: 'تعدّل اسمك ورقم هاتفك، والبريد بيفضل زي ما هو.' },
        { name: 'الصورة', text: 'ترفع صورة من الموبايل أو الكمبيوتر، ولو مفيش صورة بيظهر أول حرفين من اسمك.' },
        { name: 'كلمة المرور', text: 'تغيّرها بكتابة كلمة المرور الحالية الأول.' },
        { name: 'اللغة والمظهر', text: 'تقلب الموقع عربي أو إنجليزي، وتختار شكل الصفحة.' },
        { name: 'التنبيهات', text: 'تظبط وقت الهدوء والصوت بتاع التنبيهات.' },
      ],
      effects: [
        'تغيّر اللغة → الموقع كله بيتقلب واتجاه الصفحة بيتغير معاه.',
        'تغيّر الصورة → بتظهر في القائمة وفي أعلى الصفحة على طول.',
        'تحذف حسابك → بياناتك بتتشال، والخطوة دي مفيش رجوع فيها.',
      ],
      related: [
        { section: 'subscription', text: 'حالة اشتراكك وتجديده في صفحة الاشتراك.' },
        { section: 'daily', text: 'إعدادات التنبيهات هنا هي اللي بتحكم تنبيهات جدولك.' },
      ],
    },
  },
  formal: {
    daily: {
      intro:
        'الجدول اليومي هو مساحة التخطيط الأساسية في المنصة؛ يُنظَّم فيها يوم المستخدم بالساعة، وتُسجَّل فيه المهام وأولوياتها وحالة إنجازها.',
      items: [
        { name: 'جدولي اليومي العام', text: 'الجدول المرجعي الذي تعتمد عليه بقية أقسام المنصة، وتُرتَّب فيه المهام حسب توقيتها.' },
        { name: 'إضافة مهمة جديدة', text: 'تُدخَل المهمة باسمها ووقت بدايتها ونهايتها، وتُحدَّد أولويتها: عالية أو متوسطة أو منخفضة.' },
        { name: 'شريط الشهر', text: 'شريط متصل يعرض أيام الشهر كاملة، ويُنتقَل فيه بالسحب أو بالأسهم، ويُفتح اليوم بالضغط عليه.' },
        { name: 'ربط العادات', text: 'يمكن ربط المهمة بعادة محددة، فتُسجَّل العادة تلقائيًا عند إتمام المهمة دون تسجيل مزدوج.' },
        { name: 'التنبيهات', text: 'تُرسَل تنبيهات قبل مواعيد المهام، ويمكن ضبط فترة الهدوء التي لا تُرسَل فيها.' },
      ],
      effects: [
        'عند تعليم مهمة تُحدَّث نسبة إنجاز اليوم في الحال.',
        'عند تعليم مهمة مرتبطة بعادة تُسجَّل العادة معها وتظهر في جدول الشهر.',
        'عند إتمام جميع مهام اليوم يُحتسب اليوم مكتملًا في سلسلة الالتزام.',
      ],
      related: [
        { section: 'monthlyHabits', text: 'يمكن تحويل المهمة المتكررة إلى عادة تُتابَع على مدى الشهر.' },
        { section: 'templates', text: 'يوفّر القالب الجاهز جدولًا مكتمل المهام بدلًا من البدء من صفحة فارغة.' },
        { section: 'analytics', text: 'كل تعليم أو تأجيل يُحتسب في التحليلات، ومنها تُحسب نسبة الإنجاز.' },
      ],
    },
    monthlyHabits: {
      intro:
        'قسم متابعة العادات الشهرية يعرض الشهر كاملًا مقابل عادات المستخدم، ويتيح تسجيل الالتزام يومًا بيوم وقياس انتظامه.',
      items: [
        { name: 'مركز متابعة العادات الشهرية', text: 'شبكة تجمع أيام الشهر وعادات المستخدم، ويُسجَّل الالتزام فيها يومًا بيوم.' },
        { name: 'الالتزام اليومي والالتزام الشهري', text: 'يُحسب معدل الالتزام في اليوم وفي الشهر، ويُبيَّن عدد العادات المتبقية للوصول إلى الهدف.' },
        { name: 'أضف عاداتك للهدف', text: 'يحدد المستخدم عاداته وهدفه، وتعرض المنصة ما تبقّى للوصول إليه.' },
        { name: 'المساعد الذكي لتحليل العادات', text: 'يحلّل أداء المستخدم في العادات ويعرض خلاصة انتظامه.' },
      ],
      effects: [
        'عند تسجيل عادة تُحدَّث خانتها ونسب الالتزام اليومي والشهري.',
        'عند إضافة عادة جديدة تظهر في الشهر كاملًا من تاريخ الإضافة.',
        'عند إغفال أيام دون تسجيل تنخفض نسبة الشهر، ويظهر أثر ذلك في التحليلات.',
      ],
      related: [
        { section: 'daily', text: 'العادة المرتبطة بمهمة تُسجَّل تلقائيًا من الجدول اليومي.' },
        { section: 'analytics', text: 'تدخل نسبة الالتزام في تحليل الأداء وسلسلة الالتزام.' },
        { section: 'spirituality', text: 'الورد والصيام والصدقة تُسجَّل كعادات في هذا القسم.' },
      ],
    },
    schedules: {
      intro:
        'يُعنى هذا القسم بإدارة الجداول ذاتها: إنشاء جدول جديد، وتحديد مدته، وتعديل ما أُنشئ أو حذفه.',
      items: [
        { name: 'إنشاء جدول جديد', text: 'يُدخَل اسم الجدول وتُختار مدته: أسبوعي سبعة أيام، أو شهري ثلاثين يومًا، أو سنوي سنة كاملة.' },
        { name: 'تاريخ البداية والنهاية', text: 'يُحدَّد تاريخ بداية الجدول ونهايته، وتُولَّد أيامه تلقائيًا.' },
        { name: 'تعديل وحذف', text: 'يمكن تعديل اسم الجدول أو مدته، وحذفه بعد تأكيد.' },
        { name: 'تصدير وطباعة PDF', text: 'يمكن تصدير الجدول ملف PDF لطباعته أو حفظه.' },
      ],
      effects: [
        'عند إنشاء جدول يُفعَّل ويظهر في الجدول اليومي مباشرة.',
        'عند تغيير المدة تُعاد أيام الجدول وفق المدى الجديد.',
        'عند الحذف تُزال مهام الجدول معه بعد التأكيد.',
      ],
      related: [
        { section: 'daily', text: 'الجدول النشط هو المعروض في صفحة الجدول اليومي.' },
        { section: 'templates', text: 'القالب الجاهز يُنشئ جدولًا مكتمل المهام بدلًا من البدء من الصفر.' },
        { section: 'subscription', text: 'عدد الجداول المتاح يرتبط بالباقة المشترك بها.' },
      ],
    },
    templates: {
      intro:
        'يضم هذا القسم قوالب جاهزة مكتملة المهام، يُختار منها ما يناسب طبيعة اليوم، فيُنشأ جدول جديد بمهامه.',
      items: [
        { name: 'معرض القوالب الجاهزة', text: 'جميع القوالب في مكان واحد لاختيار الأنسب.' },
        { name: 'قالب العمل والإنتاجية', text: 'مهام عمل مرتبة: مراجعة الخطة، والرد على البريد، وجلسة تركيز، واجتماع متابعة.' },
        { name: 'قالب الدراسة والتحصيل', text: 'مهام مذاكرة: مراجعة المحاضرات، وحل التمارين، وقراءة شاملة.' },
        { name: 'قالب الحياة المتوازنة', text: 'يوم يجمع العبادة والرياضة والعمل والوقت العائلي، موزعًا على الساعات.' },
      ],
      effects: [
        'عند اختيار قالب يُنشأ جدول جديد بمهامه ويُنقل المستخدم إليه.',
        'تعديل مهام الجدول بعد ذلك لا يغيّر القالب الأصلي.',
        'البدء دون قالب يُنتج جدولًا فارغًا تُضاف إليه المهام يدويًا.',
      ],
      related: [
        { section: 'schedules', text: 'كل قالب يُنتج جدولًا في قسم إدارة الجداول.' },
        { section: 'daily', text: 'تظهر مهام الجدول الناتج في الجدول اليومي.' },
      ],
    },
    spirituality: {
      intro:
        'يُخصَّص هذا القسم للجانب الروحي، ويجمع أدوات المتابعة الدينية اليومية في مكان واحد، مرتبطةً بجدول المستخدم وسجل عاداته.',
      items: [
        { name: 'المصحف', text: 'نسخة كاملة من المصحف في ٦٠٤ صفحات، مع تفسير الآية عند الضغط عليها، والاستماع إلى التلاوة، وحفظ موضع القراءة.' },
        { name: 'الورد والختمة', text: 'يمكن إنشاء أكثر من ورد في الوقت نفسه، وتحديد مدى كل ورد وهدفه ومدته، مع قوالب جاهزة للختمة.' },
        { name: 'الأذكار', text: 'أذكار الصباح والمساء، إضافةً إلى مساحة «أذكاري» لإضافة أذكار المستخدم الخاصة وحفظها في حسابه.' },
        { name: 'الصلوات', text: 'تُحتسب مواقيت الصلاة وفق محافظة المستخدم، وتُعرض في خط زمني واحد يبيّن موضع اللحظة الراهنة.' },
        { name: 'الصيام والسنن', text: 'تُتابَع الرواتب والوتر وقيام الليل والأيام البيض، ولكلٍّ منها عدّاد مستقل.' },
        { name: 'الصدقة', text: 'سجل خاص بالصدقات، محمي بكلمة مرور، لا يطّلع عليه أحد غير صاحب الحساب.' },
        { name: 'جدول رمضان', text: 'يُنظَّم شهر رمضان على ساعات اليوم، ويُعرض في ثلاثين يومًا موزعة على ثلاثة صفوف، مرتبطًا بالورد والصدقة والصيام والأذكار والتراويح.' },
      ],
      effects: [
        'عند إتمام ورد اليوم يُسجَّل في «وردي»، وتزداد سلسلة الالتزام يومًا.',
        'عند تسجيل صلاة أو صيام يُحتسب فورًا، ويظهر أثره في الجدول اليومي إن كان مُدرجًا فيه.',
        'عند تسجيل صدقة تُحفظ في الحساب ولا تكون مرئية لغيره.',
      ],
      related: [
        { section: 'daily', text: 'الورد أو الصيام المُدرج كمهمة يُسجَّل في القسمين معًا دون تكرار.' },
        { section: 'monthlyHabits', text: 'تظهر الصيام والورد كعادة ضمن جدول الشهر.' },
        { section: 'analytics', text: 'تدخل الإنجازات المسجلة هنا في حساب نسبة الإنجاز الأسبوعية.' },
      ],
    },
    analytics: {
      intro:
        'يعرض هذا القسم مؤشرات الأداء: ما أُنجز، وساعات الذروة، وطول سلسلة الالتزام.',
      items: [
        { name: 'تحليل الأداء والإحصائيات', text: 'نسبة الإنجاز ومعدل الطاقة على مستوى اليوم والأسبوع والشهر، في رسوم تُقرأ سريعًا.' },
        { name: 'سلسلة الالتزام', text: 'عدد الأيام المتتابعة التي أُنجزت فيها المهام.' },
        { name: 'تحديث البيانات', text: 'زر يجلب أحدث الأرقام من الجدول والعادات مباشرة.' },
      ],
      effects: [
        'عند تسجيل مهمة أو عادة تُحدَّث الأرقام في التحليلات.',
        'انقطاع يوم واحد يُعيد بدء سلسلة الالتزام، ويوضّح التقويم موضع الانقطاع.',
        'بيان ساعات الذروة يساعد على ترتيب المهام الأصعب في أوقات النشاط الأعلى.',
      ],
      related: [
        { section: 'daily', text: 'التسجيلات في الجدول اليومي هي مصدر هذه الأرقام.' },
        { section: 'monthlyHabits', text: 'تدخل نسبة الالتزام بالعادات في التحليل.' },
        { section: 'spirituality', text: 'تدخل العبادات المسجلة في نسبة الإنجاز.' },
      ],
    },
    subscription: {
      intro:
        'يُبيّن هذا القسم الباقة الحالية وتاريخ انتهائها وطريقة التجديد. ويتم الدفع بكارت الشحن، ويُفعَّل الاشتراك بعد المراجعة.',
      items: [
        { name: 'الباقة الأساسية', text: 'تشمل الجدول اليومي والعادات الشهرية، بعدد محدود من الجداول والقوالب.' },
        { name: 'باقة برو', text: 'تشمل كل ما في الأساسية مع الروحانيات كاملة، وتحليلات متقدمة، وجداول وقوالب غير محدودة.' },
        { name: 'شهري أو سنوي', text: 'يمكن اختيار الدفع شهريًا أو سنويًا، والسنوي يتضمن توفيرًا.' },
        { name: 'تفعيل الدفع', text: 'يُحوَّل المبلغ ويُرفع الإيصال، ويُفعَّل الاشتراك بعد المراجعة.' },
      ],
      effects: [
        'عند التجديد تستمر الميزات المدفوعة دون انقطاع.',
        'عند انتهاء الاشتراك يعود الحساب إلى الباقة المجانية حتى التجديد.',
        'عند رفع الإيصال يظهر الطلب في التنبيهات حتى تتم مراجعته.',
      ],
      related: [
        { section: 'profile', text: 'بيانات الحساب وإعداداته في الملف الشخصي.' },
        { section: 'spirituality', text: 'الروحانيات كاملة جزء من باقة برو.' },
      ],
    },
    notifications: {
      intro: 'نظام التذكير يعمل على مرحلتين: المتصفح يسمح بالإشعارات مرة واحدة، والخادم يرسل التذكير في وقته حتى لو كان الموقع مغلقاً.',
      items: [
        { name: 'الإشعارات والتذكير', text: 'الصفحة الرئيسية للتذكيرات: حالة الإذن، المفتاح العام، ومفاتيح الأقسام مع عدد التذكيرات وأقرب موعد لكل قسم.' },
        { name: 'مفتاح كل قسم', text: 'كل قسم مستقل: إيقاف قسم لا يوقف باقي الأقسام، ومفتاح «إشعارات كل الأقسام» يوقفها جميعاً.' },
        { name: 'تذكير جديد', text: 'يُحدَّد العنصر (مهمة أو عادة أو غير ذلك)، ثم التوقيت: قبل الموعد بمدة محددة أو في وقت ثابت.' },
        { name: 'التكرار', text: 'يومي، أيام محددة، أسبوعي، شهري، أو كل عدد ساعات. لا يوجد حد أقصى لعدد التذكيرات اليومية.' },
        { name: 'الصوت والتقديم الافتراضي', text: 'يُحفظان على الحساب: الصوت يحدد إن كان الإشعار يصلك بصوت أو صامتاً، والتقديم الافتراضي هو ما يبدأ به شيت التذكير.' },
        { name: 'لو الإشعارات مقفولة', text: 'يبقى التذكير في جرس الموقع، ويمكن السماح بالإشعارات من إعدادات الموقع في المتصفح لاحقاً دون فقدان أي تذكير.' },
      ],
      effects: [
        'وصول التذكير والتطبيق مغلق بعد منح الإذن.',
        'نسخة من كل تذكير محفوظة في جرس الموقع.',
      ],
      related: [
        { section: 'daily', text: 'ربط التذكير بمهام الجدول اليومي.' },
        { section: 'monthlyHabits', text: 'ربط التذكير بعادات الشهر.' },
      ],
    },
    profile: {
      intro:
        'يجمع هذا القسم بيانات المستخدم وإعداداته: الاسم والصورة، ولغة الموقع، ومظهر الصفحة، والتنبيهات، وكلمة المرور.',
      items: [
        { name: 'البيانات الشخصية', text: 'يمكن تعديل الاسم ورقم الهاتف، ويبقى البريد الإلكتروني دون تغيير.' },
        { name: 'الصورة', text: 'تُرفع صورة من الجهاز، وفي حال عدم وجودها يُعرض أول حرفين من الاسم.' },
        { name: 'كلمة المرور', text: 'تُغيَّر بإدخال كلمة المرور الحالية أولًا.' },
        { name: 'اللغة والمظهر', text: 'يمكن تغيير لغة الموقع بين العربية والإنجليزية، واختيار مظهر الصفحة.' },
        { name: 'التنبيهات', text: 'يُضبط وقت الهدوء وصوت التنبيهات.' },
      ],
      effects: [
        'تغيير اللغة يغيّر الموقع كاملًا واتجاه الصفحة معه.',
        'تغيير الصورة يظهر في القائمة وأعلى الصفحة مباشرة.',
        'حذف الحساب يزيل البيانات، ولا يمكن التراجع عن هذه الخطوة.',
      ],
      related: [
        { section: 'subscription', text: 'حالة الاشتراك وتجديده في صفحة الاشتراك.' },
        { section: 'daily', text: 'إعدادات التنبيهات هنا تتحكم في تنبيهات الجدول.' },
      ],
    },
  },
}

const en: GuideContent = {
  simple: {
    daily: {
      intro:
        'This is where you plan your day, hour by hour. You add your tasks, give each one a time and a priority, and tick off what you finish so you can see where you stand.',
      items: [
        { name: 'جدولي اليومي العام', text: 'The main schedule everything else in the app runs on, with all your tasks in time order.' },
        { name: 'إضافة مهمة جديدة', text: 'You type the task name, set a start and end time, and pick a priority: high, medium or low.' },
        { name: 'شريط الشهر', text: 'A strip above the table shows the whole month as one run of days; swipe or use the arrows, and tap any day to open it.' },
        { name: 'ربط العادات', text: 'You can link a task to a habit, so ticking the task records the habit too, without marking it twice.' },
        { name: 'التنبيهات', text: 'You get a reminder before each task, and you can set quiet hours when no reminders go out.' },
      ],
      effects: [
        'Ticking a task updates today’s completion rate right away.',
        'Ticking a task that is linked to a habit records the habit as well, and it shows in the monthly table.',
        'Finishing every task of the day counts the day as complete in your streak.',
      ],
      related: [
        { section: 'monthlyHabits', text: 'A task you do every day can become a habit you track across the whole month.' },
        { section: 'templates', text: 'If you do not know where to start, a ready template fills the schedule with tasks for you.' },
        { section: 'analytics', text: 'Every tick or delay here feeds the analytics, which is where your completion rate comes from.' },
      ],
    },
    monthlyHabits: {
      intro:
        'This is the whole month laid out against your habits. Each habit has a cell on every day: you mark what you did and see at a glance whether you are keeping up.',
      items: [
        { name: 'مركز متابعة العادات الشهرية', text: 'A grid of the month’s days and your habits, marked day by day in seconds.' },
        { name: 'الالتزام اليومي والالتزام الشهري', text: 'Shows how consistent you are today and across the month, and how many habits are left to reach your goal.' },
        { name: 'أضف عاداتك للهدف', text: 'You set your habits and your goal, and the app tells you how many more you need to get there.' },
        { name: 'المساعد الذكي لتحليل العادات', text: 'Reads your habit record and sums up how you are doing.' },
      ],
      effects: [
        'Marking a habit colours its cell and updates both the daily and monthly consistency rates.',
        'Adding a new habit shows it across the month from the day you add it.',
        'Skipping days lowers the monthly rate, and you see that effect in the analytics.',
      ],
      related: [
        { section: 'daily', text: 'A habit linked to a task is recorded straight from the daily schedule.' },
        { section: 'analytics', text: 'Your consistency rate feeds the performance analysis and the streak.' },
        { section: 'spirituality', text: 'Wird, fasting and charity are recorded as habits here.' },
      ],
    },
    schedules: {
      intro:
        'This is where you manage the schedules themselves: create a new one, choose how long it runs, then edit or delete what you no longer need.',
      items: [
        { name: 'إنشاء جدول جديد', text: 'You name the schedule and choose its length: weekly (7 days), monthly (30 days) or yearly (a full year).' },
        { name: 'تاريخ البداية والنهاية', text: 'You set when the schedule starts and ends, and the app fills in the days.' },
        { name: 'تعديل وحذف', text: 'You can change a schedule’s name or length, or delete it after confirming.' },
        { name: 'تصدير وطباعة PDF', text: 'Export the schedule as a PDF to print or keep.' },
      ],
      effects: [
        'Creating a schedule activates it and it shows in the daily schedule straight away.',
        'Changing the length rebuilds the schedule’s days to the new range.',
        'Deleting a schedule removes its tasks with it, once you confirm.',
      ],
      related: [
        { section: 'daily', text: 'The active schedule is the one shown on the daily schedule page.' },
        { section: 'templates', text: 'A ready template creates a schedule already filled with tasks instead of a blank one.' },
        { section: 'subscription', text: 'How many schedules you can keep depends on your plan.' },
      ],
    },
    templates: {
      intro:
        'If you do not know where to start, this is a gallery of ready-made schedules with their tasks already written. Pick one and a new schedule is created for you.',
      items: [
        { name: 'معرض القوالب الجاهزة', text: 'All the templates in one place, so you pick the one closest to your day.' },
        { name: 'قالب العمل والإنتاجية', text: 'Work tasks in order: plan review, answering email, a focus session, and a follow-up meeting.' },
        { name: 'قالب الدراسة والتحصيل', text: 'Study tasks: reviewing lectures, working through exercises, and a full read-through.' },
        { name: 'قالب الحياة المتوازنة', text: 'A day that holds worship, exercise, work and family time, spread across the hours.' },
      ],
      effects: [
        'Picking a template creates a new schedule with its tasks and takes you to it.',
        'Editing those tasks later only changes your schedule, never the template itself.',
        'Starting without a template gives you an empty schedule to fill yourself.',
      ],
      related: [
        { section: 'schedules', text: 'Every template produces a schedule in the schedules section.' },
        { section: 'daily', text: 'Once the schedule exists, its tasks appear in the daily schedule.' },
      ],
    },
    spirituality: {
      intro:
        'This is the religious side of the app. It brings the Mushaf, your wird, adhkar, prayers, fasting, charity and the Ramadan schedule into one place, all tied to your daily schedule.',
      items: [
        { name: 'المصحف', text: 'The full Mushaf, 604 pages like the printed copy. Tap any verse for its tafsir, listen to the recitation, and set a bookmark to come back to.' },
        { name: 'الورد والختمة', text: 'More than one wird at a time, each with its own pages, goal and duration, plus ready templates for a full completion.' },
        { name: 'الأذكار', text: 'Morning and evening adhkar are ready, and “My adhkar” lets you add your own, saved to your account.' },
        { name: 'الصلوات', text: 'Prayer times for your governorate, laid out on a single timeline so you can see where you are in the day.' },
        { name: 'الصيام والسنن', text: 'Rawatib, witr, qiyam and the white days, each with its own counter.' },
        { name: 'الصدقة', text: 'A record of your charity, locked behind a password only you can open.' },
        { name: 'جدول رمضان', text: 'Ramadan by the hour, with the whole month in thirty days across three rows, linked to wird, charity, fasting, adhkar and tarawih.' },
      ],
      effects: [
        'Finishing today’s wird records it in “My wird” and adds a day to your streak.',
        'Recording a prayer or a fast counts immediately, and also in your daily schedule if you added it there as a task.',
        'Recording charity saves it to your account where nobody else can see it.',
      ],
      related: [
        { section: 'daily', text: 'A wird or fast you add as a task in your schedule is recorded in both places at once.' },
        { section: 'monthlyHabits', text: 'Fasting and wird show up as habits in the monthly table.' },
        { section: 'analytics', text: 'What you record here counts towards your weekly completion rate.' },
      ],
    },
    analytics: {
      intro:
        'This is where the numbers are: how much you finished, when your peak hours are, and how long your streak has run.',
      items: [
        { name: 'تحليل الأداء والإحصائيات', text: 'Completion rate and energy level by day, week and month, in charts you can read at a glance.' },
        { name: 'سلسلة الالتزام', text: 'How many days in a row you have finished your tasks.' },
        { name: 'تحديث البيانات', text: 'A button that pulls the latest numbers from your schedule and habits.' },
      ],
      effects: [
        'Ticking a task or habit updates the numbers here.',
        'Missing a day restarts the streak, and the calendar marks where it broke.',
        'Seeing your peak hours helps you put the hardest tasks where you are strongest.',
      ],
      related: [
        { section: 'daily', text: 'Ticks in the daily schedule are the source of these numbers.' },
        { section: 'monthlyHabits', text: 'Your habit consistency feeds the analysis.' },
        { section: 'spirituality', text: 'Recorded worship counts towards your completion rate.' },
      ],
    },
    subscription: {
      intro:
        'This is your plan: what you are on now, when it ends, and how to renew. Payment is by top-up card and the plan activates after review.',
      items: [
        { name: 'الباقة الأساسية', text: 'The daily schedule and monthly habits, with a limited number of schedules and templates.' },
        { name: 'باقة برو', text: 'Everything in Basic plus the full spirituality section, advanced analytics, and unlimited schedules and templates.' },
        { name: 'شهري أو سنوي', text: 'Pay monthly or yearly, and the yearly plan saves you money.' },
        { name: 'تفعيل الدفع', text: 'You transfer the amount and upload the receipt, and the plan activates once it is reviewed.' },
      ],
      effects: [
        'Renewing keeps your paid features running without a gap.',
        'When the plan ends, the account drops to the free plan until you renew.',
        'Uploading a receipt shows the request in your notifications until it is reviewed.',
      ],
      related: [
        { section: 'profile', text: 'Your account details and settings live in the profile.' },
        { section: 'spirituality', text: 'The full spirituality section is part of the Pro plan.' },
      ],
    },
    notifications: {
      intro: 'A reminder reaches you on its own, even with the site closed, once you allow notifications in the browser.',
      items: [
        { name: 'Notifications and reminders', text: 'From the menu, or from the notifications card in your profile. Tap «Allow» and accept in the browser; the line then reads that notifications are allowed.' },
        { name: 'One switch per section', text: 'Every section has its own switch, and the master switch turns them all off at once.' },
        { name: 'A new reminder', text: 'From the section page tap «New reminder», pick the task or habit, then choose a lead before it (10m / 30m / an hour / two hours) or a fixed time.' },
        { name: 'Repeat', text: 'Daily, chosen weekdays, weekly, monthly, or every N hours. There is no daily cap.' },
        { name: 'Sound and the default lead', text: 'In your profile: sound decides whether a reminder arrives with sound or silently, and the default lead is what a new reminder starts with.' },
        { name: 'When notifications are blocked', text: 'The reminder waits in the site bell, and you can allow notifications from the browser site settings at any time.' },
      ],
      effects: [
        'A reminder arrives with the app closed, after allowing notifications once.',
        'Every reminder is also kept in the site bell, so nothing is lost.',
      ],
      related: [
        { section: 'daily', text: 'Reminders for the daily schedule tasks.' },
        { section: 'monthlyHabits', text: 'Reminders for monthly habits.' },
      ],
    },
    profile: {
      intro:
        'This is your own account: your name and photo, the site language, how the page looks, your reminders and your password.',
      items: [
        { name: 'البيانات الشخصية', text: 'You can change your name and phone number; the email stays as it is.' },
        { name: 'الصورة', text: 'Upload a photo from your phone or computer; without one, the first two letters of your name are shown.' },
        { name: 'كلمة المرور', text: 'Change it by entering your current password first.' },
        { name: 'اللغة والمظهر', text: 'Switch the site between Arabic and English, and choose how the page looks.' },
        { name: 'التنبيهات', text: 'Set quiet hours and the reminder sound.' },
      ],
      effects: [
        'Changing the language switches the whole site, and the page direction with it.',
        'Changing your photo updates it in the menu and the header right away.',
        'Deleting your account removes your data, and that step cannot be undone.',
      ],
      related: [
        { section: 'subscription', text: 'Your plan status and renewal are on the subscription page.' },
        { section: 'daily', text: 'The reminder settings here control your schedule reminders.' },
      ],
    },
  },
  formal: {
    daily: {
      intro:
        'The daily schedule is the platform’s primary planning surface: the day is organised hour by hour, and tasks are recorded with their times, priorities and completion state.',
      items: [
        { name: 'جدولي اليومي العام', text: 'The reference schedule the rest of the platform builds on, with tasks ordered by time.' },
        { name: 'إضافة مهمة جديدة', text: 'A task is entered with its name, start and end times, and priority: high, medium or low.' },
        { name: 'شريط الشهر', text: 'A continuous strip of the month’s days, navigated by swipe or arrows and opened by tapping a day.' },
        { name: 'ربط العادات', text: 'A task may be linked to a habit, so completing the task records the habit automatically without duplicate entry.' },
        { name: 'التنبيهات', text: 'Reminders are sent before task times, and a quiet period can be set during which none are sent.' },
      ],
      effects: [
        'Completing a task updates the day’s completion rate immediately.',
        'Completing a linked task records the habit with it, and the habit appears in the monthly table.',
        'Completing every task of the day counts the day as complete in the streak.',
      ],
      related: [
        { section: 'monthlyHabits', text: 'A recurring task can be turned into a habit tracked across the month.' },
        { section: 'templates', text: 'A ready template supplies a schedule already filled with tasks rather than an empty page.' },
        { section: 'analytics', text: 'Every completion or postponement is counted in the analytics, from which the completion rate is derived.' },
      ],
    },
    monthlyHabits: {
      intro:
        'The monthly habit section sets the whole month against the user’s habits, allowing consistency to be recorded day by day and measured.',
      items: [
        { name: 'مركز متابعة العادات الشهرية', text: 'A grid combining the month’s days and the user’s habits, in which adherence is recorded day by day.' },
        { name: 'الالتزام اليومي والالتزام الشهري', text: 'Consistency is calculated for the day and for the month, and the habits remaining to reach the goal are shown.' },
        { name: 'أضف عاداتك للهدف', text: 'The user defines habits and a goal, and the platform reports what remains to reach it.' },
        { name: 'المساعد الذكي لتحليل العادات', text: 'Analyses habit performance and summarises the user’s consistency.' },
      ],
      effects: [
        'Recording a habit updates its cell and both the daily and monthly consistency rates.',
        'A newly added habit appears across the month from its date of addition.',
        'Omitted days lower the monthly rate, and the effect appears in the analytics.',
      ],
      related: [
        { section: 'daily', text: 'A habit linked to a task is recorded automatically from the daily schedule.' },
        { section: 'analytics', text: 'The consistency rate feeds the performance analysis and the streak.' },
        { section: 'spirituality', text: 'Wird, fasting and charity are recorded as habits in this section.' },
      ],
    },
    schedules: {
      intro:
        'This section concerns the management of schedules themselves: creating one, setting its duration, and editing or deleting what exists.',
      items: [
        { name: 'إنشاء جدول جديد', text: 'The schedule is named and its duration selected: weekly at seven days, monthly at thirty, or yearly for a full year.' },
        { name: 'تاريخ البداية والنهاية', text: 'Start and end dates are set, and the schedule’s days are generated automatically.' },
        { name: 'تعديل وحذف', text: 'A schedule’s name or duration can be changed, and it can be deleted after confirmation.' },
        { name: 'تصدير وطباعة PDF', text: 'The schedule can be exported as a PDF for printing or archiving.' },
      ],
      effects: [
        'Creating a schedule activates it, and it appears in the daily schedule immediately.',
        'Changing the duration rebuilds the schedule’s days to the new range.',
        'Deletion removes the schedule’s tasks with it, after confirmation.',
      ],
      related: [
        { section: 'daily', text: 'The active schedule is the one displayed on the daily schedule page.' },
        { section: 'templates', text: 'A ready template produces a schedule already populated with tasks.' },
        { section: 'subscription', text: 'The number of schedules available depends on the subscription plan.' },
      ],
    },
    templates: {
      intro:
        'This section holds ready-made templates with their tasks already defined; selecting one produces a new schedule carrying those tasks.',
      items: [
        { name: 'معرض القوالب الجاهزة', text: 'All templates in one gallery, from which the appropriate one is chosen.' },
        { name: 'قالب العمل والإنتاجية', text: 'Ordered work tasks: plan review, correspondence, a focus session, and a follow-up meeting.' },
        { name: 'قالب الدراسة والتحصيل', text: 'Study tasks: lecture review, exercise work, and comprehensive reading.' },
        { name: 'قالب الحياة المتوازنة', text: 'A day combining worship, exercise, work and family time, distributed across the hours.' },
      ],
      effects: [
        'Selecting a template creates a new schedule with its tasks and opens it.',
        'Subsequent edits to those tasks affect the schedule, never the template itself.',
        'Starting without a template produces an empty schedule to be filled manually.',
      ],
      related: [
        { section: 'schedules', text: 'Each template produces a schedule within the schedules section.' },
        { section: 'daily', text: 'The resulting schedule’s tasks appear in the daily schedule.' },
      ],
    },
    spirituality: {
      intro:
        'This section is devoted to the spiritual side, gathering daily religious tracking tools in one place, tied to the user’s schedule and habit record.',
      items: [
        { name: 'المصحف', text: 'A complete Mushaf of 604 pages, with tafsir on tapping a verse, recitation playback, and a saved reading position.' },
        { name: 'الورد والختمة', text: 'Multiple wirds may run concurrently, each with its own range, goal and duration, alongside ready completion templates.' },
        { name: 'الأذكار', text: 'Morning and evening adhkar, together with “My adhkar” for the user’s own selections, saved to the account.' },
        { name: 'الصلوات', text: 'Prayer times are calculated for the user’s governorate and displayed on a single timeline marking the current moment.' },
        { name: 'الصيام والسنن', text: 'Rawatib, witr, qiyam and the white days are tracked, each with an independent counter.' },
        { name: 'الصدقة', text: 'A private charity record, protected by a password and visible only to the account holder.' },
        { name: 'جدول رمضان', text: 'Ramadan is organised by the hour and displayed across thirty days in three rows, linked to wird, charity, fasting, adhkar and tarawih.' },
      ],
      effects: [
        'Completing the day’s wird records it in “My wird” and adds a day to the streak.',
        'Recording a prayer or fast counts immediately, and is reflected in the daily schedule where listed there.',
        'Recording charity stores it in the account, where it is not visible to anyone else.',
      ],
      related: [
        { section: 'daily', text: 'A wird or fast entered as a task is recorded in both sections without duplication.' },
        { section: 'monthlyHabits', text: 'Fasting and wird appear as habits in the monthly table.' },
        { section: 'analytics', text: 'Records made here contribute to the weekly completion rate.' },
      ],
    },
    analytics: {
      intro:
        'This section presents performance indicators: what was completed, the peak hours, and the length of the consistency streak.',
      items: [
        { name: 'تحليل الأداء والإحصائيات', text: 'Completion rate and energy level across day, week and month, presented in quickly readable charts.' },
        { name: 'سلسلة الالتزام', text: 'The number of consecutive days on which tasks were completed.' },
        { name: 'تحديث البيانات', text: 'A control that retrieves the latest figures from the schedule and habits.' },
      ],
      effects: [
        'Recording a task or habit updates the figures here.',
        'A single missed day restarts the streak, and the calendar marks where it broke.',
        'Peak-hour data supports scheduling the most demanding tasks at times of highest capacity.',
      ],
      related: [
        { section: 'daily', text: 'Records made in the daily schedule are the source of these figures.' },
        { section: 'monthlyHabits', text: 'Habit consistency contributes to the analysis.' },
        { section: 'spirituality', text: 'Recorded acts of worship contribute to the completion rate.' },
      ],
    },
    subscription: {
      intro:
        'This section states the current plan, its end date and the renewal route. Payment is made by top-up card, and the subscription activates after review.',
      items: [
        { name: 'الباقة الأساسية', text: 'Includes the daily schedule and monthly habits, with a limited number of schedules and templates.' },
        { name: 'باقة برو', text: 'Includes everything in Basic together with the full spirituality section, advanced analytics, and unlimited schedules and templates.' },
        { name: 'شهري أو سنوي', text: 'Payment may be monthly or yearly, with the yearly option carrying a saving.' },
        { name: 'تفعيل الدفع', text: 'The amount is transferred and the receipt uploaded, and the subscription activates after review.' },
      ],
      effects: [
        'Renewal maintains paid features without interruption.',
        'On expiry the account reverts to the free plan until renewal.',
        'An uploaded receipt appears in notifications until it is reviewed.',
      ],
      related: [
        { section: 'profile', text: 'Account details and settings are held in the profile.' },
        { section: 'spirituality', text: 'The full spirituality section forms part of the Pro plan.' },
      ],
    },
    notifications: {
      intro: 'Reminders work in two stages: the browser grants notification permission once, and the server sends each reminder at its time even when the site is closed.',
      items: [
        { name: 'Notifications and reminders', text: 'The main reminders page: permission state, the master switch, and a switch per section with its reminder count and nearest time.' },
        { name: 'One switch per section', text: 'Sections are independent: turning one off leaves the rest running, and the master switch stops them all.' },
        { name: 'A new reminder', text: 'The item is chosen (task, habit, or another subject), then the timing: a lead before its time, or a fixed time.' },
        { name: 'Repeat', text: 'Daily, chosen weekdays, weekly, monthly, or every N hours. No daily cap applies.' },
        { name: 'Sound and the default lead', text: 'Both are stored on the account: sound decides silent or audible delivery, and the default lead is what the reminder sheet starts with.' },
        { name: 'When notifications are blocked', text: 'The reminder stays in the site bell, and permission can be granted later from the browser site settings without losing anything.' },
      ],
      effects: [
        'Delivery with the application closed, once permission is granted.',
        'A copy of every reminder is kept in the site bell.',
      ],
      related: [
        { section: 'daily', text: 'Ties reminders to the daily schedule.' },
        { section: 'monthlyHabits', text: 'Ties reminders to the month habits.' },
      ],
    },
    profile: {
      intro:
        'This section gathers the user’s details and settings: name and photo, site language, page appearance, reminders and password.',
      items: [
        { name: 'البيانات الشخصية', text: 'Name and phone number may be edited; the email address remains unchanged.' },
        { name: 'الصورة', text: 'A photo may be uploaded from the device; where none exists, the first two letters of the name are displayed.' },
        { name: 'كلمة المرور', text: 'Changing the password requires entering the current one first.' },
        { name: 'اللغة والمظهر', text: 'The site language may be switched between Arabic and English, and the page appearance selected.' },
        { name: 'التنبيهات', text: 'Quiet hours and the reminder sound are configured here.' },
      ],
      effects: [
        'Changing the language switches the entire site, including page direction.',
        'Changing the photo updates it in the menu and the header immediately.',
        'Deleting the account removes its data, and the step cannot be undone.',
      ],
      related: [
        { section: 'subscription', text: 'Subscription status and renewal are handled on the subscription page.' },
        { section: 'daily', text: 'The reminder settings here govern schedule reminders.' },
      ],
    },
  },
}

/** Content for every site language, keyed by locale code. */
export const GUIDE_CONTENT: Record<'ar' | 'en', GuideContent> = { ar, en }

export default GUIDE_CONTENT
