const languageStorageKey = "gymcare-language";
const memberStorageKey = "gymcare-member-state-v1";
const localizeKhmerDigits = (value) => String(value).replace(/\d/g, (digit) => "០១២៣៤៥៦៧៨៩"[Number(digit)]);

const khmer = Object.freeze({
  "GymCare — Fitness Portal": "GymCare — ផតថលសុខភាព",
  "Interface language": "ភាសាចំណុចប្រទាក់",
  "GymCare introduction": "ការណែនាំអំពី GymCare",
  "GYMCARE USER PORTAL": "ផតថលអ្នកប្រើ GymCare",
  "Stronger every day.": "រឹងមាំជាងមុនរាល់ថ្ងៃ។",
  "Manage your classes, membership and progress from one simple place.": "គ្រប់គ្រងថ្នាក់ សមាជិកភាព និងការរីកចម្រើនរបស់អ្នកនៅកន្លែងតែមួយ។",
  "Weekly classes": "ថ្នាក់ហាត់ប្រចាំសប្តាហ៍",
  "Training spaces": "កន្លែងហាត់ប្រាណ",
  "User access": "ការចូលប្រើសម្រាប់អ្នកប្រើ",
  "Sign in": "ចូលគណនី",
  "Email": "អ៊ីមែល",
  "you@example.com": "you@example.com",
  "Password": "ពាក្យសម្ងាត់",
  "Enter your password": "បញ្ចូលពាក្យសម្ងាត់",
  "New to GymCare?": "ទើបចូលរួម GymCare មែនទេ?",
  "Create a User account": "បង្កើតគណនីអ្នកប្រើ",
  "Create your User account": "បង្កើតគណនីអ្នកប្រើរបស់អ្នក",
  "Full name": "ឈ្មោះពេញ",
  "Confirm password": "បញ្ជាក់ពាក្យសម្ងាត់",
  "Create User account": "បង្កើតគណនីអ្នកប្រើ",
  "Already registered?": "មានគណនីរួចហើយមែនទេ?",
  "ADMIN SPACE": "ផ្នែកអ្នកគ្រប់គ្រង",
  "Admin navigation": "ការរុករករបស់អ្នកគ្រប់គ្រង",
  "Dashboard": "ផ្ទាំងគ្រប់គ្រង",
  "Classes": "ថ្នាក់",
  "class": "ថ្នាក់",
  "classes": "ថ្នាក់",
  "Sun": "អាទិត្យ",
  "Mon": "ច័ន្ទ",
  "Tue": "អង្គារ",
  "Wed": "ពុធ",
  "Thu": "ព្រហស្បតិ៍",
  "Fri": "សុក្រ",
  "Sat": "សៅរ៍",
  "Strength": "ហាត់កម្លាំង",
  "Yoga": "យូហ្គា",
  "Cycle": "ជិះកង់",
  "Hiit": "HIIT",
  "HIIT": "HIIT",
  "Subscriptions": "សមាជិកភាព",
  "Clients": "អតិថិជន",
  "Trainers": "គ្រូបង្វឹក",
  "Plans": "គម្រោង",
  "Payments": "ការទូទាត់",
  "Reports": "របាយការណ៍",
  "Profile": "ប្រវត្តិរូប",
  "Settings": "ការកំណត់",
  "Class Schedule": "កាលវិភាគថ្នាក់",
  "Trainer Directory": "បញ្ជីគ្រូបង្វឹក",
  "Membership Catalog": "បញ្ជីគម្រោងសមាជិកភាព",
  "Payment Management": "គ្រប់គ្រងការទូទាត់",
  "Performance & Attendance": "លទ្ធផល និងការចូលរួម",
  "Account Profile": "ប្រវត្តិរូបគណនី",
  "Administrator": "អ្នកគ្រប់គ្រង",
  "User": "អ្នកប្រើ",
  "USER": "អ្នកប្រើ",
  "Log out": "ចាកចេញ",
  "GymCare Admin / Overview": "GymCare អ្នកគ្រប់គ្រង / ទិដ្ឋភាពទូទៅ",
  "Refresh": "ធ្វើឱ្យថ្មី",
  "Quick actions": "សកម្មភាពរហ័ស",
  "Add Member": "បន្ថែមសមាជិក",
  "Create a member record": "បង្កើតកំណត់ត្រាសមាជិក",
  "Add Membership Plan": "បន្ថែមគម្រោងសមាជិកភាព",
  "Set up a plan": "រៀបចំគម្រោង",
  "Create Class": "បង្កើតថ្នាក់",
  "Schedule a class": "កំណត់ពេលថ្នាក់",
  "Record Payment": "កត់ត្រាការទូទាត់",
  "Add a payment record": "បន្ថែមកំណត់ត្រាការទូទាត់",
  "Gym summary": "សេចក្តីសង្ខេបក្លឹបហាត់ប្រាណ",
  "PAYMENT PERFORMANCE": "លទ្ធផលការទូទាត់",
  "Monthly revenue": "ចំណូលប្រចាំខែ",
  "Paid payment records grouped by month": "កំណត់ត្រាការទូទាត់ដែលបានបង់ តាមខែ",
  "Monthly revenue from paid payment records": "ចំណូលប្រចាំខែពីកំណត់ត្រាដែលបានបង់",
  "PERFORMANCE": "លទ្ធផល",
  "Revenue & bookings": "ចំណូល និងការកក់",
  "Chart range": "ចន្លោះពេលគំនូសតាង",
  "7 days": "៧ ថ្ងៃ",
  "30 days": "៣០ ថ្ងៃ",
  "90 days": "៩០ ថ្ងៃ",
  "Revenue and booking trend": "និន្នាការចំណូល និងការកក់",
  "Revenue": "ចំណូល",
  "Bookings": "ការកក់",
  "MEMBERS": "សមាជិក",
  "Membership status": "ស្ថានភាពសមាជិកភាព",
  "Member status breakdown": "ការបែងចែកស្ថានភាពសមាជិក",
  "Members": "សមាជិក",
  "Member": "សមាជិក",
  "Registered": "បានចុះឈ្មោះ",
  "Remaining": "នៅសល់",
  "Expiry": "ថ្ងៃផុតកំណត់",
  "left": "នៅសល់",
  "Transaction ID": "លេខប្រតិបត្តិការ",
  "Payment date": "កាលបរិច្ឆេទទូទាត់",
  "Renewed": "បានបន្ត",
  "Lapsed": "បានផុតសុពលភាព",
  "HIIT & Conditioning": "HIIT និងហាត់កម្លាំង",
  "Vinyasa Yoga & Mobility": "យូហ្គា Vinyasa និងចលនាបត់បែន",
  "Barbell Strength": "ហាត់កម្លាំងជាមួយដុំដែក",
  "Indoor Cycling": "ជិះកង់ក្នុងស្ទូឌីយោ",
  "Expires today": "ផុតកំណត់ថ្ងៃនេះ",
  "UPCOMING EVENTS TODAY": "ព្រឹត្តិការណ៍ថ្ងៃនេះ",
  "Class schedule": "កាលវិភាគថ្នាក់",
  "Set the schedule details and trainer assignment.": "កំណត់ព័ត៌មានកាលវិភាគ និងការចាត់តាំងគ្រូបង្វឹក។",
  "Class name": "ឈ្មោះថ្នាក់",
  "Studio": "ស្ទូឌីយោ",
  "Maximum capacity": "ចំនួនសមាជិកអតិបរមា",
  "Enrolled members": "សមាជិកដែលបានចុះឈ្មោះ",
  "Description": "ការពិពណ៌នា",
  "No description added.": "មិនទាន់មានការពិពណ៌នាទេ។",
  "CLASS DETAILS": "ព័ត៌មានលម្អិតអំពីថ្នាក់",
  "Date & time": "កាលបរិច្ឆេទ និងម៉ោង",
  "Capacity": "សមត្ថភាព",
  "members enrolled": "សមាជិកបានចុះឈ្មោះ",
  "Edit class": "កែសម្រួលថ្នាក់",
  "Membership status and remaining days are calculated from the expiry date.": "ស្ថានភាពសមាជិកភាព និងថ្ងៃនៅសល់ត្រូវបានគណនាពីថ្ងៃផុតកំណត់។",
  "Member name": "ឈ្មោះសមាជិក",
  "Membership plan": "គម្រោងសមាជិកភាព",
  "Start date": "ថ្ងៃចាប់ផ្តើម",
  "Expiry date (calculated)": "ថ្ងៃផុតកំណត់ (គណនាដោយស្វ័យប្រវត្តិ)",
  "MEMBERSHIP DETAILS": "ព័ត៌មានលម្អិតសមាជិកភាព",
  "Member ID": "លេខសម្គាល់សមាជិក",
  "Expiry date": "ថ្ងៃផុតកំណត់",
  "Remaining days": "ថ្ងៃនៅសល់",
  "Recent payment history": "ប្រវត្តិការទូទាត់ថ្មីៗ",
  "All payments": "ការទូទាត់ទាំងអស់",
  "Payment method": "វិធីសាស្ត្រទូទាត់",
  "Renew membership": "បន្តសមាជិកភាព",
  "Renewal plan": "គម្រោងបន្ត",
  "Confirm renewal": "បញ្ជាក់ការបន្ត",
  "Choose a plan.": "សូមជ្រើសរើសគម្រោង។",
  "Choose an active membership plan.": "សូមជ្រើសរើសគម្រោងសមាជិកភាពដែលសកម្ម។",
  "Activate a membership plan before processing renewals.": "សូមធ្វើឱ្យគម្រោងសមាជិកភាពសកម្ម មុនពេលដំណើរការការបន្ត។",
  "New expiry": "ថ្ងៃផុតកំណត់ថ្មី",
  "Transactions linked to": "ប្រតិបត្តិការដែលភ្ជាប់ទៅនឹង",
  "No payment history found.": "រកមិនឃើញប្រវត្តិការទូទាត់ទេ។",
  "That class is no longer available.": "ថ្នាក់នេះលែងមានទៀតហើយ។",
  "That membership is no longer available.": "សមាជិកភាពនេះលែងមានទៀតហើយ។",
  "Add class": "បន្ថែមថ្នាក់",
  "View all classes": "មើលថ្នាក់ទាំងអស់",
  "RENEWAL WATCH": "តាមដានការបន្ត",
  "Expiring memberships": "សមាជិកភាពជិតផុតកំណត់",
  "View all": "មើលទាំងអស់",
  "Search members or plans": "ស្វែងរកសមាជិក ឬគម្រោង",
  "NEW SIGNUPS": "ការចុះឈ្មោះថ្មី",
  "Recent member registrations": "ការចុះឈ្មោះសមាជិកថ្មីៗ",
  "View members": "មើលសមាជិក",
  "LATEST ACTIVITY": "សកម្មភាពថ្មីៗ",
  "Recent payment records": "កំណត់ត្រាការទូទាត់ថ្មីៗ",
  "View payments": "មើលការទូទាត់",
  "SCHEDULE MANAGEMENT": "គ្រប់គ្រងកាលវិភាគ",
  "Keep class details and trainer assignments up to date.": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មានថ្នាក់ និងការចាត់តាំងគ្រូបង្វឹក។",
  "Search classes or trainers": "ស្វែងរកថ្នាក់ ឬគ្រូបង្វឹក",
  "MEMBERSHIP MANAGEMENT": "គ្រប់គ្រងសមាជិកភាព",
  "Manage member plans, renewals and payment history.": "គ្រប់គ្រងគម្រោងសមាជិក ការបន្ត និងប្រវត្តិការទូទាត់។",
  "Add membership": "បន្ថែមសមាជិកភាព",
  "Membership summary": "សេចក្តីសង្ខេបសមាជិកភាព",
  "Search name, ID, email or plan": "ស្វែងរកឈ្មោះ លេខសម្គាល់ អ៊ីមែល ឬគម្រោង",
  "Search memberships": "ស្វែងរកសមាជិកភាព",
  "Status": "ស្ថានភាព",
  "All statuses": "គ្រប់ស្ថានភាព",
  "Active": "សកម្ម",
  "Expiring soon": "ជិតផុតកំណត់",
  "Expired": "ផុតកំណត់",
  "Plan": "គម្រោង",
  "All plans": "គ្រប់គម្រោង",
  "Sort": "តម្រៀប",
  "Expiry: soonest": "ថ្ងៃផុតកំណត់៖ មុនគេ",
  "Expiry: latest": "ថ្ងៃផុតកំណត់៖ ក្រោយគេ",
  "MEMBER DIRECTORY": "បញ្ជីសមាជិក",
  "Membership status and contact details for GymCare members.": "ស្ថានភាពសមាជិកភាព និងព័ត៌មានទំនាក់ទំនងរបស់សមាជិក GymCare។",
  "TRAINER DIRECTORY": "បញ្ជីគ្រូបង្វឹក",
  "Trainer management": "គ្រប់គ្រងគ្រូបង្វឹក",
  "Manage trainer profiles, specialties and assigned classes.": "គ្រប់គ្រងប្រវត្តិរូប ជំនាញ និងថ្នាក់ដែលបានចាត់តាំងរបស់គ្រូបង្វឹក។",
  "Add trainer": "បន្ថែមគ្រូបង្វឹក",
  "Search trainer or specialty...": "ស្វែងរកគ្រូបង្វឹក ឬជំនាញ...",
  "Search trainer or specialty": "ស្វែងរកគ្រូបង្វឹក ឬជំនាញ",
  "active trainer profiles": "ប្រវត្តិរូបគ្រូបង្វឹកសកម្ម",
  "· Click a card to inspect assigned classes": "· ចុចលើកាតដើម្បីពិនិត្យថ្នាក់ដែលបានចាត់តាំង",
  "Configure membership tiers, session packs, pricing, and active availability.": "រៀបចំកម្រិតសមាជិកភាព កញ្ចប់វគ្គហាត់ តម្លៃ និងភាពអាចប្រើបាន។",
  "Add Plan": "បន្ថែមគម្រោង",
  "Reporting Period": "រយៈពេលរបាយការណ៍",
  "Last 30 Days": "៣០ ថ្ងៃចុងក្រោយ",
  "Last 7 Days": "៧ ថ្ងៃចុងក្រោយ",
  "Last 90 Days": "៩០ ថ្ងៃចុងក្រោយ",
  "Print-Ready Summary": "សេចក្តីសង្ខេបសម្រាប់បោះពុម្ព",
  "Performance summary": "សេចក្តីសង្ខេបលទ្ធផល",
  "Attendance by Class Category": "ការចូលរួមតាមប្រភេទថ្នាក់",
  "Average studio capacity utilization": "អត្រាប្រើប្រាស់សមត្ថភាពស្ទូឌីយោជាមធ្យម",
  "Monthly Renewal Trend": "និន្នាការបន្តប្រចាំខែ",
  "Renewed vs lapsed memberships (Jul–Dec 2026)": "សមាជិកភាពដែលបានបន្ត និងផុតសុពលភាព (កក្កដា–ធ្នូ ២០២៦)",
  "Monthly renewed and lapsed memberships": "សមាជិកភាពដែលបានបន្ត និងផុតសុពលភាពប្រចាំខែ",
  "PAYMENT MANAGEMENT": "គ្រប់គ្រងការទូទាត់",
  "Search transactions, review payment details and export records.": "ស្វែងរកប្រតិបត្តិការ ពិនិត្យព័ត៌មានការទូទាត់ និងនាំចេញកំណត់ត្រា។",
  "Export CSV": "នាំចេញ CSV",
  "Search transaction, member or plan": "ស្វែងរកប្រតិបត្តិការ សមាជិក ឬគម្រោង",
  "Search payments": "ស្វែងរកការទូទាត់",
  "Paid": "បានបង់",
  "Pending": "កំពុងរង់ចាំ",
  "Failed": "បរាជ័យ",
  "Method": "វិធីសាស្ត្រ",
  "All methods": "គ្រប់វិធីសាស្ត្រ",
  "ACCOUNT": "គណនី",
  "Update your Admin account details and password.": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មាន និងពាក្យសម្ងាត់គណនីអ្នកគ្រប់គ្រង។",
  "Phone": "ទូរស័ព្ទ",
  "Profile photo": "រូបថតប្រវត្តិរូប",
  "Save profile": "រក្សាទុកប្រវត្តិរូប",
  "Change password": "ប្តូរពាក្យសម្ងាត់",
  "New password": "ពាក្យសម្ងាត់ថ្មី",
  "Confirm new password": "បញ្ជាក់ពាក្យសម្ងាត់ថ្មី",
  "Update password": "ធ្វើបច្ចុប្បន្នភាពពាក្យសម្ងាត់",
  "PREFERENCES": "ចំណូលចិត្ត",
  "Choose your display, language and account preferences.": "ជ្រើសរើសរូបរាង ភាសា និងចំណូលចិត្តគណនី។",
  "Appearance": "រូបរាង",
  "Set the dashboard color theme for this device.": "កំណត់ពណ៌ផ្ទាំងគ្រប់គ្រងសម្រាប់ឧបករណ៍នេះ។",
  "Display mode": "របៀបបង្ហាញ",
  "Light mode": "របៀបភ្លឺ",
  "Dark mode": "របៀបងងឹត",
  "Language": "ភាសា",
  "Choose your preferred interface language.": "ជ្រើសរើសភាសាចំណុចប្រទាក់ដែលអ្នកពេញចិត្ត។",
  "English": "English",
  "Khmer": "ខ្មែរ",
  "Account security": "សុវត្ថិភាពគណនី",
  "Keep your Admin account details up to date.": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មានគណនីអ្នកគ្រប់គ្រង។",
  "Manage profile & password": "គ្រប់គ្រងប្រវត្តិរូប និងពាក្យសម្ងាត់",
  "User space": "ផ្នែកអ្នកប្រើ",
  "Main navigation": "ការរុករកចម្បង",
  "Home": "ទំព័រដើម",
  "My Classes": "ថ្នាក់របស់ខ្ញុំ",
  "My Membership": "សមាជិកភាពរបស់ខ្ញុំ",
  "My Payments": "ការទូទាត់របស់ខ្ញុំ",
  "My Profile": "ប្រវត្តិរូបរបស់ខ្ញុំ",
  "Notifications": "ការជូនដំណឹង",
  "Open notifications": "បើកការជូនដំណឹង",
  "Open profile": "បើកប្រវត្តិរូប",
  "YOUR GYMCARE DASHBOARD": "ផ្ទាំងគ្រប់គ្រង GYMCARE របស់អ្នក",
  "Welcome back": "សូមស្វាគមន៍ត្រឡប់មកវិញ",
  "Ready to make today count?": "ត្រៀមខ្លួនធ្វើឱ្យថ្ងៃនេះមានន័យហើយឬនៅ?",
  "Explore classes": "ស្វែងរកថ្នាក់ហាត់",
  "YOUR DIGITAL MEMBER PASS": "ប័ណ្ណសមាជិកឌីជីថលរបស់អ្នក",
  "GymCare Member": "សមាជិក GymCare",
  "MEMBER ID · GP-2025-0842": "លេខសម្គាល់សមាជិក · GP-2025-0842",
  "MEMBER": "សមាជិក",
  "EXPIRES": "ផុតកំណត់",
  "REMAINING": "នៅសល់",
  "CLASS": "ថ្នាក់",
  "ACTIONS": "សកម្មភាព",
  "Class": "ថ្នាក់",
  "Actions": "សកម្មភាព",
  "EXPIRY": "ថ្ងៃផុតកំណត់",
  "PAYMENT DATE": "កាលបរិច្ឆេទទូទាត់",
  "TRANSACTION ID": "លេខសម្គាល់ប្រតិបត្តិការ",
  "Total memberships": "សមាជិកភាពសរុប",
  "Active memberships": "សមាជិកភាពសកម្ម",
  "Expired memberships": "សមាជិកភាពផុតកំណត់",
  "All member records": "កំណត់ត្រាសមាជិកទាំងអស់",
  "Renew": "បន្ត",
  "View details": "មើលព័ត៌មានលម្អិត",
  "Edit Plan": "កែសម្រួលគម្រោង",
  "Daily": "ប្រចាំថ្ងៃ",
  "Jul": "កក្កដា",
  "Aug": "សីហា",
  "Sep": "កញ្ញា",
  "Oct": "តុលា",
  "Nov": "វិច្ឆិកា",
  "Dec": "ធ្នូ",
  "active": "សកម្ម",
  "expiring": "ជិតផុតកំណត់",
  "expired": "ផុតកំណត់",
  "Open QR check-in pass": "បើក QR សម្រាប់ចូលហាត់",
  "Tap to check in": "ចុចដើម្បីចុះឈ្មោះចូល",
  "Quick shortcuts": "ផ្លូវកាត់រហ័ស",
  "Book a Class": "កក់ថ្នាក់",
  "Renew / Pay": "បន្ត / បង់ប្រាក់",
  "Show QR Pass": "បង្ហាញប័ណ្ណ QR",
  "YOUR SCHEDULE": "កាលវិភាគរបស់អ្នក",
  "Upcoming classes": "ថ្នាក់ហាត់នាពេលខាងមុខ",
  "Find your next session and reserve a spot.": "ស្វែងរកវគ្គបន្ទាប់ និងកក់កន្លែងរបស់អ្នក។",
  "YOUR PROGRESS": "ការរីកចម្រើនរបស់អ្នក",
  "A strong month so far": "ខែនេះរីកចម្រើនបានល្អ",
  "Classes attended": "ថ្នាក់ដែលបានចូលរួម",
  "Hours active": "ម៉ោងហាត់ប្រាណ",
  "FIND YOUR FLOW": "ស្វែងរកចង្វាក់ហាត់របស់អ្នក",
  "Plan your week, book a spot and keep moving.": "រៀបចំសប្តាហ៍របស់អ្នក កក់កន្លែង និងបន្តហាត់ប្រាណ។",
  "Browse classes": "រកមើលថ្នាក់",
  "Calendar": "ប្រតិទិន",
  "My bookings": "ការកក់របស់ខ្ញុំ",
  "Previous month": "ខែមុន",
  "Today": "ថ្ងៃនេះ",
  "Next month": "ខែបន្ទាប់",
  "MEET THE TEAM": "ជួបជាមួយក្រុមការងារ",
  "Our Trainers": "គ្រូបង្វឹករបស់យើង",
  "Explore trainer profiles and find the right coach for your classes.": "មើលប្រវត្តិរូបគ្រូបង្វឹក និងស្វែងរកគ្រូដែលសមស្របសម្រាប់ថ្នាក់របស់អ្នក។",
  "YOUR MEMBERSHIP": "សមាជិកភាពរបស់អ្នក",
  "Your plan, your pace. Keep your momentum going.": "គម្រោងរបស់អ្នក ល្បឿនរបស់អ្នក។ បន្តដំណើរទៅមុខ។",
  "● ACTIVE PLAN": "● គម្រោងសកម្ម",
  "Unlimited access · Monthly membership": "ចូលប្រើដោយគ្មានដែនកំណត់ · សមាជិកភាពប្រចាំខែ",
  "/ month": "/ ខែ",
  "/ mo": "/ ខែ",
  "/ yr": "/ ឆ្នាំ",
  "Membership progress": "ការរីកចម្រើនសមាជិកភាព",
  "Started Oct 18, 2026": "ចាប់ផ្តើម ថ្ងៃទី ១៨ តុលា ២០២៦",
  "Unlimited group classes": "ថ្នាក់ជាក្រុមគ្មានដែនកំណត់",
  "Full gym access": "ចូលប្រើក្លឹបហាត់ប្រាណបានពេញលេញ",
  "2 guest passes / month": "ប័ណ្ណភ្ញៀវ ២ ក្នុងមួយខែ",
  "Locker & towel service": "សេវាទូដាក់ឥវ៉ាន់ និងកន្សែង",
  "Explore other plans": "ស្វែងយល់គម្រោងផ្សេងទៀត",
  "SIMPLE & SECURE": "ងាយស្រួល និងមានសុវត្ថិភាព",
  "Choose your membership duration and payment method.": "ជ្រើសរើសរយៈពេលសមាជិកភាព និងវិធីសាស្ត្រទូទាត់។",
  "Make a payment": "ធ្វើការទូទាត់",
  "SELECT DURATION": "ជ្រើសរើសរយៈពេល",
  "Total due": "សរុបត្រូវបង់",
  "PAYMENT METHOD": "វិធីសាស្ត្រទូទាត់",
  "Continue to payment": "បន្តទៅការទូទាត់",
  "Reserve & pay at desk": "កក់ និងបង់ប្រាក់នៅតុទទួលភ្ញៀវ",
  "Secure payment · Your membership stays active": "ការទូទាត់មានសុវត្ថិភាព · សមាជិកភាពរបស់អ្នកនៅតែសកម្ម",
  "Payment history": "ប្រវត្តិការទូទាត់",
  "Transaction": "ប្រតិបត្តិការ",
  "Date": "កាលបរិច្ឆេទ",
  "Time": "ម៉ោង",
  "Amount": "ចំនួនទឹកប្រាក់",
  "Receipt": "បង្កាន់ដៃ",
  "MEMBER ACCOUNT": "គណនីសមាជិក",
  "Your details, all in one place.": "ព័ត៌មានរបស់អ្នកនៅកន្លែងតែមួយ។",
  "PERSONAL INFORMATION": "ព័ត៌មានផ្ទាល់ខ្លួន",
  "Email Address": "អាសយដ្ឋានអ៊ីមែល",
  "Phone Number": "លេខទូរស័ព្ទ",
  "Date of Birth": "ថ្ងៃខែឆ្នាំកំណើត",
  "Save changes": "រក្សាទុកការផ្លាស់ប្តូរ",
  "STAY IN THE LOOP": "ទទួលបានព័ត៌មានថ្មីៗ",
  "Updates and reminders from your GymCare team.": "ព័ត៌មានថ្មីៗ និងការរំលឹកពីក្រុមការងារ GymCare។",
  "Mark all as read": "សម្គាល់ទាំងអស់ថាបានអាន",
  "MAKE IT YOURS": "កំណត់តាមចំណូលចិត្ត",
  "Manage your app preferences and member experience.": "គ្រប់គ្រងចំណូលចិត្តកម្មវិធី និងបទពិសោធន៍សមាជិករបស់អ្នក។",
  "Choose how GymCare keeps in touch.": "ជ្រើសរើសរបៀបដែល GymCare ទាក់ទងអ្នក។",
  "Class reminders": "ការរំលឹកអំពីថ្នាក់",
  "Class reminder": "ការរំលឹកអំពីថ្នាក់",
  "Welcome to GymCare!": "សូមស្វាគមន៍មកកាន់ GymCare!",
  "Your member journey starts now. Explore your dashboard and book your first class.": "ដំណើរជាសមាជិករបស់អ្នកចាប់ផ្តើមហើយ។ ស្វែងយល់ពីផ្ទាំងគ្រប់គ្រង និងកក់ថ្នាក់ដំបូងរបស់អ្នក។",
  "Membership active": "សមាជិកភាពសកម្ម",
  "New class added": "បានបន្ថែមថ្នាក់ថ្មី",
  "Get a nudge before your class": "ទទួលការរំលឹកមុនពេលចូលថ្នាក់",
  "Membership updates": "ព័ត៌មានថ្មីៗអំពីសមាជិកភាព",
  "Renewal dates and payment notices": "កាលបរិច្ឆេទបន្ត និងការជូនដំណឹងអំពីការទូទាត់",
  "Gym news & offers": "ព័ត៌មាន និងការផ្តល់ជូនពីក្លឹប",
  "Gym news and offers": "ព័ត៌មាន និងការផ្តល់ជូនពីក្លឹប",
  "Events, tips and member perks": "ព្រឹត្តិការណ៍ គន្លឹះ និងអត្ថប្រយោជន៍សមាជិក",
  "App preferences": "ចំណូលចិត្តកម្មវិធី",
  "Your display and member data.": "ការបង្ហាញ និងទិន្នន័យសមាជិករបស់អ្នក។",
  "App display language": "ភាសាបង្ហាញកម្មវិធី",
  "Reset demo data": "កំណត់ទិន្នន័យសាកល្បងឡើងវិញ",
  "Restore the sample member experience": "ស្តារបទពិសោធន៍សមាជិកគំរូឡើងវិញ",
  "Reset": "កំណត់ឡើងវិញ",
  "Sign out": "ចាកចេញ",
  "Return to the sign-in screen": "ត្រឡប់ទៅទំព័រចូលគណនី",
  "Standard plan": "គម្រោងស្តង់ដារ",
  "Save $15.00": "សន្សំ $15.00",
  "Save $60.00": "សន្សំ $60.00",
  "3 Months": "៣ ខែ",
  "6 Months": "៦ ខែ",
  "1 Year": "១ ឆ្នាំ",
  "Trainer": "គ្រូបង្វឹក",
  "Booked": "បានកក់",
  "Available": "មានកន្លែង",
  "Full": "ពេញ",
  "seats left": "កន្លែងនៅសល់",
  "Book Class": "កក់ថ្នាក់",
  "Cancel Booking": "បោះបង់ការកក់",
  "Cancel class booking": "បោះបង់ការកក់ថ្នាក់",
  "Cancel this booking?": "បោះបង់ការកក់នេះមែនទេ?",
  "Are you sure you want to cancel your booking for {className}?": "តើអ្នកប្រាកដថាចង់បោះបង់ការកក់ថ្នាក់ {className} មែនទេ?",
  "Keep booking": "រក្សាការកក់",
  "This booking is no longer active.": "ការកក់នេះលែងសកម្មហើយ។",
  "There are no scheduled classes coming up. Check the class calendar for more options.": "មិនមានថ្នាក់ហាត់ដែលបានកំណត់ពេលនាពេលខាងមុខទេ។ សូមពិនិត្យប្រតិទិនសម្រាប់ជម្រើសផ្សេងទៀត។",
  "View": "មើល",
  "Edit": "កែសម្រួល",
  "Delete": "លុប",
  "Close": "បិទ",
  "Close dialog": "បិទប្រអប់",
  "Close class details": "បិទព័ត៌មានលម្អិតអំពីថ្នាក់",
  "Close membership details": "បិទព័ត៌មានលម្អិតសមាជិកភាព",
  "Close trainer details": "បិទព័ត៌មានលម្អិតគ្រូបង្វឹក",
  "Close print summary": "បិទសេចក្តីសង្ខេបសម្រាប់បោះពុម្ព",
  "Cancel": "បោះបង់",
  "Save": "រក្សាទុក",
  "Search": "ស្វែងរក",
  "Full Name": "ឈ្មោះពេញ",
  "Upload Photo": "បង្ហោះរូបថត",
  "GymCare trainer": "គ្រូបង្វឹក GymCare",
  "Available for upcoming classes": "អាចបង្វឹកថ្នាក់នាពេលខាងមុខ",
  "Coach": "គ្រូបង្វឹក",
  "spots left": "កន្លែងនៅសល់",
  "Live availability": "កន្លែងទំនេរបច្ចុប្បន្ន",
  "Book class": "កក់ថ្នាក់",
  "Book this class": "កក់ថ្នាក់នេះ",
  "Cancel booking": "បោះបង់ការកក់",
  "DAY SCHEDULE": "កាលវិភាគប្រចាំថ្ងៃ",
  "Time conflict": "ពេលវេលាប៉ះទង្គិច",
  "Overlaps with": "ត្រួតគ្នាជាមួយ",
  "Overlaps with your": "ត្រួតគ្នាជាមួយថ្នាក់របស់អ្នក",
  "booking": "ការកក់",
  "A rest day is a good day, too.": "ថ្ងៃសម្រាកក៏ជាថ្ងៃល្អដែរ។",
  "No classes scheduled": "មិនមានថ្នាក់ដែលបានកំណត់ពេលទេ",
  "Explore the class calendar to find your next session.": "ស្វែងរកវគ្គបន្ទាប់នៅក្នុងប្រតិទិនថ្នាក់។",
  "available": "អាចចូលរួមបាន",
  "Essential": "Essential",
  "Elite Annual": "Elite Annual",
  "Gym access · 8 classes/month": "ចូលប្រើក្លឹបហាត់ប្រាណ · ៨ ថ្នាក់ក្នុងមួយខែ",
  "Unlimited gym & group classes": "ចូលប្រើក្លឹបហាត់ប្រាណ និងថ្នាក់ជាក្រុមដោយគ្មានដែនកំណត់",
  "All access · 1:1 coaching session": "ចូលប្រើគ្រប់សេវាកម្ម · វគ្គហាត់ជាមួយគ្រូបង្វឹក ១:១",
  "Choose plan →": "ជ្រើសរើសគម្រោង →",
  "CURRENT": "បច្ចុប្បន្ន",
  "days": "ថ្ងៃ",
  "days left": "ថ្ងៃនៅសល់",
  "Renews": "បន្តនៅ",
  "Since October 2026": "ចាប់តាំងពីខែតុលា ឆ្នាំ ២០២៦",
  "Yesterday": "ម្សិលមិញ",
  "Current": "បច្ចុប្បន្ន",
  "Scheduled": "បានកំណត់ពេល",
  "Expiring": "ជិតផុតកំណត់",
  "Inactive": "អសកម្ម",
  "No classes are scheduled for today.": "មិនមានថ្នាក់ដែលបានកំណត់ពេលសម្រាប់ថ្ងៃនេះទេ។",
  "No member registrations yet.": "មិនទាន់មានការចុះឈ្មោះសមាជិកទេ។",
  "No payment records available.": "មិនមានកំណត់ត្រាការទូទាត់ទេ។",
  "No matching classes found.": "រកមិនឃើញថ្នាក់ដែលត្រូវគ្នាទេ។",
  "No members found.": "រកមិនឃើញសមាជិកទេ។",
  "No matching subscriptions found.": "រកមិនឃើញសមាជិកភាពដែលត្រូវគ្នាទេ។",
  "No memberships are expiring soon.": "មិនមានសមាជិកភាពដែលជិតផុតកំណត់ទេ។",
  "No trainer profiles found.": "រកមិនឃើញប្រវត្តិរូបគ្រូបង្វឹកទេ។",
  "No trainers match your search.": "មិនមានគ្រូបង្វឹកដែលត្រូវនឹងការស្វែងរកទេ។",
  "No classes are currently assigned.": "បច្ចុប្បន្នមិនទាន់មានថ្នាក់ត្រូវបានចាត់តាំងទេ។",
  "Assigned classes": "ថ្នាក់ដែលបានចាត់តាំង",
  "TRAINER PROFILE": "ប្រវត្តិរូបគ្រូបង្វឹក",
  "Specialization": "ជំនាញ",
  "Assigned members": "សមាជិកដែលបានចាត់តាំង",
  "Edit trainer": "កែសម្រួលគ្រូបង្វឹក",
  "Trainer photo URL (optional)": "តំណ URL រូបថតគ្រូបង្វឹក (មិនចាំបាច់)",
  "Keep trainer contact details and specialization current.": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មានទំនាក់ទំនង និងជំនាញគ្រូបង្វឹក។",
  "Reset demo data?": "កំណត់ទិន្នន័យសាកល្បងឡើងវិញមែនទេ?",
  "This restores the sample member, notifications, bookings and payment history on this device. You will be signed out.": "វានឹងស្តារសមាជិកគំរូ ការជូនដំណឹង ការកក់ និងប្រវត្តិការទូទាត់នៅលើឧបករណ៍នេះ។ អ្នកនឹងត្រូវចាកចេញពីគណនី។",
  "Keep my data": "រក្សាទិន្នន័យរបស់ខ្ញុំ",
  "No payment history yet.": "មិនទាន់មានប្រវត្តិការទូទាត់ទេ។",
  "Could not save your changes. Check available browser storage.": "មិនអាចរក្សាទុកការផ្លាស់ប្តូរបានទេ។ សូមពិនិត្យទំហំផ្ទុកក្នុងកម្មវិធីរុករក។",
  "Could not save your language preference.": "មិនអាចរក្សាទុកចំណូលចិត្តភាសាបានទេ។",
  "English selected.": "បានជ្រើសរើសភាសាអង់គ្លេស។",
  "Khmer selected.": "បានជ្រើសរើសភាសាខ្មែរ។",
  "Language preference saved.": "បានរក្សាទុកចំណូលចិត្តភាសា។",
  "Display mode saved.": "បានរក្សាទុករបៀបបង្ហាញ។",
  "Preference saved.": "បានរក្សាទុកចំណូលចិត្ត។",
  "Your profile has been updated.": "បានធ្វើបច្ចុប្បន្នភាពប្រវត្តិរូបរបស់អ្នក។",
  "Payment receipt downloaded.": "បានទាញយកបង្កាន់ដៃទូទាត់។",
  "That payment receipt is no longer available.": "បង្កាន់ដៃទូទាត់នេះលែងមានទៀតហើយ។",
  "Could not read that image. Please try again.": "មិនអាចអានរូបភាពនោះបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "We couldn't read that image. Please try again.": "មិនអាចអានរូបភាពនោះបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "Please choose an image file.": "សូមជ្រើសរើសឯកសាររូបភាព។",
  "Choose an image smaller than 2 MB.": "សូមជ្រើសរើសរូបភាពដែលមានទំហំតូចជាង 2 MB។",
  "Profile photo saved.": "បានរក្សាទុករូបថតប្រវត្តិរូប។",
  "Please enter your email address and password.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែល និងពាក្យសម្ងាត់។",
  "Please enter a valid email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលត្រឹមត្រូវ។",
  "Enter your name.": "សូមបញ្ចូលឈ្មោះរបស់អ្នក។",
  "Enter a valid email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលត្រឹមត្រូវ។",
  "Use a password with at least 8 characters.": "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ។",
  "The passwords do not match.": "ពាក្យសម្ងាត់មិនត្រូវគ្នាទេ។",
  "Use at least 8 characters.": "សូមប្រើយ៉ាងតិច ៨ តួអក្សរ។",
  "Enter a name and valid email address.": "សូមបញ្ចូលឈ្មោះ និងអាសយដ្ឋានអ៊ីមែលត្រឹមត្រូវ។",
  "Choose an image file smaller than 2 MB.": "សូមជ្រើសរើសឯកសាររូបភាពដែលមានទំហំតូចជាង 2 MB។",
  "Profile saved on this device.": "បានរក្សាទុកប្រវត្តិរូបនៅលើឧបករណ៍នេះ។",
  "Password validation passed. Password updates are not sent to a server in demo mode.": "ការត្រួតពិនិត្យពាក្យសម្ងាត់ជោគជ័យ។ ក្នុងរបៀបសាកល្បង ការធ្វើបច្ចុប្បន្នភាពពាក្យសម្ងាត់មិនត្រូវបានផ្ញើទៅម៉ាស៊ីនមេទេ។",
  "No member payment history found.": "រកមិនឃើញប្រវត្តិការទូទាត់របស់សមាជិកទេ។",
  "No payment history for this member.": "សមាជិកនេះមិនមានប្រវត្តិការទូទាត់ទេ។",
  "No matching payments found.": "រកមិនឃើញការទូទាត់ដែលត្រូវគ្នាទេ។",
  "No subscriptions found.": "រកមិនឃើញសមាជិកភាពទេ។",
  "This member is no longer available.": "សមាជិកនេះលែងមានទៀតហើយ។",
  "That trainer profile is no longer available.": "ប្រវត្តិរូបគ្រូបង្វឹកនេះលែងមានទៀតហើយ។",
  "That trainer is no longer available.": "គ្រូបង្វឹកនេះលែងមានទៀតហើយ។",
  "Enter a valid trainer email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលគ្រូបង្វឹកត្រឹមត្រូវ។",
  "Loading dashboard…": "កំពុងផ្ទុកផ្ទាំងគ្រប់គ្រង…",
  "Could not load the dashboard.": "មិនអាចផ្ទុកផ្ទាំងគ្រប់គ្រងបានទេ។",
  "Please try again.": "សូមព្យាយាមម្តងទៀត។",
  "No classes yet.": "មិនទាន់មានថ្នាក់ទេ។",
  "No matching records found.": "រកមិនឃើញកំណត់ត្រាដែលត្រូវគ្នាទេ។",
  "No matching trainers found.": "រកមិនឃើញគ្រូបង្វឹកដែលត្រូវគ្នាទេ។",
  "No payment records found.": "រកមិនឃើញកំណត់ត្រាការទូទាត់ទេ។",
  "No active plans found.": "រកមិនឃើញគម្រោងសកម្មទេ។",
  "No matching members found.": "រកមិនឃើញសមាជិកដែលត្រូវគ្នាទេ។",
  "No results found.": "រកមិនឃើញលទ្ធផលទេ។",
  "Your membership has expired. Renew to restore access.": "សមាជិកភាពរបស់អ្នកបានផុតកំណត់។ សូមបន្តដើម្បីស្តារការចូលប្រើ។",
  "Renew soon to keep your access active.": "សូមបន្តក្នុងពេលឆាប់ៗ ដើម្បីរក្សាការចូលប្រើឱ្យសកម្ម។",
  "Your membership stays active": "សមាជិកភាពរបស់អ្នកនៅតែសកម្ម",
  "Digital member pass": "ប័ណ្ណសមាជិកឌីជីថល",
  "GYMCARE DIGITAL PASS": "ប័ណ្ណឌីជីថល GYMCARE",
  "Scan to check in": "ស្កេនដើម្បីចុះឈ្មោះចូល",
  "MONTHLY MEMBERSHIP": "សមាជិកភាពប្រចាំខែ",
  "YOUR FITNESS JOURNEY": "ដំណើរហាត់ប្រាណរបស់អ្នក",
  "All caught up": "អ្នកបានមើលព័ត៌មានថ្មីៗទាំងអស់ហើយ",
  "You're all caught up": "អ្នកបានមើលព័ត៌មានថ្មីៗទាំងអស់ហើយ",
  "New updates will show up here.": "ព័ត៌មានថ្មីៗនឹងបង្ហាញនៅទីនេះ។",
  "Mark read": "សម្គាល់ថាបានអាន",
  "Dismiss": "បិទ",
  "GymCare Admin": "អ្នកគ្រប់គ្រង GymCare",
  "Currently active": "កំពុងសកម្ម",
  "Memberships expired": "សមាជិកភាពបានផុតកំណត់",
  "Paid this month": "បានបង់ក្នុងខែនេះ",
  "Scheduled and available": "បានកំណត់ពេល និងអាចប្រើបាន",
  "Trainer profiles": "ប្រវត្តិរូបគ្រូបង្វឹក",
  "Total Members": "សមាជិកសរុប",
  "Active Members": "សមាជិកសកម្ម",
  "Expired Memberships": "សមាជិកភាពផុតកំណត់",
  "Monthly Revenue": "ចំណូលប្រចាំខែ",
  "Total Classes": "ថ្នាក់សរុប",
  "Total Trainers": "គ្រូបង្វឹកសរុប",
  "Avg. Class Attendance": "វត្តមានថ្នាក់ជាមធ្យម",
  "Renewal Rate": "អត្រាបន្តសមាជិកភាព",
  "Monthly Recurring Revenue": "ចំណូលប្រចាំខែដែលកើតឡើងជាបន្តបន្ទាប់",
  "New Signups": "ការចុះឈ្មោះថ្មី",
  "Email not provided": "មិនបានផ្តល់អ៊ីមែល",
  "Phone not provided": "មិនបានផ្តល់លេខទូរស័ព្ទ",
  "No upcoming classes": "មិនមានថ្នាក់ហាត់នាពេលខាងមុខទេ",
  "No bookings yet. Browse classes to find your next session.": "មិនទាន់មានការកក់ទេ។ ស្វែងរកថ្នាក់ដើម្បីរកវគ្គបន្ទាប់របស់អ្នក។",
  "Explore classes to find your next session.": "ស្វែងរកថ្នាក់ដើម្បីរកវគ្គបន្ទាប់របស់អ្នក។",
  "Your payment is ready to complete at the GymCare front desk.": "ការទូទាត់របស់អ្នករួចរាល់សម្រាប់បញ្ចប់នៅតុទទួលភ្ញៀវ GymCare។",
  "All notifications have been marked as read.": "បានសម្គាល់ការជូនដំណឹងទាំងអស់ថាបានអាន។",
  "All notifications marked as read.": "បានសម្គាល់ការជូនដំណឹងទាំងអស់ថាបានអាន។",
  "Demo data reset.": "បានកំណត់ទិន្នន័យសាកល្បងឡើងវិញ។",
  "Payment successful. Membership extended!": "ការទូទាត់បានជោគជ័យ។ បានបន្តសមាជិកភាព!",
  "Payment successful via {method}. Membership extended!": "ការទូទាត់តាមរយៈ {method} បានជោគជ័យ។ បានបន្តសមាជិកភាព!",
  "This class conflicts with another session on your schedule.": "ថ្នាក់នេះប៉ះទង្គិចនឹងវគ្គហាត់ផ្សេងទៀតក្នុងកាលវិភាគរបស់អ្នក។",
  "This class is full. Please choose another session.": "ថ្នាក់នេះពេញហើយ។ សូមជ្រើសរើសវគ្គផ្សេងទៀត។",
  "Language changed.": "បានប្តូរភាសា។",
  "The GymCare API returned invalid report data.": "API របស់ GymCare បានត្រឡប់ទិន្នន័យរបាយការណ៍មិនត្រឹមត្រូវ។",
  "Could not read that image.": "មិនអាចអានរូបភាពនោះបានទេ។",
  "Delete trainer {name}? Trainers with assigned classes must be reassigned first.": "លុបគ្រូបង្វឹក {name} មែនទេ? ត្រូវចាត់តាំងថ្នាក់របស់គាត់ទៅគ្រូបង្វឹកផ្សេងសិន។",
  "No data available": "មិនមានទិន្នន័យទេ"
});

const dictionary = Object.freeze({
  en: Object.freeze(Object.fromEntries(Object.keys(khmer).map((key) => [key, key]))),
  km: khmer
});
const reverseKhmer = new Map();
for (const [english, translated] of Object.entries(khmer)) {
  if (!reverseKhmer.has(translated)) reverseKhmer.set(translated, english);
}

const protectedContent = [
  "#sidebarName", "#passMemberName", "#profileHeading", "#topbarProfileName",
  ".admin-event-main", ".admin-staff-card-heading", ".admin-staff-dialog-heading h2",
  ".upcoming-class-top h4", ".upcoming-class-trainer strong", ".class-card h3", ".class-card p",
  "#userTrainerProfiles h3", "#userTrainerProfiles p", "#userTrainerProfiles small",
  ".admin-recent-members-panel td:first-child strong", "#adminClientsList td:first-child strong"
].join(",");

const textStates = new WeakMap();
const attributeStates = new WeakMap();
let observer;

function normalizeLanguage(value) {
  return value === "km" ? "km" : "en";
}

function readSavedLanguage() {
  try {
    const saved = localStorage.getItem(languageStorageKey);
    if (saved === "en" || saved === "km") return saved;
    const memberState = JSON.parse(localStorage.getItem(memberStorageKey) || "null");
    const oldLanguage = memberState?.settings?.language || memberState?.adminWorkspace?.settings?.language;
    return normalizeLanguage(oldLanguage);
  } catch (error) {
    console.error("GymCare could not load the saved language.", error);
    return "en";
  }
}

let currentLanguage = readSavedLanguage();

function translatePattern(value, language) {
  if (language === "en") return value;
  let match = value.match(/^Welcome back(?:, (.+))?$/);
  if (match) return match[1] ? `${khmer["Welcome back"]}, ${match[1]}` : khmer["Welcome back"];
  match = value.match(/^Open profile for (.+)$/);
  if (match) return `បើកប្រវត្តិរូបរបស់ ${match[1]}`;
  match = value.match(/^GymCare Admin \/ (.+)$/);
  if (match) return `GymCare អ្នកគ្រប់គ្រង / ${dictionary.km[match[1]] || match[1]}`;
  match = value.match(/^W(\d+)$/);
  if (match) return `សប្តាហ៍ ${localizeKhmerDigits(match[1])}`;
  match = value.match(/^(\d+) \/ (\d+)$/);
  if (match) return `${localizeKhmerDigits(match[1])} / ${localizeKhmerDigits(match[2])}`;
  match = value.match(/^Download receipt for transaction (.+)$/);
  if (match) return `ទាញយកបង្កាន់ដៃសម្រាប់ប្រតិបត្តិការ ${match[1]}`;
  match = value.match(/^Good (morning|afternoon|evening), (.+)$/);
  if (match) {
    const timeOfDay = { morning: "អរុណសួស្តី", afternoon: "សួស្តី", evening: "សាយណ្ហសួស្តី" }[match[1]];
    return `${timeOfDay}, ${match[2]}`;
  }
  match = value.match(/^(.+) · Since (.+)$/);
  if (match) {
    const monthNames = {
      January: "មករា", February: "កុម្ភៈ", March: "មីនា", April: "មេសា",
      May: "ឧសភា", June: "មិថុនា", July: "កក្កដា", August: "សីហា",
      September: "កញ្ញា", October: "តុលា", November: "វិច្ឆិកា", December: "ធ្នូ"
    };
    const since = localizeKhmerDigits(match[2].replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/, (month) => monthNames[month]));
    return `${match[1]} · ចាប់តាំងពី ${since}`;
  }
  match = value.match(/^Your (.+) session is coming up\. See you in (.+)!$/);
  if (match) return `វគ្គ ${match[1]} របស់អ្នកជិតចាប់ផ្តើមហើយ។ ជួបគ្នានៅ ${match[2]}!`;
  match = value.match(/^Your (.+) membership is active\. Enjoy unlimited classes and full gym access\.$/);
  if (match) return `សមាជិកភាព ${match[1]} របស់អ្នកសកម្ម។ សូមរីករាយជាមួយថ្នាក់គ្មានដែនកំណត់ និងការចូលប្រើក្លឹបហាត់ប្រាណពេញលេញ។`;
  match = value.match(/^We added an extra (.+) session to this week's schedule\.$/);
  if (match) return `យើងបានបន្ថែមវគ្គ ${match[1]} មួយទៀតទៅក្នុងកាលវិភាគសប្តាហ៍នេះ។`;
  match = value.match(/^(\d+) classes? available$/);
  if (match) return `មានថ្នាក់ ${match[1]}។`;
  match = value.match(/^([+-]?\d+(?:\.\d+)?%) vs prior period$/);
  if (match) return `${localizeKhmerDigits(match[1])} ប្រៀបធៀបនឹងរយៈពេលមុន`;
  match = value.match(/^(.+) of (.+) members$/);
  if (match) return `${localizeKhmerDigits(match[1])} ក្នុងចំណោម ${localizeKhmerDigits(match[2])} សមាជិក`;
  match = value.match(/^([+-]?\d+(?:\.\d+)?%) MoM$/);
  if (match) return `${localizeKhmerDigits(match[1])} ប្រៀបធៀបនឹងខែមុន`;
  match = value.match(/^Net ([+-]?\d+) after churn$/);
  if (match) return `សុទ្ធ ${localizeKhmerDigits(match[1])} បន្ទាប់ពីការបាត់បង់សមាជិក`;
  match = value.match(/^Time conflict · (Overlaps with your|Overlaps with) (.+)$/);
  if (match) return `ពេលវេលាប៉ះទង្គិច · ${match[1] === "Overlaps with your" ? "ត្រួតគ្នាជាមួយថ្នាក់របស់អ្នក" : "ត្រួតគ្នាជាមួយ"} ${match[2]}`;
  match = value.match(/^(\d+) (days left|days remaining|days|classes|class|seats left|assigned members)$/);
  if (match) {
    const unit = {
      "days left": "ថ្ងៃនៅសល់", days: "ថ្ងៃ", "days remaining": "ថ្ងៃនៅសល់",
      classes: "ថ្នាក់", class: "ថ្នាក់", "seats left": "កន្លែងនៅសល់",
      "assigned members": "សមាជិកដែលបានចាត់តាំង"
    }[match[2]];
    return `${localizeKhmerDigits(match[1])} ${unit}`;
  }
  match = value.match(/^Expires in (\d+) days$/);
  if (match) return `ផុតកំណត់ក្នុង ${localizeKhmerDigits(match[1])} ថ្ងៃ`;
  match = value.match(/^(\d+) payment records exported\.$/);
  if (match) return `បាននាំចេញកំណត់ត្រាការទូទាត់ ${localizeKhmerDigits(match[1])}។`;
  match = value.match(/^(.+) booking cancelled\.$/);
  if (match) return `បានបោះបង់ការកក់ ${match[1]}។`;
  match = value.match(/^You're booked for (.+)!$/);
  if (match) return `អ្នកបានកក់ថ្នាក់ ${match[1]} ហើយ!`;
  match = value.match(/^Delete (.+) from the schedule\?$/);
  if (match) return `លុប ${match[1]} ចេញពីកាលវិភាគមែនទេ?`;
  match = value.match(/^Delete the membership for (.+)\? Payment records will be kept\.$/);
  if (match) return `លុបសមាជិកភាពរបស់ ${match[1]} មែនទេ? កំណត់ត្រាការទូទាត់នឹងនៅដដែល។`;
  match = value.match(/^(\d+) of (\d+) members enrolled$/);
  if (match) return `សមាជិកបានចុះឈ្មោះ ${match[1]} នាក់ ក្នុងចំណោម ${match[2]} នាក់`;
  match = value.match(/^Payment history · (.+)$/);
  if (match) return `ប្រវត្តិការទូទាត់ · ${match[1]}`;
  match = value.match(/^Transactions linked to (.+)\.$/);
  if (match) return `ប្រតិបត្តិការដែលភ្ជាប់ទៅនឹង ${match[1]}។`;
  match = value.match(/^New expiry: (.+) · (.+)$/);
  if (match) return `ថ្ងៃផុតកំណត់ថ្មី៖ ${match[1]} · ${match[2]}`;
  match = value.match(/^(.+) selected\. Choose a duration in My Payments to continue\.$/);
  if (match) return `បានជ្រើសរើស ${match[1]}។ សូមជ្រើសរើសរយៈពេលនៅក្នុងការទូទាត់របស់ខ្ញុំ ដើម្បីបន្ត។`;
  match = value.match(/^Today · (.+)$/);
  if (match) return `ថ្ងៃនេះ · ${match[1]}`;
  match = value.match(/^Yesterday · (.+)$/);
  if (match) return `ម្សិលមិញ · ${match[1]}`;
  match = value.match(/^Active until (.+) — renewing adds to your remaining days\.$/);
  if (match) return `សកម្មរហូតដល់ ${match[1]} — ការបន្តនឹងបន្ថែមថ្ងៃទៅលើរយៈពេលដែលនៅសល់។`;
  match = value.match(/^Expiring on (.+) — renewing adds to your remaining days\.$/);
  if (match) return `ជិតផុតកំណត់នៅ ${match[1]} — ការបន្តនឹងបន្ថែមថ្ងៃទៅលើរយៈពេលដែលនៅសល់។`;
  match = value.match(/^Membership expired on (.+) — renewing restores your access\.$/);
  if (match) return `សមាជិកភាពបានផុតកំណត់នៅ ${match[1]} — សូមបន្តដើម្បីស្តារការចូលប្រើ។`;
  return value;
}

function canonicalText(value) {
  return reverseKhmer.get(value) || value;
}

export function t(key, values = {}) {
  const text = dictionary[currentLanguage][key] || key;
  return text.replace(/\{(\w+)\}/g, (placeholder, name) => String(values[name] ?? placeholder));
}

function translateValue(value, language = currentLanguage) {
  const source = canonicalText(value);
  if (language === "en") return source;
  return dictionary.km[source] || translatePattern(source, language);
}

export function translateText(value) {
  return translateValue(String(value ?? ""));
}

function translateTextNode(node) {
  if (!node.parentElement || node.parentElement.closest(protectedContent)) return;
  const raw = node.nodeValue;
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const visible = match?.[2];
  if (!visible) return;
  const previous = textStates.get(node);
  const source = previous && visible === previous.rendered ? previous.source : canonicalText(visible);
  const translated = translateValue(source);
  if (translated !== visible) node.nodeValue = `${match[1]}${translated}${match[3]}`;
  textStates.set(node, { source, rendered: translated });
}

function translateAttribute(element, name) {
  const value = element.getAttribute(name);
  if (value === null) return;
  let states = attributeStates.get(element);
  if (!states) {
    states = new Map();
    attributeStates.set(element, states);
  }
  const previous = states.get(name);
  const source = previous && value === previous.rendered ? previous.source : canonicalText(value);
  const translated = translateValue(source);
  if (translated !== value) element.setAttribute(name, translated);
  states.set(name, { source, rendered: translated });
}

function translateRoot(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root);
    return;
  }
  if (root.nodeType !== Node.DOCUMENT_NODE && root.nodeType !== Node.ELEMENT_NODE) return;
  const elements = root.nodeType === Node.ELEMENT_NODE
    ? [root, ...root.querySelectorAll("*")]
    : [...root.querySelectorAll("*")];
  for (const element of elements) {
    for (const attribute of ["aria-label", "placeholder", "title", "alt"]) {
      translateAttribute(element, attribute);
    }
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) translateTextNode(node);
}

export function initializeTranslations(root = document) {
  document.documentElement.lang = currentLanguage;
  for (const selector of document.querySelectorAll(".language-switcher")) selector.value = currentLanguage;
  translateRoot(root);
  if (observer) return;
  observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "childList") {
        record.addedNodes.forEach(translateRoot);
      } else if (record.type === "characterData") {
        translateTextNode(record.target);
      } else if (record.type === "attributes") {
        translateAttribute(record.target, record.attributeName);
      }
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label", "placeholder", "title", "alt"]
  });
}

export function getLanguage() {
  return currentLanguage;
}

export function getLocale() {
  return currentLanguage === "km" ? "km-KH" : "en-US";
}

export function setLanguage(language) {
  if (language !== "en" && language !== "km") {
    throw new Error(`Unsupported GymCare language: ${language}`);
  }
  try {
    localStorage.setItem(languageStorageKey, language);
  } catch (error) {
    console.error("GymCare could not save the selected language.", error);
    throw new Error("Could not save your language preference.");
  }
  currentLanguage = language;
  document.documentElement.lang = language;
  document.querySelectorAll(".language-switcher").forEach((selector) => {
    selector.value = language;
  });
  translateRoot(document);
}
