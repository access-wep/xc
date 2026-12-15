# مصادر المؤثرات الصوتية

كل الملفات هنا من Mixkit، بموجب **Mixkit Free License** (استخدام تجاري مجاني، بدون شرط ذكر المصدر، وممنوع إعادة نشر الملف نفسه كملف مستقل).
الملفات محوّلة لـmono بمعدل 64kbps لتخفيف الحجم.

| الملف | المصدر | الأصل |
|---|---|---|
| `rain.mp3` | Rain long loop | https://mixkit.co/free-sound-effects/rain/ — https://assets.mixkit.co/active_storage/sfx/2394/2394-preview.mp3 |
| `thunder.mp3` | هدير رعد متواصل — مجمّع من 4 تسجيلات (تحت) | https://mixkit.co/free-sound-effects/thunder/ |
| `fire-bed.mp3` | Campfire night wind | https://mixkit.co/free-sound-effects/fire/ — https://assets.mixkit.co/active_storage/sfx/1736/1736-preview.mp3 |
| `fire-crackle.mp3` | Fire crackling | https://mixkit.co/free-sound-effects/fire/ — https://assets.mixkit.co/active_storage/sfx/1332/1332-preview.mp3 |

## `thunder.mp3` — إزاي اتعمل

مكتبة Mixkit مفيهاش هدير رعد متواصل: كل التسجيلات قصفة واحدة بتعلو وتخفت (سكوت في الآخر)، فلو اتلفّت على loop بتسمع نفس القصفة كل شوية.
عشان كده الملف اتبنى كطبقة (bed) متواصلة من 4 تسجيلات، وبعدين اتعمله loop مخفي:

1. **المصادر**: `1296` Thunder deep rumble، `1297` Big thunder rumble، `1299` Close explosion thunder، `2409` Storm rumble starting (كلها من صفحة الرعد على Mixkit).
2. **التراكب**: كل تسجيل بيتكرر أكتر من مرة بإزاحات مختلفة (٠، ٤.٥، ٩، ١٣، ١٨، ٢٢.٥ … ثانية) وبمستويات مختلفة، فبيبقى فيه صوت رعد شغال طول الوقت من غير فجوة، والتغيير في الشدة بيبقى بطيء وطبيعي مش متكرر.
3. **الـloop المخفي**: آخر ٧ ثواني من الـ54 بيتعملها crossfade مع أول ٧ ثواني، فالملف بيرجع لأوله من غير أي قطع أو نقرة (الفرق عند نقطة الالتفاف 0.003 مقابل أكبر قفزة داخل الملف 0.017).
4. **النتيجة**: ٤٧ ثانية، mono 64kbps، متوسط RMS ‎-27dB (تقلّ وتعلّى في حدود ‎±2dB)، وأغلب الطاقة تحت 300Hz.
