# MY - LOFT — المرحلة التالية: أساس قاعدة البيانات

هذه نسخة مصدر تطويرية (v0.2.0) مبنية على واجهة البداية السابقة، وتضيف طبقة تخزين قابلة للتشغيل على Android باستخدام SQLite، مع IndexedDB كبديل عند معاينة الويب.

## الملفات الجديدة
- `package.json`: اعتماديات Vite وCapacitor وSQLite.
- `capacitor.config.ts`: إعداد غلاف Android باسم `com.myloft.app`.
- `src/db.js`: تهيئة قاعدة البيانات، الجداول، وإضافة/قراءة/حذف السجلات.
- `src/birds.js`: وظائف الحمام الأساسي والحَضّان، مع فصل الأب/الأم الحقيقيين عن الأب/الأم الحاضنين.
- `tests/`: اختبارات أولية لقواعد تصنيف الحمام وفصل بيانات النسب.
- `index.html`: واجهة النموذج السابق محفوظة كما هي في هذه المرحلة.

## قاعدة البيانات
تُنشأ جداول: birds, pairs, incubations, health_records, preventive_tasks, feed_records, finance_entries, app_meta.

## التشغيل محليًا للمطور
1. تثبيت Node.js 20 أو أحدث.
2. `npm install`
3. `npm test`
4. `npm run dev`

## تجهيز Android لاحقًا
يتطلب Android Studio وSDK وJDK 21. بعد تثبيت الاعتماديات وإضافة منصة Android: `npx cap add android` ثم `npm run android:sync`.

## ملاحظات صريحة
- هذه مرحلة تأسيس قاعدة البيانات ومصدر Android، وليست APK مبنيًا أو مثبتًا بعد.
- واجهة `index.html` الحالية ما زالت تستخدم تخزينها المحلي القديم؛ توصيل كل شاشاتها بطبقة SQLite الجديدة هو خطوة الدمج التالية، ولا ندّعي أن ذلك اكتمل.
- خدمة المجتمع والمزامنة السحابية وQR العام تتطلب خادمًا واتصالًا بالإنترنت.
- المالية لا تُعامل كآمنة بعد؛ يلزم تشفير فعلي وإدارة مفاتيح قبل تخزين معلومات مالية حساسة.


## v0.4 — تحسين ملف الطير والقائمة
- إضافة البحث بالاسم ورقم الحلقة والسلالة والجنس والحالة في قائمة الحمام الأساسي والحَضّان.
- بطاقات القائمة تعرض الصورة والاسم والحالة ورقم الحلقة والسلالة.
- ملف الطير أصبح يتيح تعديل البيانات، تغيير الصورة، وتغيير الحالة.
- إضافة الأرشفة بدل الحذف المباشر من ملف الطير؛ الأرشفة تخفي السجل من القائمة النشطة ولا تمسح بياناته.
- يستخدم التطبيق نفس مفتاح التخزين المحلي `myloft-v1`، لذلك لا يغيّر مفتاح التخزين الحالي. مع ذلك يجب أخذ نسخة احتياطية JSON قبل تثبيت أي APK جديد.
- التحقق المنفذ: فحص JavaScript عبر `node --check` نجح.
- لم يتم بناء APK أو اختباره على جهاز Android في هذا الإصدار. كما أن مزامنة السحابة، QR الفعلي، وتخزين SQLite المربوط بالواجهة ليست مكتملة.

## v0.5 update
- Expanded incubation records: first/second egg dates, actual incubation start, editable expected hatch date, foster transfer date, nest/box, notes.
- Suggests second egg date at +2 days and expected hatch at +18 days from actual incubation start; both remain editable.
- Displays a calculated status based on expected hatch date. This is an in-app status only; native notifications/reminders are not implemented yet.
- Existing localStorage data structure is retained; no automatic import or migration from another app installation is performed by this source package.
- This is still a source update, not a verified Android APK. Native SQLite integration with the visible UI and APK signing/build remain outstanding.
