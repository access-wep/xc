# مصادر المؤثرات الصوتية

كل الملفات هنا من Mixkit، بموجب **Mixkit Free License** (استخدام تجاري مجاني، بدون شرط ذكر المصدر، وممنوع إعادة نشر الملف نفسه كملف مستقل).
كل الملفات محوّلة لـmono بمعدل 64kbps لتخفيف الحجم.

| الملف | المصدر | الأصل |
|---|---|---|
| `rain.mp3` | Rain long loop | https://mixkit.co/free-sound-effects/rain/ — https://assets.mixkit.co/active_storage/sfx/2394/2394-preview.mp3 |
| `thunder-bed.mp3` | هدير رعد متواصل — مجمّع من 4 تسجيلات (تحت) | https://mixkit.co/free-sound-effects/thunder/ |
| `thunder-clap-close.mp3` | Strong close thunder explosion | https://assets.mixkit.co/active_storage/sfx/1300/1300-preview.mp3 |
| `thunder-clap-far.mp3` | Distant thunder storm explosion | https://assets.mixkit.co/active_storage/sfx/1292/1292-preview.mp3 |
| `thunder-clap-mid.mp3` | Close explosion thunder | https://assets.mixkit.co/active_storage/sfx/1299/1299-preview.mp3 |
| `fire-bed.mp3` | Campfire night wind | https://mixkit.co/free-sound-effects/fire/ — https://assets.mixkit.co/active_storage/sfx/1736/1736-preview.mp3 |
| `fire-crackle.mp3` | Fire crackling | https://mixkit.co/free-sound-effects/fire/ — https://assets.mixkit.co/active_storage/sfx/1332/1332-preview.mp3 |

## الرعد: هدير مستمر + قصفات متفرقة

مكتبة Mixkit مفيهاش رعد جاهز بالشكل المطلوب: كل تسجيل يا إما قصفة واحدة بتخفت وتسكت، يا إما مطر ورعد مع بعض. فالمؤثر مبني من طبقتين:

### 1. الهدير (`thunder-bed.mp3`)

1. **المصادر**: `1296` Thunder deep rumble، `1297` Big thunder rumble، `1299` Close explosion thunder، `2409` Storm rumble starting.
2. **التراكب**: كل تسجيل بيتكرر أكتر من مرة بإزاحات مختلفة (٠، ٤.٥، ٩، ١٣، ١٨، ٢٢.٥ … ثانية) وبمستويات مختلفة، فبيبقى فيه صوت رعد شغال طول الوقت من غير فجوة.
3. **الـloop المخفي**: آخر ٧ ثواني من الـ54 بيتعملها crossfade مع أول ٧ ثواني، فالملف بيرجع لأوله من غير قطع ولا نقرة (الفرق عند نقطة الالتفاف 0.003 مقابل أكبر قفزة داخل الملف 0.017).
4. **النتيجة**: ٤٧ ثانية، متوسط RMS ‎-27dB (بيعلّى وينزل في حدود ‎±2dB)، وأغلب الطاقة تحت 300Hz.

### 2. القصفات (`thunder-clap-*.mp3`)

تلات قصفات بطابع مختلف، كل واحدة مقصوصة على القصفة نفسها بفيد خروج ثانية عند الآخر:

- `thunder-clap-close.mp3` — قريبة وقوية، ٧ ثواني.
- `thunder-clap-far.mp3` — بعيدة، ٧ ثواني.
- `thunder-clap-mid.mp3` — متوسطة، ٨ ثواني.

التوقيت مش ثابت: الكود بيختار قصفة عشوائية من التلاتة، ويشغّلها بمستوى عشوائي بين ٧٥٪ و١٠٠٪، وبعدها بيستنى مدة عشوائية بين ٤ و٨ ثواني قبل القصفة اللي بعدها، مع fade in ١٤٠ms وfade out ٣٢٠ms لكل قصفة. فالرعد بيضرب بشكل غير منتظم فوق الهدير المستمر.
