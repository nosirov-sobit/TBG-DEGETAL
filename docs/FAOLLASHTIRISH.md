# Kompyuter va telefonni umumiy bazaga ulash

Bu yangilanish mavjud `nosirov-sobit/TBG-DEGETAL` loyihasiga qo‘shiladi. Asosiy manba — mavjud `kiravyopkjjtxqkioyes` Supabase loyihasi. Yangi baza yoki boshqa tashkilot akkaunti kerak emas.

## Ulanish

2026-yil 19-dekabrda loyiha egasi SQL faylini bajardi. TBG_OK natijasi olindi. Ikkala xizmat ham sayt va Android dasturi uchun ochiq kalitni qabul qildi. Asosiy jadvallarga anonim kirish yopiq. Bu loyihada SQL faylini qayta bajarish kerak emas.

## Birinchi o‘rnatish tartibi (bajarilgan)

1. Mavjud Supabase loyihasining sxemasi, yordamchi funksiyalari va RLS qoidalarini tekshiring. `sql/001_unified_public_data.sql` mavjud `tbg_staff`, `tbg_plants`, `tbg_laboratories` va `tbg_private.is_active_staff()` ni talab qiladi. Boshqa sxemaga taxminan moslashtirib ishga tushirmang.
2. Shu loyihaning SQL Editor oynasida `sql/001_unified_public_data.sql` ni bajaring. U bitta tranzaksiyada ishlaydi. Mavjud daraxt va xodim RLS qoidalarini almashtirmaydi, qoralamalarni e’lon qilmaydi va eski yozuvlarni o‘chirmaydi. Mos kelmagan ustun yoki noto‘g‘ri ma’lumot bo‘lsa, tranzaksiya xato bilan bekor bo‘ladi.
3. Natijada **TBG_OK** chiqishini tekshiring. **pasportlar** chop etilgan yozuvlar sonini, **xaritada** ikkala koordinatasi bor yozuvlarni, **sotuvda** faol mahsulotlarni bildiradi. Birinchi ishga tushirishda sonlar nol bo‘lishi mumkin. Xato bo‘lsa uning matnini tekshiring. Avvalgi bazani qaytadan yaratmang, kirish cheklovlarini o‘chirmang.
4. `npm run check:public` bilan ommaviy RPC va asosiy jadvallarga anonim kirish yopiq ekanini tekshiring. Bu tekshiruv ma’lumot yozmaydi. Kalit yoki RPC bo‘lmasa, chiqarish tekshiruvi muvaffaqiyatsiz tugaydi.
5. Shundan keyin veb-saytni chiqarish va aynan shu konfiguratsiyadan Android APK yig‘ish mumkin.

Kalit yangilansa, faqat shu loyihaning `sb_publishable_` bilan boshlanadigan ochiq kalitini yangilang va Android ilovasini qayta yig‘ing. `service_role`, `sb_secret_…`, xodim paroli yoki sessiya tokenini loyihaga kiritmang.

## Xodim qanday ishlaydi?

- **Daraxtlar:** akkauntga kirish → nom, koordinata, surat va tavsif → qoralamani saqlash → tekshiruv → tasdiqlash → chop etish. Chop etilgan yozuv veb-xarita, navigator tanlovi va telefon pasportlarida ko‘rinadi.
- **Sotuv:** savdo mas’uli yoki administrator → “Sotuvni boshqarish” → nom, narx, qoldiq, rasm va aloqa → “Sotuvga e’lon qilish” → umumiy bazaga saqlash. Endi har o‘zgarishda `shop-catalog.json` ni GitHub’ga qo‘lda yuklash kerak bo‘lmaydi.
- **Yangilanish:** ochiq ilovada taxminan 20 soniyada, fokus qaytganda, internet tiklanganda yoki “Yangilash” bosilganda. Internet bo‘lmasa, oxirgi nusxa va uning vaqti ko‘rsatiladi.
- **Koordinatasiz daraxt:** pasportda turadi, ammo xaritada noto‘g‘ri nuqta yaratilmaydi. Daraxt GPS tugmasi faqat ±20 m yoki yaxshiroq yangi natijani formaga oladi; xaritada qo‘lda nuqta tanlash ham mumkin.
- **Tahrirlash to‘qnashuvi:** boshqa xodim yozuvni o‘zgartirgan bo‘lsa, eski formadan yuborilgan o‘zgarish qabul qilinmaydi. Ro‘yxatni yangilab qayta ochish kerak.

## Avval kompyuterga kiritilgan ma’lumotlar

Eski reyestr brauzerning `tbg-gis-v1` xotirasida bo‘lishi mumkin. U avtomatik o‘chirilmaydi yoki ommaga chiqarilmaydi.

O‘sha kompyuter va o‘sha brauzerda xodim akkauntiga kiring. **Xodim ishlari → Ma’lumot → Eski yozuvlarni umumiy bazaga ko‘chirish** bo‘limini oching. Avval eski JSON nusxani saqlang, keyin ko‘chirish tugmasini bosing. Daraxtlar qoralama, mahsulotlar yashirilgan holatda ko‘chiriladi. Asl ID saqlanadi yoki eski IDdan barqaror UUID olinadi; uzilib qolgan importni takrorlash avval ko‘chirilgan yozuvlarni takrorlamaydi va serverdagi keyingi tahrirlarni ustidan yozmaydi.

Pasportning asosiy surati daraxt qoralamasiga ko‘chirilishi mumkin. Tarixiy monitoring, kengaytirilgan mahalliy fotogalereya va POWO/IUCN qaydlari eski zaxirada saqlanadi; ushbu yangilanish ularni avtomatik umumiy xizmatga aylantirmaydi.

## Android

Paket: `uz.tashkentgarden.guide.live`; yangi kod: `4`; versiya: `2.0-unified`.

APK avvalgi Garden · GPS bilan bir xil imzolash kalitida yig‘ilishi kerak. Tasdiqlangan sertifikat SHA-256:

`18885773f8eddcb1177b327317aa88a013f974dbc2bc268486a085b8949957d4`

Maxfiy kalit repozitoriyga kiritilmaydi. `TBG_SIGNING_DIR` alohida himoyalangan nusxa joyiga ko‘rsatiladi. Bu o‘zgaruvchi berilmagan yig‘ilma ataylab imzosiz bo‘ladi; uni foydalanuvchiga o‘rnatish uchun yubormang.

Avvalgi ilovani o‘chirib yuborish shart emas. Yakuniy imzolangan APK Android’da yangilanish sifatida o‘rnatilishi kerak; buni haqiqiy telefonda ham tekshirish zarur.

## Tekshirish chegarasi

Mahalliy sinov haqiqiy jonli loyiha, haqiqiy akkauntlar, telefon GPS’i yoki telefon brauzerining chizishini almashtirmaydi. Chiqarishdan oldin mavjud bazada anonim o‘qish chegarasi, haqiqiy xodim saqlashi, telefon yangilanishi va bir xil sertifikat bilan o‘rnatish tasdiqlanadi.
