# دليل المزامنة السحابية لتطبيق عقارات المصطفى (Firebase Firestore)

البيانات محفوظة افتراضياً على جهازك (`localStorage`) وتشتغل **أوفلاين** بدون إنترنت. وإذا تريد مزامنة البيانات بين أكثر من هاتف (أو حفظ نسخة سحابية دائمة لو ضاع الموبايل)، فعّل **Firebase Firestore** مجاناً:

1. افتح [Firebase Console](https://console.firebase.google.com) ← أنشئ مشروعاً جديداً (مثال: `mustafa-realestate`).
2. من **Build ← Firestore Database** أنشئ قاعدة بيانات.
3. من **Build ← Authentication** فعّل **Email/Password** وأضف حساب إدارة المكتب.
4. من **Firestore ← Rules** الصق هذه القواعد ثم اضغط **Publish**:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /offices/{officeId} {
      allow read, write: if request.auth != null;
    }
  }
}
```
5. من **Project settings ← Your apps ← `</>`** انسخ `firebaseConfig`.
6. داخل التطبيق اضغط **الإعدادات ← الربط السحابي (Firebase)** ← الصق الكود في خانة اللصق السريع ← اضغط **تعبئة تلقائية** ← **حفظ وتفعيل** ← سجّل دخولك واضغط **↑ رفع البيانات**.
