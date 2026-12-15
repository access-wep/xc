# مصادر المؤثرات الصوتية (CC0)

كل الملفات هنا من **Freesound** بترخيص **Creative Commons 0 (CC0 1.0 — ملكية عامة)**، يعني مسموح الاستخدام التجاري وإعادة التوزيع بدون أي شرط نسب ولا قيود. صفحة الترخيص: https://creativecommons.org/publicdomain/zero/1.0/

كل الملفات معالَجة عندنا: mono، 44.1kHz، 64kbps. الملفات المستمرة (مطر/رعد/نار) معمولها **لوب مخفي**: آخر جزء من الملف بيتعمل crossfade مع أوله، فبيرجع لأوله من غير قطع ولا نقرة.

| الملف | المدة | الحجم | المصدر (صفحة الصوت) | صاحب التسجيل |
|---|---|---|---|---|
| `thunder-bed.mp3` | 47.0s | 367KB | https://freesound.org/s/867420/ — "Distance rumbling thunder" | wrinkledsack |
| `thunder-clap-close.mp3` | 7.0s | 55KB | https://freesound.org/s/436794/ — "Thunder Clap2" | roboroo |
| `thunder-clap-far.mp3` | 8.0s | 63KB | https://freesound.org/s/234736/ — "thunder rumble 1.wav" | FenrirFangs |
| `thunder-clap-mid.mp3` | 6.2s | 49KB | https://freesound.org/s/696550/ — "thunder11" | saha213131 |
| `rain.mp3` | 34.0s | 266KB | https://freesound.org/s/833924/ — "Rain on the House Roof Window #001" | bassimat |
| `fire-bed.mp3` | 34.0s | 266KB | https://freesound.org/s/182368/ — "Fire Crackling 02.mp3" | kingsrow |
| `fire-crackle.mp3` | 12.0s | 94KB | https://freesound.org/s/182368/ — "Fire Crackling 02.mp3" | kingsrow |

الإجمالي: **1.16MB**.

## طريقة التجهيز

- **`thunder-bed.mp3`**: من تسجيل رعد بعيد طوله ٨ دقايق. اتاخد منه ٥٤ ثانية، اتعمل عليه lowpass عند 400Hz عشان يفضل هدير من غير سس، اترفع مستواه لمتوسط RMS ‎-27dB، وبعدين اتعمله لوب مخفي بـcrossfade ٧ ثواني → ٤٧ ثانية نهائية. النتيجة: أغلب الطاقة تحت 300Hz (٧٨٪)، والتغيير في الشدة بطيء وطبيعي (±2dB).
- **القصفات**: تلات تسجيلات مختلفة بطابع قريب/متوسط/بعيد، كل واحدة مقصوصة على القصفة نفسها بفيد خروج ثانية، ومستوياتها متوازنة (قريبة أعلى، بعيدة أوطى). التوقيت عشوائي في الكود: قصفة عشوائية من التلاتة، بمستوى عشوائي ٧٥–١٠٠٪، وبعدها ٤–٨ ثواني قبل اللي بعدها، مع fade in ١٤٠ms وfade out ٣٢٠ms.
- **`rain.mp3`**: تسجيل مطر مستقر (انحراف شدة ٠.٩dB)، اتاخد منه ٤٠ ثانية ولوب مخفي بـcrossfade ٦ ثواني → ٣٤ ثانية.
- **`fire-bed.mp3`**: نفس تسجيل النار بفلتر lowpass عند 500Hz (هدير النار) + لوب مخفي ٦ ثواني.
- **`fire-crackle.mp3`**: نفس التسجيل بفلتر highpass عند 2.5kHz مع ضغط (compressor) عشان الطقطقة تبان، + لوب مخفي ثانيتين.
