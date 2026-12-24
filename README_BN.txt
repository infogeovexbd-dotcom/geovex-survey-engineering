GEOVEX SURVEY & ENGINEERING
Complete Public Website + Admin Panel Package

এই ZIP-এ যা আছে:
1. index.html — Public website
2. styles.css — Responsive design / mobile layout
3. app.js — Services, Projects, Courses load এবং inquiry-to-WhatsApp
4. config.js — Supabase public URL ও publishable key
5. admin.html — Admin login/dashboard
6. admin.js — Services/Projects/Courses Add, Edit, Delete এবং Inquiry view/delete
7. supabase_setup.sql — Database tables, RLS policies ও admin role setup

গুরুত্বপূর্ণ:
- Student Portal এই প্যাকেজে নেই।
- Supabase service_role key কখনো config.js বা public repository-তে দেবেন না।
- Supabase SQL Editor-এ supabase_setup.sql চালানোর আগে database backup নিন।
- SQL-এ admin UUID placeholder আছে। Supabase Authentication > Users থেকে আপনার বিদ্যমান Admin user-এর UUID বসিয়ে শেষের INSERT statement চালান।
- config.js-এ থাকা publishable key browser-এ ব্যবহারযোগ্য public key; নিরাপত্তা RLS policies-এর ওপর নির্ভরশীল।
- Public inquiry form WhatsApp খুলে দেয়। Database insert ব্যর্থ হলেও WhatsApp message তৈরি হতে পারে; Admin Panel-এ inquiry না এলে Supabase RLS/table পরীক্ষা করুন।
- GitHub Pages-এ deploy করতে ZIP extract করে এই ফাইলগুলো repository branch-এর root-এ upload/replace করুন।
- Supabase SQL schema আগে থেকেই থাকলে সরাসরি production-এ চালাবেন না। Existing columns/policies-এর সঙ্গে মিলিয়ে নিন।
- প্রথমে test branch/preview-তে পরীক্ষা করুন: website mobile view, form, admin login, unauthorized account denial, CRUD এবং inquiry permissions।
- Public inquiry endpoint-এ production-grade rate limiting/CAPTCHA নেই। Live business use-এর আগে spam protection যোগ করুন।
- Project photos কেবল অনুমোদিত HTTPS image URL দিয়ে Admin Panel-এ যোগ করুন।
- Soil testing/investigation qualified external providers-এর মাধ্যমে coordination হিসেবে উল্লেখ করা হয়েছে; GEOVEX-এর নিজস্ব lab দাবি করা হয়নি।

Deploy:
1. ZIP extract করুন।
2. GitHub repository > geovex-phase1-redesign branch খুলুন।
3. Root directory-তে একই নামের ফাইলগুলো replace/upload করুন।
4. Supabase SQL Editor-এ schema যাচাই করে প্রযোজ্য SQL চালান।
5. Admin user-এর UUID দিয়ে profile role admin করুন।
6. GitHub Pages site খুলে সব feature পরীক্ষা করুন।

Site:
https://infogeovexbd-dotcom.github.io/geovex-survey-engineering/

Repository:
https://github.com/infogeovexbd-dotcom/geovex-survey-engineering/tree/geovex-phase1-redesign
