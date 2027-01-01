    import { USE_MOCK_AUTH } from "./config/appConfig.js";
    import { showModal } from "./components/modal.js";
    import { updateUnreadCounters } from "./components/navbar.js";
    import { updateActiveNavigation } from "./components/sidebar.js";
    import { registerUser, signIn } from "./services/authService.js";
    import { requestJson } from "./services/api.js";
    import { classesOverlap, normalizeClasses, timeMinutes } from "./services/classService.js";
    import { memberStatusCategory, normalizeMembers } from "./services/memberService.js";
    import {
      daysRemaining as calculateDaysRemaining,
      effectiveMembershipStatus as getEffectiveMembershipStatus,
      membershipStatusLabel,
      normalizeMembershipPlans
    } from "./services/membershipService.js";
    import { createPaymentRecord, extendMembership, paymentDurations } from "./services/paymentService.js";
    import { normalizeTrainers } from "./services/trainerService.js";
    import { addDays, dateKey, escapeHtml, formatDate, formatNumber, formatTime, initials } from "./utils/helpers.js";
    import { isValidEmail } from "./utils/validators.js";
    import { navigateToRole, pageRoleForPath } from "./router.js";
    import { getLanguage, initializeTranslations, setLanguage, t, translateText } from "./services/i18nService.js";
    import { exportAdminReportExcel, renderAdminReportPage } from "./services/reportRenderer.js";

    (() => {
      "use strict";
      const STORAGE_KEY = "gymcare-member-state-v1";
      const today = new Date();
      const defaultState = () => ({
        authenticated: false, role: null,
        member: { memberId:"GP-2025-0842", name: "Alex Morgan", email: "alex.morgan@example.com", phone: "+855 12 345 678", birthday: "", avatar: "" },
        registeredUsers: [],
        expiry: dateKey(addDays(today, 62)), membershipStatus: "active",
        notifications: [
          { id:"welcome", title:"Welcome to GymCare!", body:"Your member journey starts now. Explore your dashboard and book your first class.", time:"Today · 9:00 AM", unread:true },
          { id:"class-reminder", title:"Class reminder", body:"Your Strength & Conditioning session is coming up. See you in Studio A!", time:"Yesterday · 4:30 PM", unread:true },
          { id:"membership", title:"Membership active", body:"Your Performance Plus membership is active. Enjoy unlimited classes and full gym access.", time:"Dec 12 · 10:15 AM", unread:true },
          { id:"new-yoga", title:"New class added", body:"We added an extra Sunrise Flow session to this week's schedule.", time:"Dec 10 · 2:00 PM", unread:false }
        ],
        bookings: [], waitlists: [], payments: [
          { id:"GP-10482", date:"Dec 01, 2026", method:"KHQR", amount:"$49.00", status:"Paid" },
          { id:"GP-09734", date:"Nov 01, 2026", method:"Card", amount:"$49.00", status:"Paid" },
          { id:"GP-08921", date:"Oct 18, 2026", method:"Gym Desk", amount:"$49.00", status:"Paid" }
        ],
        settings: { classReminders:true, membershipUpdates:true, gymNews:false, language:"en" },
        adminWorkspace: null,
        attendance: 12
      });
      let state;
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        state = stored ? { ...defaultState(), ...JSON.parse(stored) } : defaultState();
      } catch (error) {
        state = defaultState();
        console.error("GymCare could not load saved member data.", error);
      }
      state.settings.language=getLanguage();
      state.bookings = (Array.isArray(state.bookings) ? state.bookings : []).map(booking => ({
        ...booking,
        id: booking.id || `member-booking:${booking.classId}:${booking.date}`,
        memberId: booking.memberId || "current-member",
        memberName: booking.memberName || state.member.name || "GymCare Member",
        status: booking.status === "checked-in" ? "checked-in" : "booked"
      }));
      state.waitlists = Array.isArray(state.waitlists)
        ? state.waitlists.filter(item => item && typeof item.classId === "string" && typeof item.date === "string")
        : [];
      state.registeredUsers = Array.isArray(state.registeredUsers) ? state.registeredUsers : [];
      // A saved browser state is not proof of an authenticated session.
      state.authenticated = false;
      state.role = null;
      let authToken = "";
      let currentUser = null;
      let adminDialogTrigger = null;
      let adminRefreshTimer = 0;
      let adminWorkspaceRestored = false;
      const sharedState = {
        adminDashboard: null,
        adminMembers: null,
        adminClasses: null,
        adminPlans: null,
        adminStaff: null,
        adminPayments: null,
        adminProfile: null,
        adminSettings: { theme: "light", language: getLanguage() },
        adminReport: null
      };
      const persist = () => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
        catch (error) { console.error("GymCare could not save member data.", error); toast("Could not save your changes. Check available browser storage."); }
      };
      const $ = (selector, root=document) => root.querySelector(selector);
      const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
      let toastTimer;
      function toast(message) {
        const element = $("#toast"); element.textContent = translateText(message); element.classList.add("show");
        clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove("show"), 2800);
      }
      const daysRemaining = () => calculateDaysRemaining(state.expiry);
      const effectiveMembershipStatus = () =>
        getEffectiveMembershipStatus(state.membershipStatus, daysRemaining());
      function memberIdCode() {
        if(state.member.memberId) return String(state.member.memberId);
        if(currentUser?.id) return `GP-2025-${String(currentUser.id).padStart(4,"0")}`;
        return "GP-2025-0842";
      }
      function memberQrPayload() {
        return JSON.stringify({
          type:"gymcare-member",
          memberId:memberIdCode(),
          name:state.member.name,
          email:state.member.email
        });
      }
      async function renderMemberQr(canvas, size=172) {
        if(!canvas || !window.QRCodeLib) return;
        await window.QRCodeLib.toCanvas(canvas, memberQrPayload(), {
          width:size,
          margin:2,
          errorCorrectionLevel:"M",
          color:{dark:"#0f3d4c",light:"#ffffff"}
        });
      }
      function passQrCanvas(size=49) {
        return `<canvas width="${size}" height="${size}" aria-hidden="true"></canvas>`;
      }

      const classCatalog = [
        { id:"strength", name:"Strength & Conditioning", type:"strength", category:"strength", difficulty:"All Levels", time:"6:30 PM", duration:"50 min", coach:"Jamie", studio:"Studio A", seats:8, capacity:18, description:"Build strength and move with confidence in this full-body session." },
        { id:"yoga", name:"Sunrise Flow Yoga", type:"yoga", category:"sunrise", difficulty:"Beginner", time:"7:00 AM", duration:"45 min", coach:"Maya", studio:"Mindful Studio", seats:5, capacity:16, description:"A grounding flow to stretch, breathe and start your day." },
        { id:"cycle", name:"Power Cycle", type:"cycle", category:"power", difficulty:"Intense", time:"12:15 PM", duration:"45 min", coach:"Dara", studio:"Cycle Room", seats:4, capacity:20, description:"Ride to the rhythm in this energizing indoor cycling class." },
        { id:"hiit", name:"HIIT Express", type:"hiit", category:"hiit", difficulty:"Intense", time:"5:30 PM", duration:"30 min", coach:"Chris", studio:"Studio B", seats:14, capacity:14, description:"Short, focused intervals for a high-energy workout." },
        { id:"yoga-evening", name:"Evening Restore", type:"yoga", category:"restore", difficulty:"Beginner", time:"6:00 PM", duration:"50 min", coach:"Maya", studio:"Mindful Studio", seats:7, capacity:16, description:"Gentle mobility and restorative poses to wind down." },
        { id:"strength-am", name:"Functional Strength", type:"strength", category:"strength", difficulty:"All Levels", time:"8:00 AM", duration:"45 min", coach:"Jamie", studio:"Studio A", seats:6, capacity:18, description:"Move better with practical strength and balance training." }
      ];
      function getAdminClasses() {
        if(!Array.isArray(sharedState.adminClasses)) {
          const trainerNames={Jamie:"Jamie Lee",Maya:"Maya Chen",Dara:"Dara Sok",Chris:"Chris Park"};
          sharedState.adminClasses=classCatalog.map(cls=>({
            id:cls.id,name:cls.name,trainer:trainerNames[cls.coach]||cls.coach,
            date:dateKey(today),time:cls.time,studio:cls.studio,capacity:cls.capacity,
            enrolled:[12,9,16,7,11,14][classCatalog.indexOf(cls)],description:cls.description,
            type:cls.type,status:"Scheduled"
          }));
        }
        return sharedState.adminClasses;
      }
      function getAdminMembers() {
        if(!Array.isArray(sharedState.adminMembers)) {
          sharedState.adminMembers=[
            {id:"current-member",memberId:"GC-1001",name:state.member.name,email:state.member.email,phone:state.member.phone,status:"active",plan:"3 Months",startDate:dateKey(addDays(today,-28)),expires:state.expiry},
            {id:"member-1002",memberId:"GC-1002",name:"Riley Chen",email:"riley.chen@example.com",phone:"+855 12 555 014",status:"active",plan:"1 Month",startDate:dateKey(addDays(today,-22)),expires:dateKey(addDays(today,8))},
            {id:"member-1003",memberId:"GC-1003",name:"Sam Dara",email:"sam.dara@example.com",phone:"+855 17 482 301",status:"expired",plan:"3 Months",startDate:dateKey(addDays(today,-94)),expires:dateKey(addDays(today,-4))},
            {id:"member-1004",memberId:"GC-1004",name:"Nina Patel",email:"nina.patel@example.com",phone:"+855 96 770 214",status:"active",plan:"1 Year",startDate:dateKey(addDays(today,-347)),expires:dateKey(addDays(today,18))},
            {id:"member-1005",memberId:"GC-1005",name:"Jordan Lee",email:"jordan.lee@example.com",phone:"+855 10 388 902",status:"active",plan:"Daily Pass",startDate:dateKey(addDays(today,-1)),expires:dateKey(today)},
            {id:"member-1006",memberId:"GC-1006",name:"Mina Sok",email:"mina.sok@example.com",phone:"+855 92 640 117",status:"expired",plan:"1 Month",startDate:dateKey(addDays(today,-42)),expires:dateKey(addDays(today,-12))}
          ];
        }
        const currentMember=sharedState.adminMembers.find(member=>member.id==="current-member");
        if(currentMember) Object.assign(currentMember,{name:state.member.name,email:state.member.email,status:state.membershipStatus,expires:state.expiry});
        return sharedState.adminMembers;
      }
      function getAdminPlans() {
        if(!Array.isArray(sharedState.adminPlans)) {
          sharedState.adminPlans=[
            {id:"daily-pass",name:"Daily Pass",price:5,billingPeriod:"Daily",durationDays:1,description:"One-day gym access and group class booking.",active:true,subscribers:12},
            {id:"one-month",name:"1 Month",price:39,billingPeriod:"1 Month",durationMonths:1,description:"Full gym access and unlimited group classes for one month.",active:true,subscribers:42},
            {id:"three-months",name:"3 Months",price:105,billingPeriod:"3 Months",durationMonths:3,description:"Three months of full gym access with unlimited group classes.",active:true,subscribers:28},
            {id:"one-year",name:"1 Year",price:360,billingPeriod:"1 Year",durationMonths:12,description:"Best value annual membership with full gym and class access.",active:true,subscribers:16}
          ];
        }
        const supportedPlans=[
          {id:"daily-pass",name:"Daily Pass",price:5,billingPeriod:"Daily",durationDays:1,durationMonths:0,description:"One-day gym access and group class booking.",subscribers:12},
          {id:"one-month",name:"1 Month",price:39,billingPeriod:"1 Month",durationDays:0,durationMonths:1,description:"Full gym access and unlimited group classes for one month.",subscribers:42},
          {id:"three-months",name:"3 Months",price:105,billingPeriod:"3 Months",durationDays:0,durationMonths:3,description:"Three months of full gym access with unlimited group classes.",subscribers:28},
          {id:"one-year",name:"1 Year",price:360,billingPeriod:"1 Year",durationDays:0,durationMonths:12,description:"Best value annual membership with full gym and class access.",subscribers:16}
        ];
        supportedPlans.forEach(plan=>{
          if(!sharedState.adminPlans.some(existing=>existing.billingPeriod===plan.billingPeriod)) {
            sharedState.adminPlans.push({...plan,active:true});
          }
        });
        return sharedState.adminPlans;
      }
      function getAdminStaff() {
        const legacyMockStaffRecords=[
          {id:"staff-jamie",name:"Jamie Lee"},
          {id:"staff-maya",name:"Maya Chen"},
          {id:"staff-dara",name:"Dara Sok"},
          {id:"staff-chris",name:"Chris Park"}
        ];
        const legacyMockStaff=Array.isArray(sharedState.adminStaff)
          &&sharedState.adminStaff.length===legacyMockStaffRecords.length
          &&legacyMockStaffRecords.every(expected=>sharedState.adminStaff.some(person=>person.id===expected.id&&person.name===expected.name));
        if(!Array.isArray(sharedState.adminStaff)||(USE_MOCK_AUTH&&legacyMockStaff)) {
          sharedState.adminStaff=[
            {id:"staff-mv",name:"Morgan Vale",email:"morgan.vale@gymcare.test",phone:"+855 12 444 210",initials:"MV",specialty:"Strength & Conditioning",legacyTrainerNames:["Jamie Lee"]},
            {id:"staff-er",name:"Elena Reed",email:"elena.reed@gymcare.test",phone:"+855 17 382 915",initials:"ER",specialty:"Yoga & Mobility",legacyTrainerNames:["Maya Chen"]},
            {id:"staff-pn",name:"Priya Nair",email:"priya.nair@gymcare.test",phone:"+855 96 410 238",initials:"PN",specialty:"Indoor Cycling",legacyTrainerNames:["Dara Sok"]},
            {id:"staff-db",name:"Daniel Brooks",email:"daniel.brooks@gymcare.test",phone:"+855 10 620 411",initials:"DB",specialty:"HIIT & Conditioning",legacyTrainerNames:["Chris Park"]},
            {id:"staff-kl",name:"Kara Liu",email:"kara.liu@gymcare.test",phone:"+855 12 320 640",initials:"KL",specialty:"Pilates & Mobility"},
            {id:"staff-ar",name:"Alex Rivera",email:"alex.rivera@gymcare.test",phone:"+855 92 431 701",initials:"AR",specialty:"Functional Training"}
          ];
        }
        return sharedState.adminStaff;
      }
      function getAdminPayments() {
        if(!Array.isArray(sharedState.adminPayments)) {
          const members=getAdminMembers();
          const current=members.find(member=>member.id==="current-member");
          const otherMembers=members.filter(member=>member.id!=="current-member");
          sharedState.adminPayments=[
            ...state.payments.map(payment=>({
              id:payment.id,memberId:"current-member",memberName:current?.name||state.member.name,
              plan:current?.plan||"3 Months",amount:Number(String(payment.amount).replace(/[^0-9.]/g,""))||0,
              date:dateKey(new Date(payment.date)),method:payment.method,status:payment.status
            })),
            {id:"GP-10479",memberId:"member-1002",memberName:otherMembers[0]?.name||"Riley Chen",plan:"1 Month",amount:39,date:dateKey(addDays(today,-8)),method:"KHQR",status:"Paid"},
            {id:"GP-10461",memberId:"member-1004",memberName:"Nina Patel",plan:"1 Year",amount:360,date:dateKey(addDays(today,-18)),method:"Card",status:"Paid"},
            {id:"GP-10438",memberId:"member-1005",memberName:"Jordan Lee",plan:"Daily Pass",amount:5,date:dateKey(addDays(today,-1)),method:"Cash",status:"Pending"},
            {id:"GP-10411",memberId:"member-1003",memberName:"Sam Dara",plan:"3 Months",amount:105,date:dateKey(addDays(today,-24)),method:"KHQR",status:"Failed"}
          ];
        }
        return sharedState.adminPayments;
      }
      const sampleSchedule = {};
      function ensureMonthSchedule(year, month) {
        const count = new Date(year, month+1, 0).getDate();
        for (let day=1; day<=count; day++) {
          const date = new Date(year, month, day);
          const typeByWeekday = { 1:"strength", 3:"yoga", 5:"cycle", 6:"hiit" };
          if (typeByWeekday[date.getDay()]) sampleSchedule[dateKey(date)] = [typeByWeekday[date.getDay()]];
        }
        if (year === today.getFullYear() && month === today.getMonth()) sampleSchedule[dateKey(today)] = ["strength", "yoga-evening"];
      }
      ensureMonthSchedule(today.getFullYear(), today.getMonth());
      let calendarDate = new Date(today.getFullYear(), today.getMonth(), 1);
      let selectedDate = dateKey(today);
      let selectedCategory = "all";
      let selectedTrainer = "all";
      let selectedDuration = 3, selectedMethod = "KHQR";

      function showAuth(message="") {
        currentAdminReportModel=null;
        navigateToRole("login",true);
        $("#authView").classList.remove("hidden");
        $("#appView").classList.add("hidden");
        $("#adminView").classList.add("hidden");
        $("#authForm").classList.remove("hidden");
        $("#registrationForm").classList.add("hidden");
        $("#authForm").reset();
        $("#registrationForm").reset();
        $("#registrationMessage").textContent="";
        $("#adminMessage").textContent="";
        $("#adminKpis").textContent="";
        $("#adminTodayEvents").textContent="";
        $("#adminDashboardSubscriptions").textContent="";
        $("#adminClassesList").textContent="";
        $("#adminSubscriptionsList").textContent="";
        $("#adminClientsList").textContent="";
        $("#adminStaffList").textContent="";
        $("#adminPlansList").textContent="";
        $("#adminTrendChart").textContent="";
        $("#adminReportKpis").textContent="";
        ["adminRevenueChart","adminRevenueByPlan","adminMembershipOverview","adminAttendanceChart","adminRenewalChart","adminReportInsights","adminReportTableWrap"].forEach(id=>{const node=$("#"+id);if(node)node.textContent="";});
        $("#adminMembersDonut").textContent="";
        $("#adminMembersLegend").textContent="";
        $("#adminMembersTotal").textContent="0";
        $("#adminDialogRoot").textContent="";
        document.body.classList.remove("admin-report-print-active");
        adminDialogTrigger=null;
        if(adminRefreshTimer) clearTimeout(adminRefreshTimer);
        $("#adminRefreshLabel").textContent="Refresh";
        $("#adminRefresh").classList.remove("is-refreshing","is-refreshed","is-refresh-error");
        $("#adminRefresh").setAttribute("aria-busy","false");
        $("#adminRefresh").disabled=false;
        $("#adminSubscriptionSearch").value="";
        $("#adminSubscriptionsSearch").value="";
        $("#adminSectionTitle").textContent="Dashboard";
        $("#adminUserName").textContent="GymCare Admin";
        document.body.dataset.view = "login";
        $("#authMessage").textContent = message;
      }
      const memberCategory = (member) => memberStatusCategory(member, today);
      function mockAdminDashboard() {
        const members=getAdminMembers(), classes=getAdminClasses();
        const month=today.getMonth(),year=today.getFullYear();
        const paidRevenue=getAdminPayments().filter(payment=>{
          const date=new Date(payment.date);
          return String(payment.status).toLowerCase()==="paid"&&!Number.isNaN(date.getTime())&&date.getMonth()===month&&date.getFullYear()===year;
        }).reduce((total,payment)=>total+Number(String(payment.amount).replace(/[^0-9.]/g,"")||0),0);
        return {
          members:members.length,
          activeMembers:members.filter(member=>memberCategory(member)==="active").length,
          classes:classes.length,
          revenue:paidRevenue,
          expiring:members.filter(member=>memberCategory(member)==="expiring").length,
          bookings:state.bookings.length
        };
      }
      function mockAdminReport(range) {
        const selectedRange=["7d","30d","90d"].includes(range)?range:"30d";
        const count=selectedRange==="7d"?7:6;
        const labels=selectedRange==="7d"?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
          :selectedRange==="90d"?["Jul","Aug","Sep","Oct","Nov","Dec"]:["W1","W2","W3","W4","W5","W6"];
        const revenueTotal=state.payments.filter(payment=>String(payment.status).toLowerCase()==="paid")
          .reduce((total,payment)=>total+Number(String(payment.amount).replace(/[^0-9.]/g,"")||0),0);
        const baseline=Math.max(revenueTotal,2400);
        const bookingBase=Math.max(state.bookings.length,18);
        const revenue=Array.from({length:count},(_,index)=>Math.round(baseline*(.55+((index*17)%37)/100)));
        const bookings=Array.from({length:count},(_,index)=>Math.round(bookingBase*(.55+((index*13)%31)/100)));
        const summaryByRange={
          "7d":{averageAttendance:86.9,attendanceChange:1.4,renewalRate:85.7,renewedMembers:264,eligibleMembers:308,monthlyRecurringRevenue:48920,mrrChange:6.4,newSignups:24,netSignups:15},
          "30d":{averageAttendance:88.4,attendanceChange:2.1,renewalRate:84.2,renewedMembers:1082,eligibleMembers:1284,monthlyRecurringRevenue:48920,mrrChange:6.4,newSignups:94,netSignups:62},
          "90d":{averageAttendance:89.1,attendanceChange:3.8,renewalRate:84.7,renewedMembers:3264,eligibleMembers:3852,monthlyRecurringRevenue:48920,mrrChange:6.4,newSignups:281,netSignups:181}
        };
        const defaultCategories={
          "7d":[92,89,84,76],
          "30d":[94,91,86,79],
          "90d":[95,92,87,81]
        };
        const periods={ "7d":7,"30d":30,"90d":90 };
        const cutoff=dateKey(addDays(today,-periods[selectedRange]));
        const periodBookings=state.bookings.filter(booking=>booking.date>=cutoff&&booking.date<=dateKey(today));
        const classById=new Map(getAdminClasses().map(item=>[String(item.id),item]));
        const checkInsByType={hiit:0,yoga:0,strength:0,cycle:0};
        periodBookings.filter(booking=>booking.status==="checked-in").forEach(booking=>{
          const type=classById.get(String(booking.classId))?.type;
          if(Object.prototype.hasOwnProperty.call(checkInsByType,type)) checkInsByType[type]++;
        });
        const checkInCount=Object.values(checkInsByType).reduce((sum,value)=>sum+value,0);
        const members=getAdminMembers();
        const activeMemberDelta=members.filter(member=>memberCategory(member)!=="expired").length-4;
        const memberDelta=members.length-6;
        const currentPlanRevenue=getAdminPlans().reduce((sum,plan)=>{
          if(!plan.active) return sum;
          const monthlyPrice=String(plan.billingPeriod).toLowerCase().startsWith("year")?Number(plan.price)/12:Number(plan.price);
          return sum+monthlyPrice*Number(plan.subscribers||0);
        },0);
        const summary={
          ...summaryByRange[selectedRange],
          averageAttendance:Math.min(100,summaryByRange[selectedRange].averageAttendance+checkInCount*.1),
          renewalRate:Math.min(100,Math.max(0,summaryByRange[selectedRange].renewalRate+activeMemberDelta*.1)),
          renewedMembers:Math.max(0,summaryByRange[selectedRange].renewedMembers+activeMemberDelta),
          eligibleMembers:Math.max(0,summaryByRange[selectedRange].eligibleMembers+memberDelta),
          monthlyRecurringRevenue:Math.round(summaryByRange[selectedRange].monthlyRecurringRevenue*currentPlanRevenue/5298.5),
          newSignups:Math.max(0,summaryByRange[selectedRange].newSignups+memberDelta),
          netSignups:summaryByRange[selectedRange].netSignups+memberDelta
        };
        const categoryNames=["HIIT & Conditioning","Vinyasa Yoga & Mobility","Barbell Strength","Indoor Cycling","Boxing & Core","Pilates Reformer"];
        const categoryTypes=["hiit","yoga","strength","cycle","hiit","yoga"];
        const allCategoryValues={"7d":[92,89,84,76,86,90],"30d":[94,91,86,79,88,90],"90d":[95,92,87,81,89,91]};
        const attendanceByCategory=categoryNames.map((name,index)=>({
          name,value:Math.min(100,allCategoryValues[selectedRange][index]+checkInsByType[categoryTypes[index]]*.2)
        }));
        const paymentTrend=[
          {month:"Jul",paid:168,unpaid:43},{month:"Aug",paid:174,unpaid:36},
          {month:"Sep",paid:166,unpaid:47},{month:"Oct",paid:181,unpaid:38},
          {month:"Nov",paid:190,unpaid:34},{month:"Dec",paid:202,unpaid:29}
        ];
        return {labels,revenue,bookings,summary,attendanceByCategory,paymentTrend};
      }
      function mockApiRequest(path, options={}) {
        const method = (options.method || "GET").toUpperCase();
        const [route, query=""]=path.split("?");
        const requestDate=new URLSearchParams(query).get("date")||dateKey(today);
        const error = (status, message) => {
          const result = new Error(message);
          result.status = status;
          throw result;
        };
        if(route.startsWith("/admin/")&&(!state.authenticated||state.role!=="admin")) {
          return error(403,"You do not have permission to access administration data.");
        }
        if (path === "/auth/login" && method === "POST") {
          const body = JSON.parse(options.body || "{}");
          const email = String(body.email || "").trim();
          const knownUser = [
            {email:"admin@gymcare.test",name:"GymCare Admin",role:"admin"},
            {email:"user@gymcare.test",name:"GymCare User",role:"user"},
            ...state.registeredUsers.map(account=>({...account,role:"user"}))
          ].find(account => account.email.toLowerCase() === email.toLowerCase());
          if(!knownUser) return error(401,"Email or password is incorrect.");
          return {
            user: knownUser,
            accessToken:"mock-session-token"
          };
        }
        if(path==="/auth/register"&&method==="POST") {
          const body=JSON.parse(options.body||"{}");
          const name=String(body.full_name||body.name||"").trim(),email=String(body.email||"").trim().toLowerCase();
          if(!name||!isValidEmail(email)||(body.role!==undefined&&body.role!=="user")) return error(400,"Enter your name and valid email.");
          const existing=["admin@gymcare.test","user@gymcare.test",...state.registeredUsers.map(account=>account.email.toLowerCase())];
          if(existing.includes(email)) return error(409,"An account with this email already exists.");
          const account={name,email};
          state.registeredUsers.push(account);
          persist();
          return {user:{...account,role:"user"},accessToken:"mock-session-token"};
        }
        if (route === "/admin/dashboard" && method === "GET") {
          return sharedState.adminDashboard=mockAdminDashboard();
        }
        if (route === "/admin/reports" && method === "GET") {
          return sharedState.adminReport=mockAdminReport(new URLSearchParams(query).get("range")||"30d");
        }
        if (route === "/admin/classes" && method === "GET") return {classes:getAdminClasses()};
        if (route === "/admin/classes" && method === "POST") {
          const body=JSON.parse(options.body||"{}");
          const name=String(body.name||"").trim(), trainer=String(body.trainer||"").trim();
          const date=String(body.date||""), time=String(body.time||"").trim(), studio=String(body.studio||"").trim();
          const capacity=Number(body.capacity), enrolled=Number(body.enrolled||0);
          if(!name||!trainer||!date||!time||!studio||!Number.isInteger(capacity)||capacity<1||!Number.isInteger(enrolled)||enrolled<0||enrolled>capacity) return error(400,"Enter complete class details and a valid capacity.");
          const cls={id:`admin-${Date.now()}-${Math.floor(Math.random()*1000)}`,name,trainer,date,time,studio,capacity,enrolled,description:String(body.description||"").trim(),type:String(body.type||"strength"),status:"Scheduled"};
          getAdminClasses().push(cls);
          persistAdminWorkspace();
          return {class:cls};
        }
        const adminClassMatch=route.match(/^\/admin\/classes\/([^/]+)$/);
        if(adminClassMatch) {
          const id=decodeURIComponent(adminClassMatch[1]), classes=getAdminClasses(), index=classes.findIndex(cls=>cls.id===id);
          if(index<0) return error(404,"Class not found.");
          if(method==="PATCH") {
            const body=JSON.parse(options.body||"{}"), previous=classes[index];
            const next={...previous};
            for(const key of ["name","trainer","date","time","studio","description","type"]) if(body[key]!==undefined) next[key]=String(body[key]).trim();
            if(body.capacity!==undefined) next.capacity=Number(body.capacity);
            if(body.enrolled!==undefined) next.enrolled=Number(body.enrolled);
            if(!next.name||!next.trainer||!next.date||!next.time||!next.studio||!Number.isInteger(next.capacity)||next.capacity<1||!Number.isInteger(next.enrolled)||next.enrolled<0||next.enrolled>next.capacity) return error(400,"Class details are incomplete or invalid.");
            classes[index]=next;
            persistAdminWorkspace();
            return {class:next};
          }
          if(method==="DELETE") {
            classes.splice(index,1);
            state.bookings=state.bookings.filter(booking=>booking.classId!==id);
            persistAdminWorkspace();
            return {success:true};
          }
        }
        if(route==="/admin/plans"&&method==="GET") return {plans:getAdminPlans()};
        if(route==="/admin/plans"&&method==="POST") {
          const body=JSON.parse(options.body||"{}"), name=String(body.name||"").trim(), price=Number(body.price);
          const billingPeriod=String(body.billingPeriod||"").trim(), description=String(body.description||"").trim();
          if(!name||!Number.isFinite(price)||price<0||!billingPeriod||!description) return error(400,"Enter a plan name, billing period, valid price and description.");
          const duration={Daily:{durationDays:1,durationMonths:0},"1 Month":{durationDays:0,durationMonths:1},"3 Months":{durationDays:0,durationMonths:3},"1 Year":{durationDays:0,durationMonths:12}}[billingPeriod];
          if(!duration) return error(400,"Choose Daily, 1 Month, 3 Months or 1 Year for the plan duration.");
          const plan={id:`plan-${Date.now()}-${Math.floor(Math.random()*1000)}`,name,price,billingPeriod,...duration,description,active:true,subscribers:0};
          getAdminPlans().push(plan);
          persistAdminWorkspace();
          return {plan};
        }
        const adminPlanMatch=route.match(/^\/admin\/plans\/([^/]+)$/);
        if(adminPlanMatch&&method==="PATCH") {
          const id=decodeURIComponent(adminPlanMatch[1]), plan=getAdminPlans().find(item=>item.id===id);
          if(!plan) return error(404,"Membership plan not found.");
          const body=JSON.parse(options.body||"{}");
          if(typeof body.active==="boolean") plan.active=body.active;
          if(body.name!==undefined) plan.name=String(body.name).trim();
          if(body.price!==undefined) plan.price=Number(body.price);
          if(body.billingPeriod!==undefined) plan.billingPeriod=String(body.billingPeriod).trim();
          if(body.description!==undefined) plan.description=String(body.description).trim();
          if(!plan.name||!Number.isFinite(plan.price)||plan.price<0||!String(plan.billingPeriod||"").trim()||!String(plan.description||"").trim()) return error(400,"Plan details are invalid.");
          const duration={Daily:{durationDays:1,durationMonths:0},"1 Month":{durationDays:0,durationMonths:1},"3 Months":{durationDays:0,durationMonths:3},"1 Year":{durationDays:0,durationMonths:12}}[plan.billingPeriod];
          if(!duration) return error(400,"Choose Daily, 1 Month, 3 Months or 1 Year for the plan duration.");
          Object.assign(plan,duration);
          persistAdminWorkspace();
          return {plan};
        }
        if(route==="/admin/members"&&method==="GET") return {members:getAdminMembers()};
        if(route==="/admin/subscriptions"&&method==="GET") return {subscriptions:getAdminMembers()};
        if(route==="/admin/payments"&&method==="GET") return {payments:getAdminPayments()};
        if(route==="/admin/payments"&&method==="POST") {
          const body=JSON.parse(options.body||"{}");
          const member=getAdminMembers().find(item=>item.id===String(body.memberId||""));
          const plan=String(body.plan||"").trim(),date=String(body.date||"");
          const amount=Number(body.amount),methodName=String(body.method||"");
          const status=String(body.status||"");
          const validMethods=["Cash","Card","KHQR","Bank transfer"];
          const validStatuses=["Paid","Pending","Failed"];
          if(!member||!plan||!Number.isFinite(amount)||amount<=0
            ||Number.isNaN(new Date(`${date}T12:00:00`).getTime())
            ||!validMethods.includes(methodName)||!validStatuses.includes(status)) {
            return error(400,"Choose a member and plan, then enter a valid amount, date, method and status.");
          }
          const payment={
            id:`GP-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            memberId:member.id,memberName:member.name,plan,amount,date,method:methodName,status
          };
          getAdminPayments().unshift(payment);
          persistAdminWorkspace();
          return {payment};
        }
        if(route==="/admin/members"&&method==="POST") {
          const body=JSON.parse(options.body||"{}");
          const name=String(body.name||"").trim(),email=String(body.email||"").trim();
          const plan=String(body.plan||"").trim(),startDate=String(body.startDate||""),expires=String(body.expires||"");
          if(!name||!isValidEmail(email)||!plan||!startDate||!expires||Number.isNaN(new Date(`${startDate}T12:00:00`).getTime())||Number.isNaN(new Date(`${expires}T12:00:00`).getTime())) return error(400,"Enter a valid member name, email, plan and membership dates.");
          const id=`member-${Date.now()}`;
          const member={id,memberId:`GC-${String(Date.now()).slice(-5)}`,name,email,phone:String(body.phone||"").trim(),plan,startDate,registeredAt:dateKey(today),expires,status:"active"};
          getAdminMembers().push(member);
          persistAdminWorkspace();
          return {member};
        }
        const adminMemberMatch=route.match(/^\/admin\/members\/([^/]+)(?:\/(renew))?$/);
        if(adminMemberMatch) {
          const id=decodeURIComponent(adminMemberMatch[1]), member=getAdminMembers().find(item=>item.id===id);
          if(!member) return error(404,"Membership record not found.");
          if(adminMemberMatch[2]==="renew"&&method==="POST") {
            const body=JSON.parse(options.body||"{}"), plan=String(body.plan||member.plan);
            const renewedExpiry=String(body.expires||"");
            if(!renewedExpiry||Number.isNaN(new Date(`${renewedExpiry}T12:00:00`).getTime())) return error(400,"Choose a valid renewal plan.");
            member.plan=plan;
            member.expires=renewedExpiry;
            member.status="active";
            const payment={
              id:`GP-${String(Date.now()).slice(-7)}`,memberId:member.id,memberName:member.name,
              plan,amount:Number(body.amount)||0,date:dateKey(today),method:String(body.method||"Cash"),status:"Paid"
            };
            getAdminPayments().unshift(payment);
            if(member.id==="current-member") {
              state.expiry=renewedExpiry;
              state.membershipStatus="active";
              const memberPayment=createPaymentRecord(payment.method,{price:payment.amount});
              state.payments.unshift(memberPayment);
            }
            persistAdminWorkspace();
            return {member,payment};
          }
          if(method==="PATCH") {
            const body=JSON.parse(options.body||"{}");
            const next={...member};
            for(const key of ["name","email","phone","plan","startDate","expires"]) if(body[key]!==undefined) next[key]=String(body[key]).trim();
            if(!next.name||!isValidEmail(next.email)||!next.plan||Number.isNaN(new Date(`${next.startDate}T12:00:00`).getTime())||Number.isNaN(new Date(`${next.expires}T12:00:00`).getTime())) return error(400,"Membership details are incomplete or invalid.");
            Object.assign(member,next);
            if(member.id==="current-member") {
              state.member.name=member.name;
              state.member.email=member.email;
              state.member.phone=member.phone;
              state.expiry=member.expires;
              state.membershipStatus="active";
            }
            persistAdminWorkspace();
            return {member};
          }
          if(method==="DELETE") {
            const members=getAdminMembers(), index=members.indexOf(member);
            members.splice(index,1);
            persistAdminWorkspace();
            return {success:true};
          }
        }
        if(route==="/admin/staff"&&method==="GET") return {staff:getAdminStaff()};
        if(route==="/admin/staff"&&method==="POST") {
          const body=JSON.parse(options.body||"{}"),name=String(body.name||"").trim();
          const email=String(body.email||"").trim(),phone=String(body.phone||"").trim(),specialty=String(body.specialty||"").trim();
          if(!name||!isValidEmail(email)||!phone||!specialty) return error(400,"Enter a name, valid email, phone and specialization.");
          const person={id:`staff-${Date.now()}`,name,email,phone,specialty,photo:String(body.photo||""),initials:initials(name),active:true,status:"Active",legacyTrainerNames:[]};
          getAdminStaff().push(person);
          persistAdminWorkspace();
          return {staff:person};
        }
        const adminStaffMatch=route.match(/^\/admin\/staff\/([^/]+)$/);
        if(adminStaffMatch) {
          const id=decodeURIComponent(adminStaffMatch[1]),staff=getAdminStaff(),person=staff.find(item=>item.id===id);
          if(!person) return error(404,"Trainer record not found.");
          if(method==="PATCH") {
            const body=JSON.parse(options.body||"{}"),next={...person};
            for(const key of ["name","email","phone","specialty","photo"]) if(body[key]!==undefined) next[key]=String(body[key]).trim();
            if(!next.name||!isValidEmail(next.email)||!next.phone||!next.specialty) return error(400,"Trainer details are incomplete or invalid.");
            next.initials=initials(next.name);
            Object.assign(person,next);
            persistAdminWorkspace();
            return {staff:person};
          }
          if(method==="DELETE") {
            const assigned=adminClassesForStaff(person);
            if(assigned.length) return error(409,"Reassign or remove this trainer's classes before deleting the trainer.");
            staff.splice(staff.indexOf(person),1);
            persistAdminWorkspace();
            return {success:true};
          }
        }
        return error(404,"The requested resource was not found.");
      }
      async function apiRequest(path, options={}) {
        const route=path.split("?")[0];
        if(route.startsWith("/admin/")&&(!state.authenticated||state.role!=="admin")) {
          const error=new Error("You do not have permission to access administration data.");
          error.status=403;
          throw error;
        }
        if (USE_MOCK_AUTH) return mockApiRequest(path, options);
        return requestJson(path, options, authToken);
      }
      async function login(email, password) {
        return signIn(email, password, apiRequest);
      }
      async function register(name, email, password) {
        return registerUser(name, email, password, apiRequest);
      }
      function showRoleView(role) {
        if (!state.authenticated || role!==state.role || !["user","admin"].includes(role)) { showAuth(); return; }
        $("#authView").classList.add("hidden");
        $("#appView").classList.toggle("hidden", role!=="user");
        $("#adminView").classList.toggle("hidden", role!=="admin");
        document.body.dataset.view = role;
        if (role==="user") showPage("home");
        if (role==="admin") {
          $("#adminUserName").textContent=currentUser.name;
          $("#adminUserRole").textContent="Administrator";
          activeAdminSection="dashboard";
          if(!adminWorkspaceRestored) {
            try {
              restoreAdminWorkspace(state.adminWorkspace);
            } catch(error) {
              console.error("GymCare could not restore the saved admin workspace.",error);
            }
            adminWorkspaceRestored=true;
          }
          showAdminSection(activeAdminSection);
          loadAdminDashboard();
        }
      }
      let activeAdminSection="dashboard";
      let selectedAdminRange="30d";
      let selectedReportPeriod="1m";
      let currentAdminReportModel=null;
      function adminCollection(data,key) {
        const records=Array.isArray(data)?data:data?.[key]??data?.items;
        if(!Array.isArray(records)) throw new Error(`The GymCare API returned an invalid ${key} list.`);
        return records;
      }
      async function loadAllAdminPages(path,key) {
        const first=await apiRequest(path);
        const items=adminCollection(first,key);
        const pageSize=Number(first?.page_size)||items.length;
        const pageCount=Math.ceil(Number(first?.total||items.length)/pageSize);
        if(pageCount<=1) return first;
        const pages=await Promise.all(Array.from({length:pageCount-1},(_,index)=>{
          const separator=path.includes("?")?"&":"?";
          return apiRequest(`${path}${separator}page=${index+2}`);
        }));
        return {...first,items:items.concat(...pages.map(page=>adminCollection(page,key)))};
      }
      function normalizeAdminMembers(data,key="members") {
        const records=adminCollection(data,key);
        return normalizeMembers(records).map((member,index)=>{
          const record=records[index]||{};
          const numericId=String(member.id).match(/(\d+)$/)?.[1];
          const plan=adminPlanByName(member.plan);
          let startDate=String(record.startDate||record.start_date||"");
          if(!startDate&&member.expires) {
            const start=new Date(`${member.expires}T12:00:00`);
            const durationDays=Number(plan?.durationDays)||(["Daily","Daily Pass"].includes(member.plan)?1:0);
            const durationMonths=Number(plan?.durationMonths)||({"1 Month":1,"3 Months":3,"1 Year":12}[member.plan]||1);
            if(durationDays) start.setDate(start.getDate()-durationDays);
            else start.setMonth(start.getMonth()-durationMonths);
            if(!Number.isNaN(start.getTime())) startDate=dateKey(start);
          }
          const registrationValue=String(record.registeredAt||record.registered_at||record.registrationDate||record.registration_date||record.createdAt||record.created_at||"");
          const registrationDate=registrationValue?new Date(registrationValue):null;
          const registeredAt=registrationDate&&!Number.isNaN(registrationDate.getTime())
            ?dateKey(registrationDate):"";
          return {
            ...member,
            memberId:String(record.memberId||record.member_id||(numericId?`GC-${numericId}`:member.id)),
            phone:String(record.phone||""),
            startDate,registeredAt
          };
        });
      }
      function normalizeAdminPlans(data) {
        const plans=adminCollection(data,"plans").map(record=>{
          const durationDays=Number(record.durationDays??record.duration_days??0);
          const billingPeriod=record.billingPeriod||record.period||(
            durationDays===1?"Daily":durationDays===30?"1 Month":durationDays===90?"3 Months":durationDays===365?"1 Year":`${durationDays} Days`
          );
          return {
            ...record,
            billingPeriod,
            durationDays,
            durationMonths:billingPeriod==="1 Month"?1:billingPeriod==="3 Months"?3:billingPeriod==="1 Year"?12:0,
            active:record.active??record.is_active
          };
        });
        return normalizeMembershipPlans(plans);
      }
      function normalizeAdminClasses(data) {
        const records=adminCollection(data,"classes");
        const adapted=records.map(source=>{
          const scheduled=source.schedule_time?new Date(source.schedule_time):null;
          const validSchedule=scheduled&&!Number.isNaN(scheduled.getTime());
          return {
            ...source,
            name:source.name||source.title,
            trainer:source.trainer?.full_name||source.trainer||source.trainerName,
            date:source.date||source.classDate||(validSchedule?dateKey(scheduled):""),
            time:source.time||(validSchedule?formatTime(scheduled):""),
            studio:source.studio||"Main Gym",
            capacity:source.capacity,
            enrolled:source.enrolled??source.enrolled_count??source.enrolledMembers??0,
            duration:`${Number(source.duration_minutes||source.durationMinutes||60)} min`,
            durationMinutes:Number(source.duration_minutes||source.durationMinutes||60),
            description:source.description||"",
            type:String(source.type||source.category||"strength").toLowerCase(),
            trainerId:source.trainerId||source.trainer_id
          };
        });
        return normalizeClasses(adapted,dateKey(today)).map((cls,index)=>{
          const source=adapted[index]||{};
          const sample=classCatalog.find(item=>item.id===cls.id);
          const defaultEnrollments={strength:12,yoga:9,cycle:16,hiit:7,"yoga-evening":11,"strength-am":14};
          const hasEnrollment=source.enrolled!==undefined||source.enrolledMembers!==undefined;
          return {
            ...cls,
            description:cls.description||sample?.description||"",
            durationMinutes:source.durationMinutes,
            duration:source.duration,
            enrolled:hasEnrollment?cls.enrolled:(USE_MOCK_AUTH?(defaultEnrollments[cls.id]||0):cls.enrolled)
          };
        });
      }
      function normalizeLiveAdminMembers(userData,subscriptionData) {
        const users=adminCollection(userData,"members");
        const subscriptions=adminCollection(subscriptionData,"subscriptions");
        const byUser=new Map();
        for(const subscription of subscriptions) {
          const key=String(subscription.user_id);
          const existing=byUser.get(key);
          const subscriptionIsCurrent=subscription.status==="active"&&subscription.start_date<=dateKey(today)&&subscription.end_date>=dateKey(today);
          const existingIsCurrent=existing?.status==="active"&&existing.start_date<=dateKey(today)&&existing.end_date>=dateKey(today);
          if(!existing||subscriptionIsCurrent&&!existingIsCurrent
            ||subscriptionIsCurrent===existingIsCurrent&&String(subscription.start_date)>String(existing.start_date)) {
            byUser.set(key,subscription);
          }
        }
        const members=users.map(user=>{
          const subscription=byUser.get(String(user.id));
          const allSubscriptions=subscriptions.filter(item=>String(item.user_id)===String(user.id)&&item.status==="active");
          return {
            ...user,
            id:String(user.id),
            memberId:`GC-${String(user.id).padStart(5,"0")}`,
            name:user.full_name,
            plan:subscription?.plan?.name||"No membership",
            planId:subscription?.plan_id||"",
            subscriptionId:subscription?.id||"",
            subscriptionIds:allSubscriptions.map(item=>item.id),
            startDate:subscription?.start_date||"",
            expires:subscription?.end_date||"",
            status:subscription?.status||"inactive",
            membershipStatus:subscription?.status||"inactive"
          };
        });
        return normalizeAdminMembers({members});
      }
      function normalizeAdminStaff(data) {
        return normalizeTrainers(adminCollection(data,"staff"));
      }
      function normalizeAdminPayments(data,members=[],plans=[]) {
        const memberById=new Map(members.map(member=>[String(member.id),member]));
        const planById=new Map(plans.map(plan=>[String(plan.id),plan]));
        return adminCollection(data,"payments").map(record=>{
          const paymentDate=record.date||record.paymentDate||record.paid_at||record.created_at||"";
          const userId=record.memberId||record.user_id||"";
          const planId=record.plan_id;
          const methodNames={mobile_wallet:"KHQR",bank_transfer:"Bank transfer",card:"Card",cash:"Cash"};
          const statusNames={paid:"Paid",pending:"Pending",failed:"Failed"};
          const payment={
            id:String(record.id||record.transaction_ref||record.transactionId||""),
            memberId:String(userId),
            memberName:String(record.memberName||record.member_name||memberById.get(String(userId))?.name||""),
            plan:String(record.plan||record.membershipPlan||record.plan_name||planById.get(String(planId))?.name||""),
            amount:Number(record.amount),
            date:String(paymentDate).slice(0,10),
            method:String(record.method||record.payment_method||record.paymentMethod||""),
            status:String(record.status||"")
          };
          payment.method=methodNames[payment.method]||payment.method;
          payment.status=statusNames[payment.status]||payment.status;
          if(!payment.id||!payment.memberName||!payment.plan||!Number.isFinite(payment.amount)||payment.amount<0
            ||Number.isNaN(new Date(`${payment.date}T12:00:00`).getTime())||!payment.method||!payment.status) {
            throw new Error("The GymCare API returned invalid payment records.");
          }
          return payment;
        });
      }
      function adminCurrency(value) {
        const amount=Number(value);
        return Number.isFinite(amount)?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(amount):"$0";
      }
      function adminDate(value) {
        const date=new Date(`${String(value||"")}T12:00:00`);
        return Number.isNaN(date.getTime())?"Date not set":formatDate(date,{month:"short",day:"numeric"});
      }
      function adminFullDate(value) {
        const date=new Date(`${String(value||"")}T12:00:00`);
        return Number.isNaN(date.getTime())?"Date not set":formatDate(date,{month:"short",day:"numeric",year:"numeric"});
      }
      function daysUntilExpiry(member) {
        const expiry=String(member.expires||"");
        if(!expiry) return null;
        return calculateDaysRemaining(expiry,today);
      }
      function adminPlanByName(name) {
        return (sharedState.adminPlans||[]).find(plan=>plan.name===name||plan.billingPeriod===name);
      }
      function membershipExpiryFromStart(startDate, planName) {
        const plan=adminPlanByName(planName);
        if(!plan) return "";
        const start=new Date(`${startDate}T12:00:00`);
        if(Number.isNaN(start.getTime())) return "";
        if(Number(plan.durationDays)>0) {
          start.setDate(start.getDate()+Number(plan.durationDays));
          return dateKey(start);
        }
        const months=Number(plan.durationMonths)||({"1 Month":1,"3 Months":3,"1 Year":12}[plan.billingPeriod]||0);
        if(!months) return "";
        start.setDate(1);
        const targetMonth=start.getMonth()+months;
        start.setMonth(targetMonth);
        const endOfMonth=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
        const originalDay=new Date(`${startDate}T12:00:00`).getDate();
        start.setDate(Math.min(originalDay,endOfMonth));
        return dateKey(start);
      }
      function renderAdminMembershipKpis() {
        const members=sharedState.adminMembers||[];
        const counts={
          total:members.length,
          active:members.filter(member=>memberCategory(member)==="active").length,
          expiring:members.filter(member=>memberCategory(member)==="expiring").length,
          expired:members.filter(member=>memberCategory(member)==="expired").length
        };
        const items=[
          {label:"Total memberships",value:counts.total,icon:"i-card"},
          {label:"Active memberships",value:counts.active,icon:"i-check"},
          {label:"Expiring soon",value:counts.expiring,icon:"i-clock"},
          {label:"Expired memberships",value:counts.expired,icon:"i-user"}
        ];
        $("#adminMembershipKpis").innerHTML=items.map(item=>`<article class="admin-kpi"><div><span class="admin-kpi-label">${item.label}</span><strong class="admin-kpi-value">${item.value.toLocaleString("en-US")}</strong></div><span class="admin-kpi-icon"><svg class="icon"><use href="#${item.icon}"/></svg></span></article>`).join("");
      }
      function renderAdminKpis() {
        const members=sharedState.adminMembers||[], classes=sharedState.adminClasses||[], trainers=sharedState.adminStaff||[];
        const active=members.filter(member=>memberCategory(member)==="active").length;
        const expired=members.filter(member=>memberCategory(member)==="expired").length;
        const revenue=adminMonthlyRevenue(sharedState.adminPayments||[]).currentMonth;
        const items=[
          {label:"Total Members",value:members.length,meta:"All member records",icon:"i-user",tone:"teal"},
          {label:"Active Members",value:active,meta:"Currently active",icon:"i-check",tone:"green"},
          {label:"Expired Memberships",value:expired,meta:"Memberships expired",icon:"i-clock",tone:"amber"},
          {label:"Monthly Revenue",value:adminCurrency(revenue),meta:"Paid this month",icon:"i-wallet",tone:"blue"},
          {label:"Total Classes",value:classes.length,meta:"Scheduled and available",icon:"i-calendar",tone:"violet"},
          {label:"Total Trainers",value:trainers.length,meta:"Trainer profiles",icon:"i-user",tone:"cyan"}
        ];
        $("#adminKpis").innerHTML=items.map(item=>`<article class="admin-kpi admin-dashboard-kpi"><div class="admin-dashboard-kpi-copy"><span class="admin-kpi-label">${item.label}</span><strong class="admin-kpi-value">${escapeHtml(String(item.value).includes("$")?item.value:Number(item.value).toLocaleString("en-US"))}</strong><span class="admin-dashboard-kpi-meta">${item.meta}</span></div><span class="admin-kpi-icon ${item.tone}"><svg class="icon"><use href="#${item.icon}"/></svg></span></article>`).join("");
      }
      function adminMonthlyRevenue(payments) {
        const months=Array.from({length:6},(_,index)=>new Date(today.getFullYear(),today.getMonth()-5+index,1));
        const totals=months.map(month=>{
          const key=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,"0")}`;
          return (payments||[]).filter(payment=>{
            const date=new Date(payment.date);
            return String(payment.status).toLowerCase()==="paid"&&!Number.isNaN(date.getTime())
              &&`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`===key;
          }).reduce((sum,payment)=>sum+Number(payment.amount||0),0);
        });
        return {months,totals,currentMonth:totals[totals.length-1]||0};
      }
      function renderAdminMonthlyRevenue() {
        const output=$("#adminMonthlyRevenueChart");
        if(!output) return;
        const {months,totals,currentMonth}=adminMonthlyRevenue(sharedState.adminPayments||[]);
        $("#adminMonthlyRevenueTotal").textContent=adminCurrency(currentMonth);
        const left=52,right=752,top=20,bottom=188,width=right-left,height=bottom-top;
        const maxRevenue=Math.max(...totals,1);
        const points=totals.map((value,index)=>({
          x:left+index*width/(totals.length-1),
          y:bottom-(value/maxRevenue)*(height*.86)
        }));
        const path=points.map((point,index)=>`${index?"L":"M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
        const area=`${path} L${right} ${bottom} L${left} ${bottom} Z`;
        const grid=[0,1,2,3].map(index=>{
          const y=top+index*height/3,value=maxRevenue*(1-index/3);
          return `<line class="admin-chart-grid" x1="${left}" y1="${y.toFixed(1)}" x2="${right}" y2="${y.toFixed(1)}"/><text class="admin-chart-axis" x="${left-9}" y="${(y+4).toFixed(1)}" text-anchor="end">${adminCurrency(value)}</text>`;
        }).join("");
        const labels=months.map((month,index)=>`<text class="admin-chart-axis" x="${points[index].x.toFixed(1)}" y="222" text-anchor="middle">${escapeHtml(formatDate(month,{month:"short"}))}</text>`).join("");
        const dots=points.map((point,index)=>`<circle class="admin-monthly-revenue-dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4"><title>${escapeHtml(formatDate(months[index],{month:"long",year:"numeric"}))}: ${adminCurrency(totals[index])}</title></circle>`).join("");
        output.innerHTML=`<svg viewBox="0 0 800 236" preserveAspectRatio="none" aria-hidden="true">${grid}<path class="admin-monthly-revenue-area" d="${area}"/><path class="admin-monthly-revenue-line" d="${path}"/>${dots}${labels}</svg>`;
      }
      function renderAdminRecentMembers() {
        const members=(sharedState.adminMembers||[]).slice().sort((first,second)=>String(second.registeredAt||second.startDate||"").localeCompare(String(first.registeredAt||first.startDate||""))).slice(0,5);
        $("#adminRecentMembers").innerHTML=members.length?`<div class="admin-table-wrap"><table class="admin-table admin-dashboard-table"><thead><tr><th>Member</th><th>Plan</th><th>Registered</th><th>Status</th></tr></thead><tbody>${members.map(member=>`<tr><td><strong>${escapeHtml(member.name)}</strong></td><td>${escapeHtml(member.plan||"—")}</td><td>${escapeHtml(adminDate(member.registeredAt||member.startDate))}</td><td><span class="admin-status-pill ${escapeHtml(memberCategory(member))}">${escapeHtml(memberCategory(member))}</span></td></tr>`).join("")}</tbody></table></div>`:'<div class="admin-empty">No member registrations yet.</div>';
      }
      function renderAdminRecentPayments() {
        const payments=(sharedState.adminPayments||[]).slice().sort((first,second)=>String(second.date).localeCompare(String(first.date))).slice(0,5);
        $("#adminRecentPayments").innerHTML=payments.length?`<div class="admin-table-wrap"><table class="admin-table admin-dashboard-table"><thead><tr><th>Member</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead><tbody>${payments.map(payment=>`<tr><td><strong>${escapeHtml(payment.memberName)}</strong></td><td>${adminCurrency(payment.amount)}</td><td>${escapeHtml(adminDate(payment.date))}</td><td><span class="admin-status-pill ${escapeHtml(String(payment.status).toLowerCase())}">${escapeHtml(payment.status)}</span></td></tr>`).join("")}</tbody></table></div>`:'<div class="admin-empty">No payment records available.</div>';
      }
      function renderAdminDonut() {
        const members=sharedState.adminMembers||[];
        const categories=[
          {key:"active",label:"Active",color:"#0f3d4c"},
          {key:"expired",label:"Expired",color:"#e11d48"},
          {key:"expiring",label:"Expiring",color:"#eab308"}
        ];
        const counts=categories.map(category=>members.filter(member=>memberCategory(member)===category.key).length);
        const total=counts.reduce((sum,value)=>sum+value,0);
        let offset=0;
        const segments=categories.map((category,index)=>{
          const share=total?counts[index]/total*100:0;
          const segment=`<circle class="admin-donut-segment" cx="60" cy="60" r="44" pathLength="100" stroke="${category.color}" stroke-dasharray="${share} ${100-share}" stroke-dashoffset="${-offset}"/>`;
          offset+=share;
          return segment;
        }).join("");
        $("#adminMembersDonut").innerHTML=`<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="admin-donut-track" cx="60" cy="60" r="44"/><g>${segments}</g></svg>`;
        $("#adminMembersTotal").textContent=total.toLocaleString("en-US");
        $("#adminMembersLegend").innerHTML=categories.map((category,index)=>{
          const percent=total?Math.round(counts[index]/total*100):0;
          return `<div class="admin-donut-legend-row"><span><i style="background:${category.color}"></i>${category.label}</span><strong>${counts[index].toLocaleString("en-US")}</strong><small>${percent}%</small></div>`;
        }).join("");
      }
      function renderAdminTrend(targetId,data) {
        const output=$(targetId);
        if(!output) return;
        const labels=Array.isArray(data?.labels)?data.labels.map(String):[];
        const revenue=Array.isArray(data?.revenue)?data.revenue.map(Number):[];
        const bookings=Array.isArray(data?.bookings)?data.bookings.map(Number):[];
        if(!labels.length||revenue.length!==labels.length||bookings.length!==labels.length||[...revenue,...bookings].some(value=>!Number.isFinite(value)||value<0)) {
          output.textContent="The GymCare API returned invalid report data.";
          return;
        }
        const left=42,right=554,top=18,bottom=176,width=right-left,height=bottom-top;
        const maxRevenue=Math.max(...revenue,1),maxBookings=Math.max(...bookings,1);
        const points=(values,max)=>values.map((value,index)=>({
          x:left+(labels.length===1?width/2:index*width/(labels.length-1)),
          y:bottom-(value/max)*(height*.86)
        }));
        const revenuePoints=points(revenue,maxRevenue),bookingPoints=points(bookings,maxBookings);
        const path=items=>items.map((point,index)=>`${index?"L":"M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
        const area=`${path(revenuePoints)} L${right} ${bottom} L${left} ${bottom} Z`;
        const grid=[0,1,2,3].map(index=>{
          const y=top+index*height/3, revenueValue=Math.round(maxRevenue*(1-index/3)), bookingValue=Math.round(maxBookings*(1-index/3));
          const revenueLabel=revenueValue>=1000?`$${Math.round(revenueValue/1000)}k`:`$${revenueValue}`;
          return `<line class="admin-chart-grid" x1="${left}" y1="${y.toFixed(1)}" x2="${right}" y2="${y.toFixed(1)}"/><text class="admin-chart-axis" x="${left-7}" y="${(y+3).toFixed(1)}" text-anchor="end">${revenueLabel}</text><text class="admin-chart-axis" x="${right+8}" y="${(y+3).toFixed(1)}" text-anchor="start">${bookingValue}</text>`;
        }).join("");
        const xLabels=labels.map((label,index)=>`<text class="admin-chart-axis" x="${revenuePoints[index].x.toFixed(1)}" y="204" text-anchor="middle">${escapeHtml(label)}</text>`).join("");
        const dots=revenuePoints.map(point=>`<circle class="admin-chart-dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3.5"/>`).join("");
        output.innerHTML=`<svg viewBox="0 0 640 216" preserveAspectRatio="none" aria-hidden="true">${grid}<path class="admin-chart-area" d="${area}"/><path class="admin-chart-bookings" d="${path(bookingPoints)}"/><path class="admin-chart-revenue" d="${path(revenuePoints)}"/>${dots}${xLabels}</svg>`;
      }
      function renderAdminEventRows(classes,withActions=true) {
        if(!classes.length) return '<div class="admin-empty">No classes are scheduled for today.</div>';
        const colors={strength:"#00b8a9",yoga:"#0f3d4c",cycle:"#eab308",hiit:"#2563a8"};
        return classes.map(cls=>{
          const color=colors[cls.type]||"var(--accent)";
          const actions=withActions?`<span class="admin-event-actions"><button class="admin-row-action" type="button" data-admin-action="class-edit" data-class-id="${escapeHtml(cls.id)}">Edit</button><button class="admin-row-action danger" type="button" data-admin-action="class-delete" data-class-id="${escapeHtml(cls.id)}">Delete</button></span>`:"";
          return `<div class="admin-event-row"><i class="admin-event-dot" style="background:${color}"></i><div class="admin-event-main"><strong>${escapeHtml(cls.name)}</strong><span>${escapeHtml(cls.trainer)} · ${escapeHtml(cls.studio)}</span></div><span class="admin-event-time">${escapeHtml(formatClassTime(cls.time))}</span>${actions}</div>`;
        }).join("");
      }
      function renderAdminClassTable() {
        const query=$("#adminClassesSearch").value.trim().toLowerCase();
        const classes=(sharedState.adminClasses||[]).filter(cls=>`${cls.name} ${cls.trainer} ${cls.description||""}`.toLowerCase().includes(query));
        const output=$("#adminClassesList");
        output.innerHTML=classes.length?`<div class="admin-table-wrap"><table class="admin-table admin-class-table"><thead><tr><th>Class</th><th>Description</th><th>Trainer</th><th>Date &amp; time</th><th>Capacity</th><th>Status</th><th>Actions</th></tr></thead><tbody>${classes.map(cls=>`<tr><td><strong>${escapeHtml(cls.name)}</strong></td><td>${escapeHtml(cls.description||"—")}</td><td>${escapeHtml(cls.trainer)}</td><td>${escapeHtml(adminDate(cls.date))} · ${escapeHtml(formatClassTime(cls.time))}</td><td>${Number(cls.enrolled||0)} / ${Number(cls.capacity)}</td><td><span class="admin-status-pill">${escapeHtml(cls.status||"Scheduled")}</span></td><td class="admin-table-actions"><button class="admin-row-action" type="button" data-admin-action="class-view" data-class-id="${escapeHtml(cls.id)}">View</button><button class="admin-row-action" type="button" data-admin-action="class-edit" data-class-id="${escapeHtml(cls.id)}">Edit</button><button class="admin-row-action danger" type="button" data-admin-action="class-delete" data-class-id="${escapeHtml(cls.id)}">Delete</button></td></tr>`).join("")}</tbody></table></div>`:'<div class="admin-empty">No matching classes found.</div>';
      }
      function subscriptionRows(query="",compact=false) {
        const search=query.trim().toLowerCase();
        const members=(sharedState.adminMembers||[]).filter(member=>`${member.name} ${member.email} ${member.plan}`.toLowerCase().includes(search))
          .filter(member=>!compact||memberCategory(member)==="expiring")
          .sort((first,second)=>(daysUntilExpiry(first)??Infinity)-(daysUntilExpiry(second)??Infinity));
        if(!members.length) return `<div class="admin-empty">${compact?"No memberships are expiring soon.":"No matching subscriptions found."}</div>`;
        return members.map(member=>{
          const days=daysUntilExpiry(member), category=memberCategory(member);
          const expiryText=category==="expired"?"Expired":days===0?"Expires today":`Expires in ${days} days`;
          const badgeClass=category==="expired"?"admin-expiry-badge expired":"admin-expiry-badge";
          return `<div class="admin-subscription-row"><div class="admin-subscription-person"><strong>${escapeHtml(member.name)}</strong><span>${escapeHtml(member.plan)} · ${escapeHtml(adminDate(member.expires))}${compact?"":` · ${escapeHtml(member.email)}`}</span></div><span class="${badgeClass}">${escapeHtml(expiryText)}</span></div>`;
        }).join("");
      }
      function renderAdminClientTable() {
        const members=sharedState.adminMembers||[];
        $("#adminClientsList").innerHTML=members.length?`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Member</th><th>Email</th><th>Plan</th><th>Expiry</th><th>Status</th></tr></thead><tbody>${members.map(member=>`<tr><td><strong>${escapeHtml(member.name)}</strong></td><td>${escapeHtml(member.email||"—")}</td><td>${escapeHtml(member.plan)}</td><td>${escapeHtml(adminDate(member.expires))}</td><td><span class="admin-status-pill ${memberCategory(member)}">${escapeHtml(memberCategory(member))}</span></td></tr>`).join("")}</tbody></table></div>`:'<div class="admin-empty">No members found.</div>';
      }
      function renderAdminSubscriptions() {
        const members=sharedState.adminMembers||[];
        const query=$("#adminSubscriptionsSearch").value.trim().toLowerCase();
        const status=$("#adminMembershipStatusFilter").value;
        const plan=$("#adminMembershipPlanFilter").value;
        const direction=$("#adminMembershipSort").value==="latest"?-1:1;
        const plans=[...new Set(members.map(member=>member.plan).filter(Boolean))];
        const planFilter=$("#adminMembershipPlanFilter");
        const selectedPlan=planFilter.value;
        planFilter.innerHTML='<option value="all">All plans</option>'+plans.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
        planFilter.value=plans.includes(selectedPlan)?selectedPlan:"all";
        const filtered=members.filter(member=>{
          const category=memberCategory(member);
          const haystack=`${member.name} ${member.memberId||member.id} ${member.email} ${member.plan}`.toLowerCase();
          return haystack.includes(query)&&(status==="all"||status===category)&&(planFilter.value==="all"||member.plan===planFilter.value);
        }).sort((first,second)=>direction*((daysUntilExpiry(first)??Infinity)-(daysUntilExpiry(second)??Infinity)));
        $("#adminSubscriptionsList").innerHTML=filtered.length?`<div class="admin-table-wrap"><table class="admin-table admin-membership-table"><thead><tr><th>Member</th><th>Member ID</th><th>Email</th><th>Membership plan</th><th>Start date</th><th>Expiry date</th><th>Remaining</th><th>Status</th><th>Actions</th></tr></thead><tbody>${filtered.map(member=>{
          const category=memberCategory(member),days=daysUntilExpiry(member);
          return `<tr><td><strong>${escapeHtml(member.name)}</strong></td><td>${escapeHtml(member.memberId||member.id)}</td><td>${escapeHtml(member.email||"—")}</td><td>${escapeHtml(member.plan)}</td><td>${escapeHtml(adminFullDate(member.startDate))}</td><td>${escapeHtml(adminFullDate(member.expires))}</td><td>${Math.max(0,days??0)} days</td><td><span class="admin-status-pill ${category}">${escapeHtml(membershipStatusLabel(category))}</span></td><td class="admin-table-actions"><button class="admin-row-action" type="button" data-admin-action="membership-view" data-member-id="${escapeHtml(member.id)}">View</button><button class="admin-row-action" type="button" data-admin-action="membership-edit" data-member-id="${escapeHtml(member.id)}">Edit</button><button class="admin-row-action" type="button" data-admin-action="membership-renew" data-member-id="${escapeHtml(member.id)}">Renew</button><button class="admin-row-action danger" type="button" data-admin-action="membership-delete" data-member-id="${escapeHtml(member.id)}">Delete</button></td></tr>`;
        }).join("")}</tbody></table></div>`:'<div class="admin-empty">No matching memberships found.</div>';
      }
      function renderAdminStaff() {
        const staff=sharedState.adminStaff||[];
        const query=$("#adminStaffSearch").value.trim().toLowerCase();
        const filtered=staff.filter(person=>`${person.name} ${person.specialty} ${person.email} ${person.phone}`.toLowerCase().includes(query));
        $("#adminStaffCount").textContent=String(staff.filter(person=>person.active!==false).length);
        $("#adminStaffList").innerHTML=filtered.length?filtered.map(person=>{
          const assigned=adminClassesForStaff(person);
          const memberCount=assigned.reduce((sum,cls)=>sum+Number(cls.enrolled||0),0);
          const avatar=person.photo?`<img src="${escapeHtml(person.photo)}" alt="${escapeHtml(person.name)}">`:escapeHtml(person.initials||initials(person.name));
          return `<article class="admin-staff-card"><div class="admin-staff-card-top"><span class="admin-staff-avatar" aria-hidden="true">${avatar}</span><span class="admin-staff-card-heading"><strong>${escapeHtml(person.name)}</strong><small>${escapeHtml(person.specialty)}</small><small>${escapeHtml(person.email||"Email not provided")} · ${escapeHtml(person.phone||"Phone not provided")}</small></span><span class="admin-status-pill ${person.active===false?"inactive":""}">${escapeHtml(person.status||"Active")}</span></div><div class="admin-trainer-assignment"><span>${assigned.length} ${assigned.length===1?"class":"classes"}</span><span>${memberCount} assigned members</span></div><div class="admin-staff-card-footer"><button class="admin-row-action" type="button" data-admin-action="trainer-view" data-trainer-id="${escapeHtml(person.id)}">View</button><button class="admin-row-action" type="button" data-admin-action="trainer-edit" data-trainer-id="${escapeHtml(person.id)}">Edit</button><button class="admin-row-action danger" type="button" data-admin-action="trainer-delete" data-trainer-id="${escapeHtml(person.id)}">Delete</button></div></article>`;
        }).join(""):`<div class="admin-empty">${staff.length?"No trainers match your search.":"No trainer profiles found."}</div>`;
      }
      function adminClassesForStaff(person) {
        const staffIds=[person.id,person.trainerId].filter(Boolean).map(String);
        const staffName=String(person.name||"").trim().toLowerCase();
        const legacyNames=(person.legacyTrainerNames||[]).map(name=>String(name).trim().toLowerCase());
        return (sharedState.adminClasses||[]).filter(cls=>{
          const trainerId=String(cls.trainerId||cls.trainer_id||"");
          const trainerName=String(cls.trainer||cls.trainerName||"").trim().toLowerCase();
          return (trainerId&&staffIds.includes(trainerId))||(staffName&&trainerName===staffName)||legacyNames.includes(trainerName);
        });
      }
      function openAdminStaffDialog(staffId,trigger) {
        if(!state.authenticated||state.role!=="admin") return;
        const person=(sharedState.adminStaff||[]).find(item=>String(item.id)===String(staffId));
        if(!person) { $("#adminMessage").textContent="That trainer profile is no longer available."; return; }
        const classes=adminClassesForStaff(person);
        adminDialogTrigger=trigger||null;
        const classMarkup=classes.length?classes.map(cls=>`<div class="admin-staff-class-row"><span><strong>${escapeHtml(cls.name)}</strong><small>${escapeHtml(adminDate(cls.date))} · ${escapeHtml(formatClassTime(cls.time))}</small></span><span>${Number(cls.enrolled||0)} / ${Number(cls.capacity)} members · ${escapeHtml(cls.studio)}</span></div>`).join(""):'<div class="admin-empty">No classes are currently assigned.</div>';
        $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-staff-dialog" id="adminStaffDialog" role="dialog" aria-modal="true" aria-labelledby="adminStaffDialogTitle"><div class="admin-staff-dialog-heading"><div><p class="eyebrow">TRAINER PROFILE</p><h2 id="adminStaffDialogTitle">${escapeHtml(person.name)}</h2></div><button class="btn btn-quiet" type="button" data-admin-dialog-close id="adminStaffDialogClose" aria-label="Close trainer details">×</button></div><div class="admin-detail-grid"><div><span>Email</span><strong>${escapeHtml(person.email||"—")}</strong></div><div><span>Phone</span><strong>${escapeHtml(person.phone||"—")}</strong></div><div><span>Specialization</span><strong>${escapeHtml(person.specialty||"GymCare trainer")}</strong></div><div><span>Status</span><strong>${escapeHtml(person.status||"Active")}</strong></div><div><span>Assigned members</span><strong>${classes.reduce((sum,cls)=>sum+Number(cls.enrolled||0),0)}</strong></div></div><section class="admin-staff-class-list" aria-labelledby="adminStaffClassesTitle"><h3 id="adminStaffClassesTitle">Assigned classes</h3>${classMarkup}</section><div class="admin-dialog-actions"><button class="btn btn-outline" type="button" data-admin-dialog-close>Close</button><button class="btn btn-primary" type="button" data-admin-action="trainer-edit" data-trainer-id="${escapeHtml(person.id)}">Edit trainer</button></div></section></div>`;
        $("#adminStaffDialogClose").focus();
      }
      function openAdminTrainerDialog(trainerId="") {
        const existing=trainerId?(sharedState.adminStaff||[]).find(person=>person.id===trainerId):null;
        if(trainerId&&!existing) { $("#adminMessage").textContent="That trainer is no longer available."; return; }
        adminDialogTrigger=document.activeElement;
        $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminTrainerDialogTitle"><h2 id="adminTrainerDialogTitle">${existing?"Edit trainer":"Add trainer"}</h2><p>Keep trainer contact details and specialization current.</p><form id="adminTrainerForm" class="admin-dialog-form"><input type="hidden" name="id" value="${escapeHtml(existing?.id||"")}"><label class="admin-dialog-field full"><span>Full name</span><input name="name" required maxlength="70" value="${escapeHtml(existing?.name||"")}"></label><label class="admin-dialog-field full"><span>Email</span><input name="email" type="email" required value="${escapeHtml(existing?.email||"")}"></label><label class="admin-dialog-field"><span>Phone</span><input name="phone" type="tel" required maxlength="30" value="${escapeHtml(existing?.phone||"")}"></label><label class="admin-dialog-field"><span>Specialization</span><input name="specialty" required maxlength="70" value="${escapeHtml(existing?.specialty||"")}"></label><label class="admin-dialog-field full"><span>Trainer photo URL (optional)</span><input name="photo" type="url" value="${escapeHtml(existing?.photo||"")}" placeholder="https://example.com/photo.jpg"></label><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite"></div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn btn-primary" type="submit">${existing?"Save changes":"Add trainer"}</button></div></form></section></div>`;
        const form=$("#adminTrainerForm");
        form.addEventListener("submit",async event=>{
          event.preventDefault();
          const fields=new FormData(form),id=String(fields.get("id")||"");
          const body={
            name:String(fields.get("name")||"").trim(),email:String(fields.get("email")||"").trim(),
            phone:String(fields.get("phone")||"").trim(),specialty:String(fields.get("specialty")||"").trim(),
            photo:String(fields.get("photo")||"").trim()
          };
          if(!isValidEmail(body.email)) { $("#adminDialogMessage").textContent="Enter a valid trainer email address."; return; }
          const button=form.querySelector('button[type="submit"]');
          button.disabled=true;
          try {
            if(USE_MOCK_AUTH) {
              await apiRequest(id?`/admin/staff/${encodeURIComponent(id)}`:"/admin/staff",{method:id?"PATCH":"POST",body:JSON.stringify(body)});
            } else {
              const liveBody={
                full_name:body.name,
                specialty:body.specialty,
                bio:"",
                email:body.email,
                phone:body.phone,
                photo_url:body.photo||null,
                is_active:true
              };
              await apiRequest(id?`/trainers/${encodeURIComponent(id)}`:"/trainers",{method:id?"PUT":"POST",body:JSON.stringify(liveBody)});
            }
            closeAdminDialog();
            await loadAdminDashboard();
          } catch(error) {
            if(error.status===401) { logout(error.message); return; }
            $("#adminDialogMessage").textContent=error.message;
            button.disabled=false;
          }
        });
      }
      async function deleteAdminTrainer(trainerId) {
        const person=(sharedState.adminStaff||[]).find(item=>item.id===trainerId);
        if(!person||!window.confirm(`Delete trainer ${person.name}? Trainers with assigned classes must be reassigned first.`)) return;
        try {
          await apiRequest(USE_MOCK_AUTH
            ?`/admin/staff/${encodeURIComponent(trainerId)}`
            :`/trainers/${encodeURIComponent(trainerId)}`,{method:"DELETE"});
          await loadAdminDashboard();
        } catch(error) {
          if(error.status===401) { logout(error.message); return; }
          $("#adminMessage").textContent=error.message;
        }
      }
      function closeAdminDialog() {
        $("#adminDialogRoot").textContent="";
        document.body.classList.remove("admin-report-print-active");
        if(adminDialogTrigger?.isConnected) adminDialogTrigger.focus();
        adminDialogTrigger=null;
      }
      function renderAdminPlans() {
        const plans=sharedState.adminPlans||[];
        $("#adminPlansList").innerHTML=plans.length?plans.map(plan=>`<article class="admin-plan-card"><div class="admin-plan-card-top"><div class="admin-plan-card-heading"><h3>${escapeHtml(plan.name)}</h3><p class="admin-plan-period">${escapeHtml(plan.billingPeriod||"Monthly")}</p></div><strong class="admin-plan-price">${adminCurrency(plan.price)}</strong></div><p class="admin-plan-description">${escapeHtml(plan.description||"GymCare membership plan")}</p><div class="admin-plan-footer"><button class="admin-plan-toggle" type="button" role="switch" aria-checked="${String(Boolean(plan.active))}" aria-label="${plan.active?"Pause":"Activate"} ${escapeHtml(plan.name)}" data-admin-action="plan-toggle" data-plan-id="${escapeHtml(plan.id)}" data-plan-active="${String(!plan.active)}"><span class="admin-plan-switch" aria-hidden="true"></span><span>${plan.active?"Active":"Paused"}</span></button><button class="admin-plan-edit" type="button" data-admin-action="plan-edit" data-plan-id="${escapeHtml(plan.id)}">Edit Plan</button></div></article>`).join(""):'<div class="admin-empty">No membership plans found.</div>';
      }
      function filteredAdminPayments() {
        const query=$("#adminPaymentsSearch").value.trim().toLowerCase();
        const status=$("#adminPaymentStatusFilter").value;
        const method=$("#adminPaymentMethodFilter").value;
        return (sharedState.adminPayments||[]).filter(payment=>{
          const matches=`${payment.id} ${payment.memberName} ${payment.plan}`.toLowerCase().includes(query);
          return matches&&(status==="all"||String(payment.status).toLowerCase()===status)
            &&(method==="all"||payment.method===method);
        }).slice().sort((first,second)=>String(second.date).localeCompare(String(first.date)));
      }
      function renderAdminPayments() {
        const payments=filteredAdminPayments();
        $("#adminPaymentsList").innerHTML=payments.length?`<div class="admin-table-wrap"><table class="admin-table admin-payment-table"><thead><tr><th>Transaction ID</th><th>Member</th><th>Membership plan</th><th>Amount</th><th>Payment date</th><th>Method</th><th>Status</th><th>Actions</th></tr></thead><tbody>${payments.map(payment=>`<tr><td><strong>${escapeHtml(payment.id)}</strong></td><td>${escapeHtml(payment.memberName)}</td><td>${escapeHtml(payment.plan)}</td><td>${adminCurrency(payment.amount)}</td><td>${escapeHtml(adminDate(payment.date))}</td><td>${escapeHtml(payment.method)}</td><td><span class="admin-status-pill ${escapeHtml(String(payment.status).toLowerCase())}">${escapeHtml(payment.status)}</span></td><td class="admin-table-actions"><button class="admin-row-action" type="button" data-admin-action="payment-view" data-payment-id="${escapeHtml(payment.id)}">View details</button></td></tr>`).join("")}</tbody></table></div>`:'<div class="admin-empty">No matching payment records found.</div>';
      }
      function openAdminPaymentDetails(paymentId,trigger) {
        const payment=(sharedState.adminPayments||[]).find(item=>item.id===paymentId);
        if(!payment) { $("#adminMessage").textContent="That payment record is no longer available."; return; }
        adminDialogTrigger=trigger||null;
        $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPaymentDetailsTitle"><p class="eyebrow">PAYMENT DETAILS</p><h2 id="adminPaymentDetailsTitle">${escapeHtml(payment.id)}</h2><div class="admin-detail-grid"><div><span>Member</span><strong>${escapeHtml(payment.memberName)}</strong></div><div><span>Membership plan</span><strong>${escapeHtml(payment.plan)}</strong></div><div><span>Amount</span><strong>${adminCurrency(payment.amount)}</strong></div><div><span>Payment date</span><strong>${escapeHtml(adminDate(payment.date))}</strong></div><div><span>Payment method</span><strong>${escapeHtml(payment.method)}</strong></div><div><span>Payment status</span><strong>${escapeHtml(payment.status)}</strong></div></div><div class="admin-dialog-actions"><button class="btn btn-outline" type="button" data-admin-dialog-close>Close</button></div></section></div>`;
      }
      function openAdminPaymentDialog(trigger) {
        if(!state.authenticated||state.role!=="admin") return;
        const members=sharedState.adminMembers||[];
        const plans=[...new Set([
          ...members.map(member=>String(member.plan||"").trim()),
          ...(sharedState.adminPlans||[]).map(plan=>plan.active===false?"":String(plan.name||"").trim())
        ].filter(Boolean))];
        adminDialogTrigger=trigger||null;
        $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-payment-entry-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPaymentEntryTitle"><h2 id="adminPaymentEntryTitle">Record payment</h2><p>Enter the details from the payment received. This will not change the member's membership dates.</p><form id="adminPaymentForm" class="admin-dialog-form"><label class="admin-dialog-field full"><span>Member</span><select name="memberId" required ${members.length?"":"disabled"}>${members.map(member=>`<option value="${escapeHtml(member.id)}">${escapeHtml(member.name)} · ${escapeHtml(member.plan||"No plan")}</option>`).join("")}</select></label><label class="admin-dialog-field"><span>Membership plan</span><select name="plan" required ${plans.length?"":"disabled"}>${plans.map(plan=>`<option value="${escapeHtml(plan)}">${escapeHtml(plan)}</option>`).join("")}</select></label><label class="admin-dialog-field"><span>Amount (USD)</span><input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label><label class="admin-dialog-field"><span>Payment date</span><input name="date" type="date" required value="${dateKey(today)}"></label><label class="admin-dialog-field"><span>Payment method</span><select name="method" required><option>KHQR</option><option>Cash</option><option>Card</option><option>Bank transfer</option></select></label><label class="admin-dialog-field"><span>Status</span><select name="status" required><option>Paid</option><option>Pending</option><option>Failed</option></select></label><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite">${members.length?"":"Add a member before recording a payment."}</div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn btn-primary" type="submit" ${members.length&&plans.length?"":"disabled"}>Save payment</button></div></form></section></div>`;
        const form=$("#adminPaymentForm");
        form.addEventListener("submit",saveAdminPayment);
        const firstField=form.elements.memberId;
        (firstField.disabled?form.querySelector('[data-admin-dialog-close]'):firstField).focus();
      }
      async function saveAdminPayment(event) {
        event.preventDefault();
        if(!state.authenticated||state.role!=="admin") return;
        const form=event.currentTarget,fields=new FormData(form);
        const body={
          memberId:String(fields.get("memberId")||""),
          plan:String(fields.get("plan")||""),
          amount:Number(fields.get("amount")),
          date:String(fields.get("date")||""),
          method:String(fields.get("method")||""),
          status:String(fields.get("status")||"")
        };
        if(!body.memberId||!body.plan||!Number.isFinite(body.amount)||body.amount<=0
          ||Number.isNaN(new Date(`${body.date}T12:00:00`).getTime())) {
          $("#adminDialogMessage").textContent="Choose a member and plan, then enter a valid amount and date.";
          return;
        }
        const button=form.querySelector('button[type="submit"]');
        button.disabled=true;
        try {
          if(USE_MOCK_AUTH) {
            await apiRequest("/admin/payments",{method:"POST",body:JSON.stringify(body)});
          } else {
            const plan=adminPlanByName(body.plan);
            if(!plan) throw new Error("Choose a membership plan available on the server.");
            if(Math.round((body.amount-Number(plan.price))*100)!==0) {
              throw new Error(`The backend charges the selected plan price (${adminCurrency(plan.price)}).`);
            }
            const paidAt=body.status==="Paid"
              ?new Date(`${body.date}T12:00:00`).toISOString()
              :undefined;
            await apiRequest("/payments",{
              method:"POST",
              body:JSON.stringify({
                user_id:Number(body.memberId),
                plan_id:Number(plan.id),
                payment_method:backendPaymentMethod(body.method),
                status:body.status.toLowerCase(),
                ...(paidAt?{paid_at:paidAt}:{})
              })
            });
          }
          closeAdminDialog();
          await loadAdminDashboard();
          $("#adminMessage").textContent="Payment record saved.";
        } catch(error) {
          if(error.status===401) { logout(error.message); return; }
          $("#adminDialogMessage").textContent=error.message;
        } finally {
          if(button.isConnected) button.disabled=false;
        }
      }
      function exportAdminPayments() {
        const records=filteredAdminPayments();
        const fields=["Transaction ID","Member Name","Membership Plan","Amount","Payment Date","Payment Method","Payment Status"];
        const csvValue=value=>{
          let text=String(value??"");
          if(/^[=+\-@]/.test(text)) text=`'${text}`;
          return `"${text.replace(/"/g,'""')}"`;
        };
        const rows=records.map(payment=>[payment.id,payment.memberName,payment.plan,payment.amount,payment.date,payment.method,payment.status]);
        const csv=[fields,...rows].map(row=>row.map(csvValue).join(",")).join("\r\n");
        const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
        const link=document.createElement("a");
        link.href=url;
        link.download=`gymcare-payments-${dateKey(today)}.csv`;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast(`${records.length} payment records exported.`);
      }
      function renderAdminProfile() {
        if(!sharedState.adminProfile) sharedState.adminProfile={
          name:currentUser?.name||"GymCare Admin",email:currentUser?.email||"",phone:"",photo:""
        };
        const profile=sharedState.adminProfile;
        $("#adminProfileName").value=profile.name||"";
        $("#adminProfileEmail").value=profile.email||"";
        $("#adminProfilePhone").value=profile.phone||"";
        $("#adminProfileAvatar").innerHTML=profile.photo?`<img src="${escapeHtml(profile.photo)}" alt="">`:escapeHtml(initials(profile.name));
        $("#adminUserName").textContent=profile.name||"GymCare Admin";
        $("#adminUserRole").textContent="Administrator";
        $("#adminThemeSelect").value=sharedState.adminSettings.theme;
        sharedState.adminSettings.language=getLanguage();
        $("#adminLanguageSelect").value=getLanguage();
        $("#adminView").dataset.theme=sharedState.adminSettings.theme;
      }
      function renderAdminDashboard() {
        renderAdminKpis();
        renderAdminMonthlyRevenue();
        renderAdminRecentMembers();
        renderAdminRecentPayments();
        renderAdminDonut();
        const todayClasses=(sharedState.adminClasses||[]).filter(cls=>!cls.date||cls.date===dateKey(today)).slice().sort((first,second)=>timeMinutes(first.time)-timeMinutes(second.time));
        $("#adminTodayEvents").innerHTML=renderAdminEventRows(todayClasses);
        $("#adminDashboardSubscriptions").innerHTML=subscriptionRows($("#adminSubscriptionSearch").value,true);
        renderAdminClassTable();
        renderAdminMembershipKpis();
        renderAdminSubscriptions();
        renderAdminClientTable();
        renderAdminStaff();
        renderAdminPlans();
        renderAdminPayments();
        renderAdminProfile();
        if(sharedState.adminReport) renderAdminTrend("#adminTrendChart",sharedState.adminReport);
      }
      function showAdminSection(section) {
        if(!state.authenticated||state.role!=="admin") return;
        const sections=["dashboard","classes","subscriptions","clients","staff","plans","payments","reports","profile","settings"];
        if(!sections.includes(section)) return;
        activeAdminSection=section;
        sections.forEach(name=>{
          $(`#admin${name[0].toUpperCase()+name.slice(1)}Section`).classList.toggle("hidden",name!==section);
        });
        $$("[data-admin-section]").forEach(button=>{
          const active=button.dataset.adminSection===section;
          button.classList.toggle("active",active);
          if(button.classList.contains("admin-nav-item")) button.setAttribute("aria-current",active?"page":"false");
        });
        const breadcrumbs={
          dashboard:"GymCare Admin / Overview",
          classes:"GymCare Admin / Class Schedule",
          subscriptions:"GymCare Admin / Subscriptions",
          clients:"GymCare Admin / Clients",
          staff:"GymCare Admin / Trainer Directory",
          plans:"GymCare Admin / Membership Catalog",
          payments:"GymCare Admin / Payment Management",
          reports:"GymCare Admin / Performance & Attendance",
          profile:"GymCare Admin / Account Profile",
          settings:"GymCare Admin / Settings"
        };
        $("#adminView").classList.toggle("admin-reports-layout",section==="reports");
        $("#adminBreadcrumb").textContent=breadcrumbs[section];
        const titles={staff:"Trainers",subscriptions:"Memberships",payments:"Payments",profile:"Profile",settings:"Settings"};
        $("#adminSectionTitle").textContent=titles[section]||section[0].toUpperCase()+section.slice(1);
        if(section==="reports") void loadAdminReports();
      }
      async function loadAdminTrend(range=selectedAdminRange) {
        selectedAdminRange=range;
        $("#adminChartRange").value=range;
        const rows=sharedState.adminDashboard?.revenue_by_month;
        if(!Array.isArray(rows)) {
          $("#adminTrendChart").textContent="Revenue trend data is unavailable.";
          return;
        }
        const report={
          labels:rows.map(item=>String(item.month||"")),
          revenue:rows.map(item=>Number(item.revenue||0)),
          bookings:rows.map(item=>Number(item.bookings||0))
        };
        sharedState.adminReport=report;
        renderAdminTrend("#adminTrendChart",report);
      }
      async function loadAdminReports(period=selectedReportPeriod) {
        selectedReportPeriod=["today","1m","3m"].includes(period)?period:"1m";
        currentAdminReportModel=null;
        $("#adminReportRange").value=selectedReportPeriod;
        $("#adminReportKpis").innerHTML='<p class="admin-report-loading">Loading report data…</p>';
        ["adminRevenueChart","adminRevenueByPlan","adminMembershipOverview","adminAttendanceChart","adminRenewalChart","adminReportInsights","adminReportTableWrap"].forEach(id=>{const node=$("#"+id);if(node)node.innerHTML='<p class="admin-report-loading">Loading…</p>';});
        try {
          const report={};
          if(!state.authenticated||state.role!=="admin") return;
          currentAdminReportModel=renderAdminReportPage({document,period:selectedReportPeriod,members:sharedState.adminMembers||[],payments:sharedState.adminPayments||[],report:report||{},isDemo:USE_MOCK_AUTH,adminCurrency,formatNumber,formatDate,escapeHtml});
          if(!USE_MOCK_AUTH) $("#adminReportSourceNotice").textContent="Revenue and membership summaries use loaded API data. Attendance analytics are not provided by the current backend.";
        } catch(error) {
          if(error.status===401){logout(error.message);return;}
          currentAdminReportModel=renderAdminReportPage({document,period:selectedReportPeriod,members:sharedState.adminMembers||[],payments:sharedState.adminPayments||[],report:{},isDemo:USE_MOCK_AUTH,adminCurrency,formatNumber,formatDate,escapeHtml});
          $("#adminReportSourceNotice").textContent=`Payment and membership totals use loaded API records. Attendance and renewal details could not be loaded: ${error.message}`;
        }
      }
      function syncAdminMemberStateFromStorage() {
        let serialized;
        try {
          serialized=localStorage.getItem(STORAGE_KEY);
        } catch(error) {
          console.error("GymCare could not read shared member state.",error);
          throw new Error("Could not read the shared member state.");
        }
        if(!serialized) throw new Error("Shared member state is unavailable.");
        let saved;
        try {
          saved=JSON.parse(serialized);
        } catch(error) {
          console.error("GymCare shared member state is invalid.",error);
          throw new Error("Shared member state is invalid.");
        }
        if(!saved||typeof saved!=="object"||Array.isArray(saved)) throw new Error("Shared member state has an invalid format.");
        if(saved.member!==undefined&&(!saved.member||typeof saved.member!=="object"||Array.isArray(saved.member))) {
          throw new Error("Shared member profile has an invalid format.");
        }
        if(saved.bookings!==undefined&&!Array.isArray(saved.bookings)) throw new Error("Shared member bookings have an invalid format.");
        if(saved.adminWorkspace!==undefined) restoreAdminWorkspace(saved.adminWorkspace);
        if(saved.member) {
          const member={...state.member};
          for(const key of ["name","email","phone","birthday","avatar"]) {
            if(typeof saved.member[key]==="string") member[key]=saved.member[key];
          }
          state.member=member;
        }
        if(typeof saved.expiry==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(saved.expiry)) state.expiry=saved.expiry;
        if(typeof saved.membershipStatus==="string") state.membershipStatus=saved.membershipStatus;
        state.bookings=(saved.bookings||[]).map(booking=>{
          if(!booking||typeof booking!=="object"||Array.isArray(booking)) throw new Error("Shared member bookings contain an invalid record.");
          const classId=String(booking.classId||""), date=String(booking.date||"");
          return {
            ...booking,id:String(booking.id||`member-booking:${classId}:${date}`),
            classId,memberId:String(booking.memberId||"current-member"),
            memberName:String(booking.memberName||state.member.name||"GymCare Member"),
            date,status:booking.status==="checked-in"?"checked-in":"booked"
          };
        });
        const memberRecord=(sharedState.adminMembers||[]).find(member=>member.id==="current-member"||member.email===state.member.email);
        if(memberRecord) Object.assign(memberRecord,{
          name:state.member.name,email:state.member.email,status:state.membershipStatus,
          expires:state.expiry
        });
      }
      function restoreAdminWorkspace(workspace) {
        if(workspace===null||workspace===undefined) return;
        if(!workspace||typeof workspace!=="object"||Array.isArray(workspace)) {
          throw new Error("Shared admin workspace has an invalid format.");
        }
        const classes=workspace.classes===undefined?[]:normalizeAdminClasses({classes:workspace.classes});
        const staff=workspace.staff===undefined?[]:normalizeAdminStaff({staff:workspace.staff});
        const plans=workspace.plans===undefined?null:normalizeAdminPlans({plans:workspace.plans});
        const members=workspace.members===undefined?null:normalizeAdminMembers({members:workspace.members});
        const payments=workspace.payments===undefined?null:normalizeAdminPayments({payments:workspace.payments});
        sharedState.adminClasses=classes;
        sharedState.adminStaff=staff;
        sharedState.adminPlans=plans;
        sharedState.adminMembers=members;
        sharedState.adminPayments=payments;
        sharedState.adminProfile=workspace.profile&&typeof workspace.profile==="object"?{...workspace.profile}:null;
        sharedState.adminSettings={
          theme:workspace.settings?.theme==="dark"?"dark":"light",
          language:getLanguage()
        };
        state.adminWorkspace={...workspace,classes,staff,...(plans===null?{}:{plans})};
      }
      function persistAdminWorkspace() {
        state.adminWorkspace={
          classes:(sharedState.adminClasses||[]).map(cls=>({
            id:String(cls.id||""),name:String(cls.name||""),trainer:String(cls.trainer||""),
            trainerId:String(cls.trainerId||""),date:String(cls.date||""),time:String(cls.time||""),
            studio:String(cls.studio||""),capacity:Number(cls.capacity||0),enrolled:Number(cls.enrolled||0),
            description:String(cls.description||""),type:String(cls.type||"strength"),
            status:String(cls.status||"Scheduled")
          })),
          staff:(sharedState.adminStaff||[]).map(person=>({
            id:String(person.id||""),trainerId:String(person.trainerId||person.id||""),
            name:String(person.name||"Trainer profile"),specialty:String(person.specialty||"GymCare trainer"),
            email:String(person.email||""),phone:String(person.phone||""),photo:String(person.photo||""),
            initials:String(person.initials||initials(person.name||"Trainer profile")),
            legacyTrainerNames:Array.isArray(person.legacyTrainerNames)?person.legacyTrainerNames.map(name=>String(name)).filter(Boolean):[],
            active:person.active!==false,status:String(person.status||"Active")
          })),
          plans:(sharedState.adminPlans||[]).map(plan=>({
            id:String(plan.id||""),name:String(plan.name||""),price:Number(plan.price||0),
            billingPeriod:String(plan.billingPeriod||"month"),durationDays:Number(plan.durationDays||0),
            durationMonths:Number(plan.durationMonths||0),description:String(plan.description||""),
            active:plan.active!==false,subscribers:Number(plan.subscribers||0)
          })),
          members:(sharedState.adminMembers||[]).map(member=>({
            id:String(member.id||""),memberId:String(member.memberId||member.id||""),
            name:String(member.name||""),email:String(member.email||""),phone:String(member.phone||""),
            plan:String(member.plan||""),startDate:String(member.startDate||""),registeredAt:String(member.registeredAt||member.startDate||""),
            expires:String(member.expires||""),status:String(member.status||"active")
          })),
          payments:(sharedState.adminPayments||[]).map(payment=>({
            id:String(payment.id||""),memberId:String(payment.memberId||""),
            memberName:String(payment.memberName||""),plan:String(payment.plan||""),
            amount:Number(payment.amount||0),date:String(payment.date||""),
            method:String(payment.method||""),status:String(payment.status||"")
          })),
          profile:sharedState.adminProfile?{...sharedState.adminProfile}:null,
          settings:{...sharedState.adminSettings,language:getLanguage()}
        };
        persist();
      }
      async function loadAdminDashboard() {
        if(!state.authenticated||state.role!=="admin") return false;
        $("#adminMessage").textContent="Loading dashboard…";
        try {
          const [dashboard,classes,plans,users,subscriptions,staff,payments]=await Promise.all(USE_MOCK_AUTH
            ?[
              apiRequest("/admin/dashboard"),apiRequest("/admin/classes"),apiRequest("/admin/plans"),
              apiRequest("/admin/members"),Promise.resolve([]),apiRequest("/admin/staff"),apiRequest("/admin/payments")
            ]
            :[
              apiRequest("/admin/dashboard"),
              loadAllAdminPages("/classes?upcoming=false&page_size=100","classes"),
              apiRequest("/memberships/plans/all"),
              loadAllAdminPages("/members?role=member&page_size=100","members"),
              loadAllAdminPages("/memberships/subscriptions?page_size=100","subscriptions"),
              apiRequest("/trainers/all"),
              loadAllAdminPages("/payments?page_size=100","payments")
            ]);
          if(!state.authenticated||state.role!=="admin") return false;
          sharedState.adminDashboard=dashboard;
          sharedState.adminClasses=normalizeAdminClasses(classes);
          sharedState.adminPlans=normalizeAdminPlans(plans);
          sharedState.adminMembers=USE_MOCK_AUTH
            ?normalizeAdminMembers(users)
            :normalizeLiveAdminMembers(users,subscriptions);
          const currentMember=sharedState.adminMembers.find(member=>member.id==="current-member"||member.email===state.member.email);
          if(currentMember) Object.assign(currentMember,{name:state.member.name,email:state.member.email,status:state.membershipStatus,expires:state.expiry});
          sharedState.adminStaff=normalizeAdminStaff(staff);
          sharedState.adminPayments=normalizeAdminPayments(payments,sharedState.adminMembers,sharedState.adminPlans);
          if(!sharedState.adminProfile) sharedState.adminProfile={
            name:currentUser.name||"GymCare Admin",email:currentUser.email||"",phone:"+855 12 000 000",photo:""
          };
          persistAdminWorkspace();
          $("#adminMessage").textContent="";
          renderAdminDashboard();
          await loadAdminTrend(selectedAdminRange);
          showAdminSection(activeAdminSection);
          return true;
        } catch(error) {
          if(error.status===401) { logout(error.message); return false; }
          $("#adminMessage").textContent=error.message;
          return false;
        }
      }
      async function refreshAdminWorkspace(button) {
        if(!state.authenticated||state.role!=="admin") return;
        const label=$("#adminRefreshLabel");
        if(adminRefreshTimer) clearTimeout(adminRefreshTimer);
        button.disabled=true;
        button.setAttribute("aria-busy","true");
        button.classList.remove("is-refreshed","is-refresh-error");
        button.classList.add("is-refreshing");
        label.textContent="Refreshing…";
        try {
          let stateSyncError=null;
          try {
            syncAdminMemberStateFromStorage();
          } catch(error) {
            stateSyncError=error;
          }
          const refreshed=await loadAdminDashboard();
          if(!state.authenticated||state.role!=="admin") return;
          button.classList.remove("is-refreshing");
          if(refreshed&&stateSyncError) {
            button.classList.add("is-refresh-error");
            label.textContent="Partial";
            $("#adminMessage").textContent=`${stateSyncError.message} Trainer profiles were refreshed.`;
          } else {
            button.classList.add(refreshed?"is-refreshed":"is-refresh-error");
            label.textContent=refreshed?"Updated":"Try again";
          }
        } catch(error) {
          $("#adminMessage").textContent=error.message;
          button.classList.remove("is-refreshing");
          button.classList.add("is-refresh-error");
          label.textContent="Try again";
        } finally {
          button.disabled=false;
          button.setAttribute("aria-busy","false");
          if(state.authenticated&&state.role==="admin") {
            adminRefreshTimer=window.setTimeout(()=>{
              if(!button.isConnected) return;
              button.classList.remove("is-refreshed","is-refresh-error");
              label.textContent="Refresh";
            },1700);
          }
        }
      }
      function adminScheduleTimestamp(dateValue,timeValue) {
        const match=String(timeValue||"").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if(!match) throw new Error("Enter the class time as h:mm AM/PM.");
        const [year,month,day]=String(dateValue).split("-").map(Number);
        let hour=Number(match[1])%12;
        if(match[3].toUpperCase()==="PM") hour+=12;
        const date=new Date(year,month-1,day,hour,Number(match[2]));
        if(Number.isNaN(date.getTime())) throw new Error("Enter a valid class date and time.");
        return date.toISOString();
      }
      function openAdminClassDialog(classId="") {
        if(!state.authenticated||state.role!=="admin") return;
        const existing=(sharedState.adminClasses||[]).find(cls=>cls.id===classId);
        if(classId&&!existing) { $("#adminMessage").textContent="That class is no longer available."; return; }
        adminDialogTrigger=document.activeElement;
        const staff=sharedState.adminStaff||[];
        const trainerOptions=staff.flatMap(person=>{
          const options=[`<option value="${escapeHtml(person.name)}"${existing?.trainer===person.name?" selected":""}>${escapeHtml(person.name)}</option>`];
          for(const legacyName of person.legacyTrainerNames||[]) {
            options.push(`<option value="${escapeHtml(legacyName)}"${existing?.trainer===legacyName?" selected":""}>${escapeHtml(legacyName)}</option>`);
          }
          return options;
        }).join("");
        const root=$("#adminDialogRoot");
        const categories=["strength","hiit","yoga","cycling","mobility"];
        root.innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-wide-dialog" role="dialog" aria-modal="true" aria-labelledby="adminClassDialogTitle"><h2 id="adminClassDialogTitle">${existing?"Edit class":"Add class"}</h2><p>Set the schedule details and trainer assignment.</p><form id="adminClassForm" class="admin-dialog-form"><input type="hidden" name="id" value="${escapeHtml(existing?.id||"")}"><label class="admin-dialog-field full"><span>Class name</span><input name="name" required maxlength="70" value="${escapeHtml(existing?.name||"")}"></label><label class="admin-dialog-field"><span>Trainer</span><select name="trainer" required>${trainerOptions}</select></label><label class="admin-dialog-field"><span>Category</span><select name="category" required>${categories.map(category=>`<option value="${category}"${(existing?.type||"strength")===category?" selected":""}>${category[0].toUpperCase()+category.slice(1)}</option>`).join("")}</select></label><label class="admin-dialog-field"><span>Date</span><input name="date" type="date" required value="${escapeHtml(existing?.date||dateKey(today))}"></label><label class="admin-dialog-field"><span>Time</span><input name="time" required maxlength="30" value="${escapeHtml(existing?.time||"")}"></label><label class="admin-dialog-field"><span>Duration (minutes)</span><input name="durationMinutes" type="number" min="1" max="480" step="1" required value="${escapeHtml(existing?.durationMinutes||60)}"></label><label class="admin-dialog-field"><span>Studio</span><input name="studio" required maxlength="40" value="${escapeHtml(existing?.studio||"Main Gym")}"></label><label class="admin-dialog-field"><span>Maximum capacity</span><input name="capacity" type="number" min="${existing?.enrolled||0}" step="1" required value="${escapeHtml(existing?.capacity||18)}"></label><label class="admin-dialog-field"><span>Enrolled members</span><input name="enrolled" type="number" min="0" step="1" ${USE_MOCK_AUTH?"":"disabled"} required value="${escapeHtml(existing?.enrolled||0)}"></label><label class="admin-dialog-field full"><span>Description</span><textarea name="description" rows="3" maxlength="2000">${escapeHtml(existing?.description||"")}</textarea></label><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite"></div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn btn-primary" type="submit">${existing?"Save changes":"Add class"}</button></div></form></section></div>`;
        const form=$("#adminClassForm");
        form.addEventListener("submit",async event=>{
          event.preventDefault();
          if(!state.authenticated||state.role!=="admin") return;
          const fields=new FormData(form), id=String(fields.get("id")||"");
          const body={name:String(fields.get("name")||"").trim(),trainer:String(fields.get("trainer")||""),date:String(fields.get("date")||""),time:String(fields.get("time")||"").trim(),studio:String(fields.get("studio")||"").trim(),capacity:Number(fields.get("capacity")),enrolled:Number(fields.get("enrolled")||existing?.enrolled||0),description:String(fields.get("description")||"").trim(),type:String(fields.get("category")||existing?.type||"strength"),durationMinutes:Number(fields.get("durationMinutes")||existing?.durationMinutes||60)};
          const button=form.querySelector('button[type="submit"]');
          button.disabled=true;
          try {
            if(USE_MOCK_AUTH) {
              await apiRequest(id?`/admin/classes/${encodeURIComponent(id)}`:"/admin/classes",{method:id?"PATCH":"POST",body:JSON.stringify(body)});
            } else {
              const trainer=staff.find(person=>person.name===body.trainer||(person.legacyTrainerNames||[]).includes(body.trainer));
              if(!trainer||!Number.isInteger(Number(trainer.trainerId||trainer.id))) throw new Error("Choose an available trainer.");
              const liveBody={
                title:body.name,
                category:body.type,
                trainer_id:Number(trainer.trainerId||trainer.id),
                schedule_time:adminScheduleTimestamp(body.date,body.time),
                duration_minutes:body.durationMinutes,
                studio:body.studio,
                description:body.description,
                capacity:body.capacity
              };
              await apiRequest(id?`/classes/${encodeURIComponent(id)}`:"/classes",{method:id?"PUT":"POST",body:JSON.stringify(liveBody)});
            }
            closeAdminDialog();
            await loadAdminDashboard();
          } catch(error) {
            if(error.status===401) { logout(error.message); return; }
            $("#adminDialogMessage").textContent=error.message;
            button.disabled=false;
          }
        });
      }
      async function deleteAdminClass(classId) {
        if(!state.authenticated||state.role!=="admin") return;
        const cls=(sharedState.adminClasses||[]).find(item=>item.id===classId);
        if(!cls||!window.confirm(`Delete ${cls.name} from the schedule?`)) return;
        try {
          await apiRequest(USE_MOCK_AUTH
            ?`/admin/classes/${encodeURIComponent(classId)}`
            :`/classes/${encodeURIComponent(classId)}`,{method:"DELETE"});
          await loadAdminDashboard();
        } catch(error) {
          if(error.status===401) { logout(error.message); return; }
          $("#adminMessage").textContent=error.message;
        }
      }
        function openAdminClassDetails(classId,trigger) {
          const cls=(sharedState.adminClasses||[]).find(item=>item.id===classId);
          if(!cls) { $("#adminMessage").textContent="That class is no longer available."; return; }
          adminDialogTrigger=trigger||null;
          $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminClassDetailsTitle"><div class="admin-staff-dialog-heading"><div><p class="eyebrow">CLASS DETAILS</p><h2 id="adminClassDetailsTitle">${escapeHtml(cls.name)}</h2></div><button class="btn btn-quiet" type="button" data-admin-dialog-close aria-label="Close class details">×</button></div><p>${escapeHtml(cls.description||"No description added.")}</p><div class="admin-detail-grid"><div><span>Trainer</span><strong>${escapeHtml(cls.trainer)}</strong></div><div><span>Date &amp; time</span><strong>${escapeHtml(adminDate(cls.date))} · ${escapeHtml(formatClassTime(cls.time))}</strong></div><div><span>Studio</span><strong>${escapeHtml(cls.studio)}</strong></div><div><span>Capacity</span><strong>${Number(cls.enrolled||0)} of ${Number(cls.capacity)} members enrolled</strong></div><div><span>Status</span><strong>${escapeHtml(cls.status||"Scheduled")}</strong></div></div><div class="admin-dialog-actions"><button class="btn btn-outline" type="button" data-admin-dialog-close>Close</button><button class="btn btn-primary" type="button" data-admin-action="class-edit" data-class-id="${escapeHtml(cls.id)}">Edit class</button></div></section></div>`;
        }
        function membershipPlanOptions(selectedName="") {
          return (sharedState.adminPlans||[]).filter(plan=>plan.active!==false||plan.name===selectedName).map(plan=>`<option value="${escapeHtml(plan.name)}"${plan.name===selectedName?" selected":""}>${escapeHtml(plan.name)} · ${escapeHtml(plan.billingPeriod)} (${adminCurrency(plan.price)})</option>`).join("");
        }
        function backendPaymentMethod(method) {
          return {KHQR:"mobile_wallet",Card:"card",Cash:"cash","Bank transfer":"bank_transfer","Gym Desk":"cash"}[method]||"cash";
        }
        function openAdminMembershipDialog(memberId="") {
          const existing=memberId?(sharedState.adminMembers||[]).find(member=>member.id===memberId):null;
          if(memberId&&!existing) { $("#adminMessage").textContent="That membership is no longer available."; return; }
          adminDialogTrigger=document.activeElement;
          const startDate=existing?.startDate||dateKey(today);
          const selectedPlan=existing?.plan||"1 Month";
          const root=$("#adminDialogRoot");
          const passwordField=!USE_MOCK_AUTH&&!existing
            ?'<label class="admin-dialog-field full"><span>Initial password (minimum 8 characters)</span><input name="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></label>'
            :"";
          root.innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-wide-dialog" role="dialog" aria-modal="true" aria-labelledby="adminMembershipDialogTitle"><h2 id="adminMembershipDialogTitle">${existing?"Edit membership":"Add membership"}</h2><p>Membership status and remaining days are calculated from the expiry date.</p><form id="adminMembershipForm" class="admin-dialog-form"><input type="hidden" name="id" value="${escapeHtml(existing?.id||"")}"><label class="admin-dialog-field"><span>Member name</span><input name="name" required maxlength="70" value="${escapeHtml(existing?.name||"")}"></label><label class="admin-dialog-field"><span>Email</span><input name="email" type="email" required value="${escapeHtml(existing?.email||"")}"></label><label class="admin-dialog-field"><span>Phone</span><input name="phone" type="tel" maxlength="30" value="${escapeHtml(existing?.phone||"")}"></label>${passwordField}<label class="admin-dialog-field"><span>Membership plan</span><select name="plan" required>${membershipPlanOptions(selectedPlan)}</select></label><label class="admin-dialog-field"><span>Start date</span><input name="startDate" type="date" required value="${escapeHtml(startDate)}"></label><label class="admin-dialog-field"><span>Expiry date (calculated)</span><input name="expires" type="date" required readonly value="${escapeHtml(existing?.expires||membershipExpiryFromStart(startDate,selectedPlan))}"></label><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite"></div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn btn-primary" type="submit">${existing?"Save changes":"Add membership"}</button></div></form></section></div>`;
          const form=$("#adminMembershipForm");
          const updateExpiry=()=>{
            const fields=new FormData(form);
            form.elements.expires.value=membershipExpiryFromStart(String(fields.get("startDate")||""),String(fields.get("plan")||""));
          };
          form.elements.startDate.addEventListener("change",updateExpiry);
          form.elements.plan.addEventListener("change",updateExpiry);
          form.querySelector('input[name="name"]').focus();
          form.addEventListener("submit",async event=>{
            event.preventDefault();
            const fields=new FormData(form),id=String(fields.get("id")||"");
            const body={
              name:String(fields.get("name")||"").trim(),email:String(fields.get("email")||"").trim(),
              phone:String(fields.get("phone")||"").trim(),plan:String(fields.get("plan")||""),
              startDate:String(fields.get("startDate")||""),expires:String(fields.get("expires")||""),
              password:String(fields.get("password")||"")
            };
            const button=form.querySelector('button[type="submit"]');
            button.disabled=true;
            try {
              if(USE_MOCK_AUTH) {
                await apiRequest(id?`/admin/members/${encodeURIComponent(id)}`:"/admin/members",{method:id?"PATCH":"POST",body:JSON.stringify(body)});
              } else {
                const plan=adminPlanByName(body.plan);
                if(!plan||plan.active===false) throw new Error("Choose an active membership plan.");
                const subscriptionBody={
                  plan_id:Number(plan.id),
                  start_date:body.startDate,
                  end_date:body.expires
                };
                if(id) {
                  await apiRequest(`/members/${encodeURIComponent(id)}`,{
                    method:"PUT",
                    body:JSON.stringify({full_name:body.name,email:body.email,phone:body.phone||null})
                  });
                  if(existing.subscriptionId) {
                    await apiRequest(`/memberships/subscriptions/${encodeURIComponent(existing.subscriptionId)}`,{
                      method:"PUT",body:JSON.stringify(subscriptionBody)
                    });
                  } else {
                    await apiRequest("/memberships/subscriptions",{
                      method:"POST",body:JSON.stringify({...subscriptionBody,user_id:Number(id)})
                    });
                  }
                } else {
                  const created=await apiRequest("/members",{
                    method:"POST",
                    body:JSON.stringify({
                      full_name:body.name,email:body.email,password:body.password,
                      phone:body.phone||null,role:"member",status:"active"
                    })
                  });
                  try {
                    await apiRequest("/memberships/subscriptions",{
                      method:"POST",body:JSON.stringify({...subscriptionBody,user_id:created.id})
                    });
                  } catch(error) {
                    throw new Error(`Member account ${created.id} was created, but membership setup failed: ${error.message}`);
                  }
                }
              }
              closeAdminDialog();
              await loadAdminDashboard();
            } catch(error) {
              if(error.status===401) { logout(error.message); return; }
              $("#adminDialogMessage").textContent=error.message;
              button.disabled=false;
            }
          });
        }
        function openAdminMembershipDetails(memberId,trigger) {
          const member=(sharedState.adminMembers||[]).find(item=>item.id===memberId);
          if(!member) { $("#adminMessage").textContent="That membership is no longer available."; return; }
          const category=memberCategory(member),days=daysUntilExpiry(member);
          const payments=(sharedState.adminPayments||[]).filter(payment=>payment.memberId===member.id);
          adminDialogTrigger=trigger||null;
          const paymentMarkup=payments.length?payments.slice(0,5).map(payment=>`<div class="admin-staff-class-row"><span><strong>${escapeHtml(payment.id)}</strong><small>${escapeHtml(adminDate(payment.date))} · ${escapeHtml(payment.method)}</small></span><span>${adminCurrency(payment.amount)} · ${escapeHtml(payment.status)}</span></div>`).join(""):'<div class="admin-empty">No payment history for this member.</div>';
          $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-wide-dialog" role="dialog" aria-modal="true" aria-labelledby="adminMembershipDetailsTitle"><div class="admin-staff-dialog-heading"><div><p class="eyebrow">MEMBERSHIP DETAILS</p><h2 id="adminMembershipDetailsTitle">${escapeHtml(member.name)}</h2></div><button class="btn btn-quiet" type="button" data-admin-dialog-close aria-label="Close membership details">×</button></div><div class="admin-detail-grid"><div><span>Member ID</span><strong>${escapeHtml(member.memberId||member.id)}</strong></div><div><span>Email</span><strong>${escapeHtml(member.email)}</strong></div><div><span>Plan</span><strong>${escapeHtml(member.plan)}</strong></div><div><span>Start date</span><strong>${escapeHtml(adminDate(member.startDate))}</strong></div><div><span>Expiry date</span><strong>${escapeHtml(adminDate(member.expires))}</strong></div><div><span>Remaining days</span><strong>${Math.max(0,days??0)} days</strong></div><div><span>Status</span><strong><span class="admin-status-pill ${category}">${escapeHtml(membershipStatusLabel(category))}</span></strong></div></div><h3 class="admin-dialog-subheading">Recent payment history</h3><div class="admin-detail-history">${paymentMarkup}</div><div class="admin-dialog-actions"><button class="btn btn-outline" type="button" data-admin-dialog-close>Close</button><button class="btn btn-soft" type="button" data-admin-action="membership-payments" data-member-id="${escapeHtml(member.id)}">All payments</button><button class="btn btn-primary" type="button" data-admin-action="membership-edit" data-member-id="${escapeHtml(member.id)}">Edit membership</button></div></section></div>`;
        }
        function openAdminMemberPayments(memberId,trigger) {
          const member=(sharedState.adminMembers||[]).find(item=>item.id===memberId);
          if(!member) { $("#adminMessage").textContent="That membership is no longer available."; return; }
          const payments=(sharedState.adminPayments||[]).filter(payment=>payment.memberId===member.id);
          adminDialogTrigger=trigger||null;
          const rows=payments.length?payments.map(payment=>`<tr><td>${escapeHtml(payment.id)}</td><td>${escapeHtml(adminDate(payment.date))}</td><td>${escapeHtml(payment.plan)}</td><td>${escapeHtml(payment.method)}</td><td>${adminCurrency(payment.amount)}</td><td>${escapeHtml(payment.status)}</td></tr>`).join(""):'<tr><td colspan="6" class="table-empty">No payment history found.</td></tr>';
          $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-wide-dialog" role="dialog" aria-modal="true" aria-labelledby="adminMemberPaymentsTitle"><h2 id="adminMemberPaymentsTitle">Payment history · ${escapeHtml(member.name)}</h2><p>Transactions linked to ${escapeHtml(member.memberId||member.id)}.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Transaction</th><th>Date</th><th>Plan</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div><div class="admin-dialog-actions"><button class="btn btn-outline" type="button" data-admin-dialog-close>Close</button></div></section></div>`;
        }
        function renewalExpiry(member,plan) {
          const remaining=daysUntilExpiry(member);
          const baseDate=remaining!==null&&remaining>=0?member.expires:dateKey(today);
          if(Number(plan.durationDays)>0) {
            const next=new Date(`${baseDate}T12:00:00`);
            next.setDate(next.getDate()+Number(plan.durationDays));
            return dateKey(next);
          }
          const months=Number(plan.durationMonths)||({"1 Month":1,"3 Months":3,"1 Year":12}[plan.billingPeriod]||0);
          return months?extendMembership(baseDate,months,new Date(`${dateKey(today)}T12:00:00`)):"";
        }
        function openAdminMembershipRenewal(memberId,trigger) {
          const member=(sharedState.adminMembers||[]).find(item=>item.id===memberId);
          if(!member) { $("#adminMessage").textContent="That membership is no longer available."; return; }
          const activePlans=(sharedState.adminPlans||[]).filter(plan=>plan.active!==false);
          if(!activePlans.length) { $("#adminMessage").textContent="Activate a membership plan before processing renewals."; return; }
          adminDialogTrigger=trigger||null;
          const selected=adminPlanByName(member.plan)?.active!==false?member.plan:activePlans[0].name;
          $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminRenewalTitle"><h2 id="adminRenewalTitle">Renew membership</h2><p>${escapeHtml(member.name)} · ${escapeHtml(member.memberId||member.id)}</p><form id="adminRenewalForm" class="admin-dialog-form"><label class="admin-dialog-field full"><span>Renewal plan</span><select name="plan" required>${activePlans.map(plan=>`<option value="${escapeHtml(plan.name)}"${plan.name===selected?" selected":""}>${escapeHtml(plan.name)} · ${adminCurrency(plan.price)}</option>`).join("")}</select></label><label class="admin-dialog-field full"><span>Payment method</span><select name="method"><option>KHQR</option><option>Card</option><option>Cash</option><option>Gym Desk</option></select></label><div class="admin-renewal-preview full" id="adminRenewalPreview"></div><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite"></div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn btn-primary" type="submit">Confirm renewal</button></div></form></section></div>`;
          const form=$("#adminRenewalForm"),preview=$("#adminRenewalPreview");
          const renderPreview=()=>{
            const selectedPlan=activePlans.find(plan=>plan.name===form.elements.plan.value);
            const expiry=selectedPlan?renewalExpiry(member,selectedPlan):"";
            preview.textContent=selectedPlan?`New expiry: ${adminDate(expiry)} · ${adminCurrency(selectedPlan.price)}`:"Choose a plan.";
          };
          form.elements.plan.addEventListener("change",renderPreview);
          renderPreview();
          form.addEventListener("submit",async event=>{
            event.preventDefault();
            const plan=activePlans.find(item=>item.name===form.elements.plan.value);
            if(!plan) { $("#adminDialogMessage").textContent="Choose an active membership plan."; return; }
            const body={plan:plan.name,amount:plan.price,method:form.elements.method.value,expires:renewalExpiry(member,plan)};
            const button=form.querySelector('button[type="submit"]');
            button.disabled=true;
            try {
              if(USE_MOCK_AUTH) {
                await apiRequest(`/admin/members/${encodeURIComponent(member.id)}/renew`,{method:"POST",body:JSON.stringify(body)});
              } else {
                const livePlan=adminPlanByName(plan.name);
                if(!livePlan) throw new Error("The selected plan is no longer available.");
                await apiRequest("/payments",{
                  method:"POST",
                  body:JSON.stringify({
                    user_id:Number(member.id),
                    plan_id:Number(livePlan.id),
                    payment_method:backendPaymentMethod(body.method),
                    status:"paid"
                  })
                });
              }
              closeAdminDialog();
              await loadAdminDashboard();
            } catch(error) {
              if(error.status===401) { logout(error.message); return; }
              $("#adminDialogMessage").textContent=error.message;
              button.disabled=false;
            }
          });
        }
        async function deleteAdminMembership(memberId) {
          const member=(sharedState.adminMembers||[]).find(item=>item.id===memberId);
          if(!member||!window.confirm(`Cancel the active membership for ${member.name}? Payment records will be kept.`)) return;
          try {
            if(USE_MOCK_AUTH) {
              await apiRequest(`/admin/members/${encodeURIComponent(memberId)}`,{method:"DELETE"});
            } else {
              const subscriptionIds=member.subscriptionIds||[];
              if(!subscriptionIds.length) throw new Error("This member has no active membership to cancel.");
              for(const subscriptionId of subscriptionIds) {
                await apiRequest(`/memberships/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,{method:"POST"});
              }
            }
            await loadAdminDashboard();
          } catch(error) {
            if(error.status===401) { logout(error.message); return; }
            $("#adminMessage").textContent=error.message;
          }
        }
      function openAdminPlanDialog(planId="",trigger) {
        if(!state.authenticated||state.role!=="admin") return;
        const existing=planId?(sharedState.adminPlans||[]).find(plan=>String(plan.id)===String(planId)):null;
        if(planId&&!existing) { $("#adminMessage").textContent="That membership plan is no longer available."; return; }
        adminDialogTrigger=trigger||null;
        const isEdit=Boolean(existing);
        const durationOptions=["Daily","1 Month","3 Months","1 Year"].map(period=>`<option value="${period}"${(existing?.billingPeriod||"1 Month")===period?" selected":""}>${period}</option>`).join("");
        $("#adminDialogRoot").innerHTML=`<div class="admin-dialog-backdrop" data-admin-dialog-close><section class="admin-dialog admin-plan-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPlanDialogTitle"><h2 id="adminPlanDialogTitle">${isEdit?"Edit membership plan":"Add membership plan"}</h2><p>Configure the plan details and pricing.</p><form id="adminPlanForm" class="admin-dialog-form admin-plan-dialog-form"><input type="hidden" name="id" value="${escapeHtml(existing?.id||"")}"><label class="admin-dialog-field full"><span>Plan name</span><input id="adminPlanName" name="name" required maxlength="48" value="${escapeHtml(existing?.name||"")}" placeholder="Plan name"></label><label class="admin-dialog-field"><span>Duration</span><select id="adminPlanBillingPeriod" name="billingPeriod" required>${durationOptions}</select></label><label class="admin-dialog-field"><span>Price (USD)</span><input id="adminPlanPrice" name="price" type="number" min="0" step="0.01" required value="${existing?escapeHtml(existing.price):""}" placeholder="0.00"></label><label class="admin-dialog-field full"><span>Short description</span><textarea id="adminPlanDescription" name="description" rows="3" required maxlength="180" placeholder="Describe the membership benefits">${escapeHtml(existing?.description||"")}</textarea></label><div id="adminDialogMessage" class="admin-message full" role="status" aria-live="polite"></div><div class="admin-dialog-actions full"><button class="btn btn-outline" type="button" data-admin-dialog-close>Cancel</button><button class="btn admin-plan-add-button" type="submit">${isEdit?"Save changes":"Add Plan"}</button></div></form></section></div>`;
        const form=$("#adminPlanForm");
        form.addEventListener("submit",saveAdminPlan);
        $("#adminPlanName").focus();
      }
      async function saveAdminPlan(event) {
        event.preventDefault();
        if(!state.authenticated||state.role!=="admin") return;
        const form=event.currentTarget, fields=new FormData(form);
        const id=String(fields.get("id")||"");
        const body={
          name:String(fields.get("name")||"").trim(),
          billingPeriod:String(fields.get("billingPeriod")||"").trim(),
          price:Number(fields.get("price")),
          description:String(fields.get("description")||"").trim()
        };
        if(!body.name||!body.billingPeriod||!body.description||!Number.isFinite(body.price)||body.price<0) {
          $("#adminDialogMessage").textContent="Enter a plan name, billing period, valid price and description.";
          return;
        }
        const button=form.querySelector('button[type="submit"]');
        button.disabled=true;
        try {
          if(USE_MOCK_AUTH) {
            await apiRequest(id?`/admin/plans/${encodeURIComponent(id)}`:"/admin/plans",{method:id?"PATCH":"POST",body:JSON.stringify(body)});
          } else {
            const durationDays={"Daily":1,"1 Month":30,"3 Months":90,"1 Year":365}[body.billingPeriod];
            if(!durationDays) throw new Error("Choose a supported membership duration.");
            const existing=(sharedState.adminPlans||[]).find(plan=>String(plan.id)===id);
            const liveBody={
              name:body.name,
              description:body.description,
              duration_days:durationDays,
              price:body.price,
              features:existing?.features||[],
              is_active:existing?.active!==false
            };
            await apiRequest(id?`/memberships/plans/${encodeURIComponent(id)}`:"/memberships/plans",{
              method:id?"PUT":"POST",body:JSON.stringify(liveBody)
            });
          }
          closeAdminDialog();
          await loadAdminDashboard();
        } catch(error) {
          if(error.status===401) { logout(error.message); return; }
          $("#adminDialogMessage").textContent=error.message;
        } finally {
          if(button.isConnected) button.disabled=false;
        }
      }
      async function toggleAdminPlan(button) {
        if(!state.authenticated||state.role!=="admin") return;
        const id=button.dataset.planId, active=button.dataset.planActive==="true";
        button.disabled=true;
        try {
          await apiRequest(USE_MOCK_AUTH
            ?`/admin/plans/${encodeURIComponent(id)}`
            :`/memberships/plans/${encodeURIComponent(id)}`,{
              method:USE_MOCK_AUTH?"PATCH":"PUT",
              body:JSON.stringify(USE_MOCK_AUTH?{active}:{is_active:active})
            });
          await loadAdminDashboard();
        } catch(error) {
          if(error.status===401) { logout(error.message); return; }
          $("#adminMessage").textContent=error.message;
          button.disabled=false;
        }
      }
      function establishSession(result,email) {
        currentUser=result.user; authToken=result.token; state.role=result.dashboardRole;
        state.authenticated=true;
        if(state.role==="user") {
          state.member.name=result.user.name||state.member.name;
          state.member.email=result.user.email||email;
          if(result.user.id) state.member.memberId=`GP-2025-${String(result.user.id).padStart(4,"0")}`;
        }
        persist(); renderAll(); showRoleView(state.role); navigateToRole(state.role);
      }
      async function completeLogin(email, password) {
        try {
          establishSession(await login(email,password),email);
        } catch (error) {
          $("#authMessage").textContent=error.status===401?"Email or password is incorrect.":error.message;
        }
      }
      async function completeRegistration(name,email,password) {
        try {
          establishSession(await register(name,email,password),email);
        } catch(error) {
          $("#registrationMessage").textContent=error.message;
        }
      }
      function logout(message="") {
        state.authenticated=false; state.role=null; currentUser=null; authToken="";
        persist(); showAuth(message);
      }

      function updateUnread() {
        const count = state.notifications.filter(item => item.unread).length;
        updateUnreadCounters($("#navUnread"), $("#topUnread"), count);
      }
      function updateMemberIdentity() {
        const name = state.member.name || "GymCare Member";
        const firstName=name.trim().split(/\s+/)[0]||"";
        $("#sidebarName").textContent = name; $("#passMemberName").textContent = name;
        $("#memberId").textContent = `MEMBER ID · ${memberIdCode()}`;
        $("#sidebarRole").textContent = "GymCare User";
        $("#profileHeading").textContent = name;
        $("#welcomeTitle").textContent = /^gymcare(?:\s|$)/i.test(name.trim())
          ? "Welcome back"
          : `Welcome back, ${firstName}`;
        $("#topGreeting").textContent = `Good ${new Date().getHours()<12?"morning":new Date().getHours()<18?"afternoon":"evening"}, ${name.split(" ")[0]}`;
        $("#sidebarAvatar").innerHTML = state.member.avatar ? `<img src="${state.member.avatar}" alt="">` : escapeHtml(initials(name));
        $("#topbarAvatar").innerHTML = state.member.avatar ? `<img src="${state.member.avatar}" alt="">` : escapeHtml(initials(name));
        $("#topbarProfileName").textContent = name;
        $("#topProfileButton").setAttribute("aria-label",`Open profile for ${name}`);
        $("#profileAvatar").innerHTML = state.member.avatar ? `<img src="${state.member.avatar}" alt="">` : escapeHtml(initials(name));
        $("#avatarButtonText").textContent = state.member.avatar ? "Change Photo" : "Upload Photo";
        $("#profileName").value = name; $("#profileEmail").value = state.member.email || ""; $("#profilePhone").value = state.member.phone || ""; $("#profileBirthday").value = state.member.birthday || "";
        $("#topDate").textContent = formatDate(today, {weekday:"long",month:"long",day:"numeric",year:"numeric"});
      }
      function updateMembership() {
        const remaining = Math.max(0,daysRemaining()||0);
        const status = effectiveMembershipStatus();
        const statusLabel = membershipStatusLabel(status);
        const statusClass = status==="active" ? "pill-success" : status==="expired"||status==="suspended" ? "pill-danger" : "pill-warning";
        const statusPill=$("#membershipStatus"), planStatus=$("#membershipPlanStatus"), alert=$("#membershipAlert");
        statusPill.classList.remove("pill-success","pill-warning","pill-danger");
        statusPill.classList.add(statusClass);
        statusPill.innerHTML=`<span>●</span> ${escapeHtml(statusLabel)}`;
        planStatus.classList.remove("pill-success","pill-warning","pill-danger");
        planStatus.classList.add(statusClass);
        planStatus.textContent=`● ${statusLabel.toUpperCase()} PLAN`;
        alert.classList.toggle("hidden",status==="active"&&remaining>7);
        alert.classList.toggle("expired",status==="expired"||status==="suspended");
        alert.textContent=status==="expired"||remaining===0
          ?"Your membership has expired. Renew to restore access."
          :status!=="active"
            ?`Your membership status is ${statusLabel.toLowerCase()}. Please contact GymCare for assistance.`
            :`Your membership expires in ${remaining} days. Renew soon to keep your access active.`;
        $("#expiryDate").textContent = formatDate(new Date(`${state.expiry}T12:00:00`), {month:"short",day:"numeric",year:"numeric"});
        $("#daysLeft").textContent = `${formatNumber(remaining)} ${t("days")}`;
        $("#membershipDaysLabel").textContent = `${formatNumber(remaining)} ${t("days left")}`;
        $("#membershipExpiry").textContent = `${t("Renews")} ${formatDate(new Date(`${state.expiry}T12:00:00`), {month:"short",day:"numeric"})}`;
        $("#membershipProgress").style.width = `${Math.max(3,Math.min(100,remaining/90*100))}%`;
      }
      function renderPlans() {
        const plans = [{name:"Essential", detail:"Gym access · 8 classes/month",price:29},{name:"Performance Plus",detail:"Unlimited gym & group classes",price:49},{name:"Elite Annual",detail:"All access · 1:1 coaching session",price:499}];
        $("#planOptions").innerHTML = plans.map((plan,index)=>`<div class="plan-option"><div><strong>${plan.name} ${index===1?`<span class="pill pill-mint pill-current">${t("CURRENT")}</span>`:""}</strong><span>${t(plan.detail)}</span></div><div><div class="price">$${plan.price} ${t(index===2?"/ yr":"/ mo")}</div>${index!==1?`<button class="text-link plan-choose" data-plan="${plan.name}">${t("Choose plan →")}</button>`:""}</div></div>`).join("");
      }
      const categoryLabels = {strength:"Strength",hiit:"HIIT",sunrise:"Sunrise",power:"Power",restore:"Restore"};
      function categoryClass(cls) { return `class-category-${cls.category}`; }
      function filteredClassIds(ids) {
        return ids.filter(id=>{
          const cls=classCatalog.find(item=>item.id===id);
          return cls&&
            (selectedCategory==="all"||cls.category===selectedCategory)&&
            (selectedTrainer==="all"||cls.coach===selectedTrainer);
        });
      }
      function renderClassFilters() {
        $$(".category-filter").forEach(button=>{
          const active=button.dataset.categoryFilter===selectedCategory;
          button.classList.toggle("active",active);
          button.setAttribute("aria-pressed",String(active));
        });
        $("#trainerFilter").value=selectedTrainer;
      }
      function classTrainerMarkup(cls) {
        return `<span class="class-trainer"><span class="class-trainer-avatar" aria-hidden="true">${escapeHtml(initials(cls.coach))}</span><span>${t("Coach")} ${escapeHtml(cls.coach)}</span></span>`;
      }
      function bookingActionMarkup(cls,date,booked,seatCount,conflict=false) {
        const attributes=`data-class-id="${escapeHtml(cls.id)}" data-date="${escapeHtml(date)}"`;
        if(booked) return `<span class="pill pill-success booking-pill"><span aria-hidden="true">✓</span> Booked</span><button class="text-link cancel-booking-link" type="button" data-cancel-book ${attributes}>Cancel</button>`;
        if(state.waitlists.some(item=>item.classId===cls.id&&item.date===date)) return `<span class="pill pill-warning">On waitlist</span>`;
        if(seatCount===0) return `<button class="btn btn-waitlist" type="button" data-join-waitlist ${attributes}>Join Waitlist</button>`;
        if(conflict) return `<button class="btn btn-primary btn-conflict" type="button" disabled aria-label="${escapeHtml(t("Time conflict"))}">${t("Time conflict")}</button>`;
        return `<button class="btn btn-primary" type="button" data-book="${escapeHtml(cls.id)}" data-date="${escapeHtml(date)}">Book this class</button>`;
      }
      function renderCalendar() {
        const year = calendarDate.getFullYear(), month = calendarDate.getMonth();
        ensureMonthSchedule(year, month);
        ensureMonthSchedule(year, month-1);
        ensureMonthSchedule(year, month+1);
        $("#calendarMonthTitle").textContent = formatDate(calendarDate,{month:"long",year:"numeric"});
        renderClassFilters();
        const firstWeekday = new Date(year,month,1).getDay(), daysInMonth = new Date(year,month+1,0).getDate();
        const prevMonthDays = new Date(year,month,0).getDate();
        const cells = [];
        for(let i=0;i<42;i++){
          let day, date, outside=false;
          if(i<firstWeekday){day=prevMonthDays-firstWeekday+i+1;date=new Date(year,month-1,day);outside=true;}
          else if(i>=firstWeekday+daysInMonth){day=i-firstWeekday-daysInMonth+1;date=new Date(year,month+1,day);outside=true;}
          else {day=i-firstWeekday+1;date=new Date(year,month,day);}
          const key=dateKey(date), ids=filteredClassIds([...new Set([...(sampleSchedule[key]||[]),...bookedClassIds(key)])]);
          const events=ids.map(id=>{
            const c=classCatalog.find(item=>item.id===id);
            if(!c)return "";
            const isBooked=state.bookings.some(item=>item.classId===id&&item.date===key);
            const label=isBooked
              ?`<span class="calendar-event-name">${escapeHtml(c.name)}</span><span class="calendar-event-booked"><span aria-hidden="true">✓</span> ${t("Booked")}</span>`
              :escapeHtml(categoryLabels[c.category]);
            return `<span class="calendar-event ${categoryClass(c)}${isBooked?" is-booked":""}" title="${escapeHtml(categoryLabels[c.category])}: ${escapeHtml(c.name)}${isBooked?" — Booked":""}">${label}</span>`;
          }).join("");
          const classCount=ids.length?`, ${formatNumber(ids.length)} ${t(ids.length===1?"class":"classes")}`:"";
          const accessibleDate=`${formatDate(date,{month:"long",day:"numeric",year:"numeric"})}${classCount}`;
          cells.push(`<button class="calendar-day${outside?" outside":""}${key===dateKey(today)?" today":""}${key===selectedDate?" selected":""}" type="button" data-date="${key}" aria-pressed="${key===selectedDate}"${key===selectedDate?' aria-current="date"':""} aria-label="${escapeHtml(accessibleDate)}"><span class="day-number">${formatNumber(day)}</span><span class="calendar-dots">${events}</span></button>`);
        }
        $("#calendarGrid").innerHTML = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=>`<div class="calendar-weekday">${day}</div>`).join("")+cells.join("");
        renderDayPanel();
      }
      function bookedClassIds(date) { return state.bookings.filter(item=>item.date===date).map(item=>item.classId); }
      function seatsLeft(cls, date) {
        const reservations = state.bookings.filter(item=>item.classId===cls.id && (!date || item.date===date)).length;
        return Math.max(0, cls.capacity-cls.seats-reservations);
      }
      function formatClassTime(value) {
        const minutes=timeMinutes(value);
        if(!Number.isFinite(minutes)||minutes>=24*60) return value;
        return formatTime(new Date(2000,0,1,Math.floor(minutes/60),minutes%60));
      }
      function formatClassDuration(value) {
        const match=String(value||"").match(/^(\d+)\s*min$/i);
        if(!match) return value;
        return `${formatNumber(Number(match[1]))} ${getLanguage()==="km"?"នាទី":"min"}`;
      }
      function formatNotificationTime(value) {
        const match=String(value||"").match(/^(.+) · (\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if(!match) return value;
        let dateLabel=match[1];
        if(dateLabel==="Today"||dateLabel==="Yesterday") dateLabel=t(dateLabel);
        else {
          const date=new Date(`${dateLabel}, ${today.getFullYear()}`);
          if(Number.isNaN(date.getTime())) return value;
          dateLabel=formatDate(date,{month:"short",day:"numeric"});
        }
        let hour=Number(match[2])%12;
        if(match[4].toUpperCase()==="PM") hour+=12;
        return `${dateLabel} · ${formatTime(new Date(2000,0,1,hour,Number(match[3])))}`;
      }
      function formatRecordDate(value) {
        const date=new Date(value);
        return Number.isNaN(date.getTime())?value:formatDate(date,{month:"short",day:"numeric",year:"numeric"});
      }
      function userTrainerProfiles() {
        if(!USE_MOCK_AUTH) {
          return (sharedState.adminStaff||[]).filter(person=>person.active!==false);
        }
        if(state.adminWorkspace&&!sharedState.adminStaff) {
          try {
            restoreAdminWorkspace(state.adminWorkspace);
          } catch(error) {
            console.error("GymCare could not restore trainer profiles.",error);
          }
        }
        return getAdminStaff().filter(person=>person.active!==false);
      }
      async function loadPublicTrainerProfiles() {
        if(USE_MOCK_AUTH) return;
        if(!state.authenticated) return;
        try {
          const trainers=await requestJson("/trainers",{},authToken);
          sharedState.adminStaff=normalizeAdminStaff(trainers);
        } catch(error) {
          console.error("GymCare could not load trainer profiles.",error);
        }
      }
      function trainerForUpcomingClass(coach,trainers) {
        const name=String(coach||"").trim().toLowerCase();
        return trainers.find(person=>[person.name,...(person.legacyTrainerNames||[])].some(candidate=>{
          const candidateName=String(candidate||"").trim().toLowerCase();
          return candidateName===name||candidateName.startsWith(`${name} `);
        }));
      }
      function upcomingClassInstances() {
        const instances=[],firstDay=new Date(today.getFullYear(),today.getMonth(),today.getDate());
        for(let offset=0;offset<21;offset++) {
          const date=addDays(firstDay,offset),key=dateKey(date);
          ensureMonthSchedule(date.getFullYear(),date.getMonth());
          [...new Set([...(sampleSchedule[key]||[]),...bookedClassIds(key)])].forEach(id=>{
            const cls=classCatalog.find(item=>item.id===id);
            if(!cls) return;
            const startMinutes=timeMinutes(cls.time);
            if(!Number.isFinite(startMinutes)||startMinutes>=24*60) return;
            const startsAt=new Date(date.getFullYear(),date.getMonth(),date.getDate(),Math.floor(startMinutes/60),startMinutes%60);
            if(startsAt<=today) return;
            instances.push({cls,date,key,startsAt});
          });
        }
        return instances.sort((first,second)=>first.startsAt-second.startsAt).slice(0,4);
      }
      function renderUpcomingClasses() {
        const labels={
          eyebrow:t("YOUR SCHEDULE"),heading:t("Upcoming classes"),
          description:t("Find your next session and reserve a spot."),viewAll:t("View all classes"),
          trainer:t("Trainer"),booked:t("Booked"),available:t("Available"),full:t("Full"),
          seatsLeft:t("seats left"),book:t("Book Class"),cancel:t("Cancel Booking"),
          emptyTitle:t("No upcoming classes"),
          emptyMessage:t("There are no scheduled classes coming up. Check the class calendar for more options.")
        };
        $("#upcomingClassesEyebrow").textContent=labels.eyebrow;
        $("#upcomingClassesTitle").textContent=labels.heading;
        $("#upcomingClassesDescription").textContent=labels.description;
        $("#upcomingClassesViewAll").textContent=labels.viewAll;
        const trainers=userTrainerProfiles(),instances=upcomingClassInstances();
        if(!instances.length) {
          $("#upcomingClassesList").innerHTML=`<div class="upcoming-classes-empty"><span class="upcoming-empty-icon"><svg class="icon"><use href="#i-calendar"/></svg></span><strong>${labels.emptyTitle}</strong><p>${labels.emptyMessage}</p></div>`;
          return;
        }
        $("#upcomingClassesList").innerHTML=instances.map(({cls,date,key,startsAt})=>{
          const trainer=trainerForUpcomingClass(cls.coach,trainers);
          const trainerName=trainer?.name||cls.coach;
          const avatar=trainer?.photo
            ?`<img src="${escapeHtml(trainer.photo)}" alt="" loading="lazy">`
            :`<span aria-hidden="true">${escapeHtml(initials(trainerName))}</span>`;
          const duration=Number.parseInt(cls.duration,10);
          const endsAt=Number.isFinite(duration)&&duration>0?new Date(startsAt.getTime()+duration*60000):null;
          const timeRange=endsAt?`${formatTime(startsAt)} – ${formatTime(endsAt)}`:formatTime(startsAt);
          const booked=state.bookings.some(booking=>booking.classId===cls.id&&booking.date===key);
          const hasSeatData=Number.isInteger(cls.capacity)&&Number.isFinite(cls.seats);
          const seatCount=hasSeatData?seatsLeft(cls,key):null;
          const status=booked?"booked":seatCount===null||seatCount>0?"available":"full";
          const statusLabel=status==="booked"?`<span aria-hidden="true">✓</span> ${labels.booked}`:labels[status];
          const seats=seatCount===null?"":`<span class="upcoming-class-seats"><svg class="icon small"><use href="#i-user"/></svg>${formatNumber(seatCount)} ${labels.seatsLeft}</span>`;
          const waitlisted=state.waitlists.some(item=>item.classId===cls.id&&item.date===key);
          const action=booked
            ?`<button class="upcoming-class-action cancel" type="button" data-cancel-upcoming="${escapeHtml(cls.id)}" data-date="${key}">${labels.cancel}</button>`
            :status==="available"
              ?`<button class="upcoming-class-action" type="button" data-book="${escapeHtml(cls.id)}" data-date="${key}">${labels.book}</button>`
              :waitlisted
                ?`<span class="pill pill-warning">On waitlist</span>`
                :`<button class="upcoming-class-action waitlist" type="button" data-join-waitlist data-class-id="${escapeHtml(cls.id)}" data-date="${key}">Join Waitlist</button>`;
          return `<article class="upcoming-class-item"><div class="upcoming-class-date"><span>${escapeHtml(formatDate(date,{weekday:"short"}))}</span><strong>${escapeHtml(formatNumber(date.getDate()))}</strong><small>${escapeHtml(formatDate(date,{month:"short"}))}</small></div><div class="upcoming-class-content"><div class="upcoming-class-top"><h4>${escapeHtml(cls.name)}</h4><span class="upcoming-class-status ${status}">${statusLabel}</span></div><div class="upcoming-class-trainer"><span class="upcoming-trainer-avatar">${avatar}</span><span><small>${labels.trainer}</small><strong>${escapeHtml(trainerName)}</strong></span></div><div class="upcoming-class-meta"><span><svg class="icon small"><use href="#i-calendar"/></svg>${escapeHtml(formatDate(date,{weekday:"short",month:"short",day:"numeric"}))}</span><span><svg class="icon small"><use href="#i-clock"/></svg>${escapeHtml(timeRange)}</span><span><svg class="icon small"><use href="#i-map-pin"/></svg>${escapeHtml(cls.studio)}</span></div><div class="upcoming-class-footer">${seats}${action}</div></div></article>`;
        }).join("");
      }
      function confirmUpcomingCancellation(classId,date) {
        const cls=classCatalog.find(item=>item.id===classId);
        const isBooked=state.bookings.some(booking=>booking.classId===classId&&booking.date===date);
        if(!cls||!isBooked) {
          renderUpcomingClasses();
          toast(t("This booking is no longer active."));
          return;
        }
        const cancelTitle=t("Cancel class booking");
        const prompt=t("Are you sure you want to cancel your booking for {className}?",{className:escapeHtml(cls.name)});
        openModal(cancelTitle,`<div class="upcoming-cancel-confirmation"><p class="eyebrow">${cancelTitle}</p><h2>${t("Cancel this booking?")}</h2><p>${prompt}</p><div class="modal-actions"><button class="btn btn-outline" type="button" data-close-modal>${t("Keep booking")}</button><button id="confirmUpcomingCancel" class="btn btn-danger" type="button">${t("Cancel Booking")}</button></div></div>`);
        $("#confirmUpcomingCancel").addEventListener("click",()=>{
          $("#modalRoot").replaceChildren();
          if(!state.bookings.some(booking=>booking.classId===classId&&booking.date===date)) {
            renderUpcomingClasses();
            toast(t("This booking is no longer active."));
            return;
          }
          bookClass(classId,date);
        });
        $("#confirmUpcomingCancel").focus();
      }
      function renderDayPanel() {
        const date = new Date(`${selectedDate}T12:00:00`), schedule = sampleSchedule[selectedDate]||[];
        const allClassIds = [...new Set([...schedule,...bookedClassIds(selectedDate)])];
        const classIds = filteredClassIds(allClassIds);
        const dateLabel = formatDate(date,{weekday:"long",month:"long",day:"numeric"});
        const sortedClassIds=[...classIds].sort((firstId,secondId)=>{
          const first=classCatalog.find(item=>item.id===firstId);
          const second=classCatalog.find(item=>item.id===secondId);
          return timeMinutes(first?.time)-timeMinutes(second?.time);
        });
        const cards = sortedClassIds.map(id=>{
          const cls=classCatalog.find(item=>item.id===id); if(!cls)return "";
          const booked=bookedClassIds(selectedDate).includes(id);
          const other=allClassIds.filter(otherId=>otherId!==id).map(otherId=>classCatalog.find(c=>c.id===otherId)).filter(Boolean);
          const conflictingClass=other.find(otherClass=>classesOverlap(cls,otherClass));
          const conflict=Boolean(conflictingClass);
          const seatCount=seatsLeft(cls,selectedDate);
          const conflictingIsBooked=conflictingClass&&bookedClassIds(selectedDate).includes(conflictingClass.id);
          const conflictText=conflictingClass
            ? `${t("Time conflict")} · ${t(conflictingIsBooked?"Overlaps with your":"Overlaps with")} ${escapeHtml(formatClassTime(conflictingClass.time))} ${escapeHtml(conflictingClass.name)}${conflictingIsBooked?` ${t("booking")}`:""}`
            : "";
          return `<div class="day-class"><div class="day-class-top"><div class="day-class-info"><div class="day-class-tags"><span class="pill ${categoryClass(cls)}">${categoryLabels[cls.category]}</span><span class="difficulty-tag">${cls.difficulty}</span></div><strong class="day-class-title">${escapeHtml(cls.name)}</strong><div class="class-meta">${escapeHtml(formatClassTime(cls.time))} · ${escapeHtml(formatClassDuration(cls.duration))}<br>${escapeHtml(cls.studio)} · ${classTrainerMarkup(cls)}</div></div><div class="day-class-status"><span class="pill seat-pill ${seatCount<=3?"pill-warning":"pill-mint"}">${formatNumber(seatCount)} ${t("left")}</span></div></div>${conflict?`<div class="conflict-note">${conflictText}</div>`:""}<div class="booking-actions">${bookingActionMarkup(cls,selectedDate,booked,seatCount,conflict)}</div></div>`;
        }).join("");
        $("#dayPanel").innerHTML=`<div class="eyebrow">${t("DAY SCHEDULE")}</div><h3>${dateLabel}</h3><p>${classIds.length?`${formatNumber(classIds.length)} ${t(classIds.length===1?"class":"classes")} ${t("available")}`:t("A rest day is a good day, too.")}</p>${cards||`<div class="empty-state day-empty"><svg class="icon large"><use href="#i-dumbbell"/></svg><div>${t("No classes scheduled")}</div><p>${t("Explore the class calendar to find your next session.")}</p></div>`}`;
      }
      function renderClassCards(target, ids, date) {
        const selectedIds=filteredClassIds(ids||classCatalog.map(item=>item.id));
        const output=selectedIds.map(id=>{
          const cls=classCatalog.find(item=>item.id===id); if(!cls)return "";
          const bookingDate=date||selectedDate;
          const booked=state.bookings.some(item=>item.classId===id && item.date===bookingDate);
          const capacity=seatsLeft(cls,bookingDate);
          return `<article class="card class-card"><div class="class-card-top"><span class="pill ${categoryClass(cls)}">${categoryLabels[cls.category]}</span><span class="difficulty-tag">${cls.difficulty}</span></div><h3>${escapeHtml(cls.name)}</h3><p>${escapeHtml(cls.description)}</p><p class="class-card-details">${escapeHtml(formatClassTime(cls.time))} · ${escapeHtml(formatClassDuration(cls.duration))}<br>${escapeHtml(cls.studio)} · ${classTrainerMarkup(cls)}</p><div class="class-footer"><span class="seat-count">${formatNumber(capacity)} ${t("spots left")}</span><div class="booking-actions">${bookingActionMarkup(cls,bookingDate,booked,capacity)}</div></div></article>`;
        }).join("");
        $(target).innerHTML=output||`<article class="card empty-state class-empty-state">No classes match these filters.</article>`;
      }
      function renderUserTrainerProfiles() {
        loadPublicTrainerProfiles().then(()=>renderUserTrainerProfilesList());
      }
      function renderUserTrainerProfilesList() {
        const trainers=userTrainerProfiles();
        getAdminClasses();
        $("#userTrainerProfiles").innerHTML=trainers.length?trainers.map(person=>{
          const assigned=adminClassesForStaff(person);
          const avatar=person.photo
            ?`<img src="${escapeHtml(person.photo)}" alt="${escapeHtml(person.name)}">`
            :escapeHtml(person.initials||initials(person.name));
          const classes=assigned.length
            ?assigned.map(cls=>escapeHtml(cls.name)).join(", ")
            :t("Available for upcoming classes");
          return `<article class="card user-trainer-card"><span class="user-trainer-avatar">${avatar}</span><div><h3>${escapeHtml(person.name)}</h3><p>${escapeHtml(person.specialty||t("GymCare trainer"))}</p><small>${classes}</small></div></article>`;
        }).join(""):'<article class="card empty-state">Trainer profiles are not available right now.</article>';
      }
      function renderBookings() {
        const output=state.bookings.map(booking=>{
          const cls=classCatalog.find(item=>item.id===booking.classId); if(!cls)return "";
          const date=new Date(`${booking.date}T12:00:00`);
          return `<article class="card class-card"><div class="class-card-top"><span class="pill ${categoryClass(cls)}">${categoryLabels[cls.category]}</span><span class="difficulty-tag">${cls.difficulty}</span></div><h3>${escapeHtml(cls.name)}</h3><p>${escapeHtml(formatDate(date,{weekday:"long",month:"short",day:"numeric"}))} · ${escapeHtml(formatClassTime(cls.time))}<br>${escapeHtml(cls.studio)} · ${classTrainerMarkup(cls)}</p><div class="class-footer"><span class="seat-count">${escapeHtml(formatClassDuration(cls.duration))}</span><div class="booking-actions">${bookingActionMarkup(cls,booking.date,true,seatsLeft(cls,booking.date))}</div></div></article>`;
        }).join("");
        $("#bookingList").innerHTML=output||`<article class="card empty-state booking-empty-state">No bookings yet. Browse classes to find your next session.</article>`;
      }
      function renderNotifications() {
        const notices=state.notifications;
        $("#notificationList").innerHTML=notices.length?notices.map(item=>`<article class="card notification${item.unread?" unread":""}"><div class="notification-icon"><svg class="icon"><use href="#i-bell"/></svg></div><div class="notification-content"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.body)}</p><time>${escapeHtml(formatNotificationTime(item.time))}</time></div><div class="notification-actions">${item.unread?`<button data-read="${escapeHtml(item.id)}">${t("Mark read")}</button>`:""}<button class="notification-dismiss" data-delete-notice="${escapeHtml(item.id)}">${t("Dismiss")}</button></div></article>`).join(""):`<article class="card empty-state"><svg class="icon large"><use href="#i-bell"/></svg><strong>${t("You're all caught up")}</strong><p>${t("New updates will show up here.")}</p></article>`;
        updateUnread();
      }
      function renderPayments() {
        const expiryDate=formatDate(new Date(`${state.expiry}T12:00:00`),{month:"short",day:"numeric",year:"numeric"});
        const membershipStatus=effectiveMembershipStatus();
        $("#paymentMembershipStatus").textContent=membershipStatus==="active"
          ?`Active until ${expiryDate} — renewing adds to your remaining days.`
          :membershipStatus==="expiring"
            ?`Expiring on ${expiryDate} — renewing adds to your remaining days.`
            :`Membership expired on ${expiryDate} — renewing restores your access.`;
        $("#durationOptions").innerHTML=paymentDurations.map(item=>`<label class="duration-option${selectedDuration===item.months?" selected":""}"><input type="radio" name="duration" value="${item.months}"${selectedDuration===item.months?" checked":""}><span class="duration-name">${item.name}<small class="duration-savings">${item.save}</small></span><span class="duration-price">$${item.price.toFixed(2)}</span></label>`).join("");
        $("#paymentTotal").textContent=`$${paymentDurations.find(item=>item.months===selectedDuration).price.toFixed(2)}`;
        $("#paymentHistory").innerHTML=state.payments.map(payment=>`<tr><td><strong>${escapeHtml(payment.id)}</strong></td><td>${escapeHtml(formatRecordDate(payment.date))}</td><td>${escapeHtml(payment.method)}</td><td><strong>${escapeHtml(payment.amount)}</strong></td><td><span class="pill pill-success table-status">${escapeHtml(t(payment.status))}</span></td><td class="payment-receipt-cell"><button class="payment-receipt-button" type="button" data-receipt="${escapeHtml(payment.id)}" aria-label="Download receipt for transaction ${escapeHtml(payment.id)}">↓ PDF</button></td></tr>`).join("")||`<tr><td colspan="6" class="muted table-empty">${t("No payment history yet.")}</td></tr>`;
        $$(".method").forEach(button=>{
          const selected=button.dataset.method===selectedMethod;
          button.classList.toggle("selected",selected);
          button.setAttribute("aria-pressed",String(selected));
        });
        $("#payNowLabel").textContent=selectedMethod==="Gym Desk"?"Reserve & pay at desk":"Continue to payment";
      }
      function downloadPaymentReceipt(paymentId) {
        const payment=state.payments.find(item=>item.id===paymentId);
        if(!payment) {
          toast("That payment receipt is no longer available.");
          return;
        }
        const escapePdfText=value=>String(value).replace(/[^\x20-\x7E]/g,"?").replace(/([\\()])/g,"\\$1");
        const receiptLines=[
          `Transaction: ${payment.id}`,
          `Date: ${payment.date}`,
          `Method: ${payment.method}`,
          `Amount: ${payment.amount}`,
          `Status: ${payment.status}`
        ];
        let content="BT\n/F1 22 Tf\n72 744 Td\n(GymCare) Tj\n/F1 13 Tf\n0 -36 Td\n(PAYMENT RECEIPT) Tj\n/F1 10 Tf";
        receiptLines.forEach(line=>{content+=`\n0 -30 Td\n(${escapePdfText(line)}) Tj`;});
        content+="\nET";
        const objects=[
          "<< /Type /Catalog /Pages 2 0 R >>",
          "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
          "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
          "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
          `<< /Length ${content.length} >>\nstream\n${content}\nendstream`
        ];
        let pdf="%PDF-1.4\n";
        const offsets=[0];
        objects.forEach((object,index)=>{
          offsets.push(pdf.length);
          pdf+=`${index+1} 0 obj\n${object}\nendobj\n`;
        });
        const crossReferenceOffset=pdf.length;
        pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
        offsets.slice(1).forEach(offset=>{pdf+=`${String(offset).padStart(10,"0")} 00000 n \n`;});
        pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${crossReferenceOffset}\n%%EOF`;
        const url=URL.createObjectURL(new Blob([pdf],{type:"application/pdf"}));
        const link=document.createElement("a");
        link.href=url;
        link.download=`gymcare-receipt-${String(payment.id).replace(/[^a-z0-9-]/gi,"-")}.pdf`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        toast("Payment receipt downloaded.");
      }
      function renderSettings() {
        $$("[data-setting]").forEach(input=>input.checked=!!state.settings[input.dataset.setting]);
        state.settings.language=getLanguage();
        $("#languageSelect").value=getLanguage();
      }
      function renderAll() {
        updateMemberIdentity(); updateMembership(); renderPlans(); renderCalendar(); renderClassCards("#classList"); renderBookings(); renderUpcomingClasses(); renderNotifications(); renderPayments(); renderSettings();
        $("#classesAttended").textContent=state.attendance||12;
        $("#pass-qr").innerHTML=passQrCanvas(49);
        renderMemberQr($("#pass-qr canvas"),49).catch(error=>console.error("GymCare could not render the member QR.",error));
      }
      function changeLanguage(language) {
        try {
          setLanguage(language);
        } catch(error) {
          toast(translateText(error.message));
          return;
        }
        state.settings.language=getLanguage();
        sharedState.adminSettings.language=getLanguage();
        persist();
        if(state.authenticated&&state.role==="user") renderAll();
        if(state.authenticated&&state.role==="admin") {
          renderAdminDashboard();
          persistAdminWorkspace();
        }
        toast(t("Language preference saved."));
      }
      function showPage(page) {
        if(!state.authenticated || state.role!=="user") return;
        $$(".page").forEach(section=>section.classList.toggle("active",section.id===`page-${page}`));
        updateActiveNavigation(document, ".nav-item[data-page]", "page", page, null);
        if(page==="home") renderUpcomingClasses();
        if(page==="classes"){renderCalendar();renderClassCards("#classList");renderBookings();}
        if(page==="notifications")renderNotifications();
        if(page==="trainers")renderUserTrainerProfiles();
        window.scrollTo({top:0,behavior:"smooth"});
      }
      function switchClassTab(tab) {
        $$(".tab-button").forEach(button=>button.classList.toggle("active",button.dataset.classTab===tab));
        $$(".class-tab-content").forEach(element=>element.classList.add("hidden"));
        $(`#${tab}Tab`).classList.remove("hidden");
        if(tab==="bookings")renderBookings();
        if(tab==="browse")renderClassCards("#classList");
      }
      function bookClass(id,date) {
        const cls=classCatalog.find(item=>item.id===id); if(!cls)return;
        const bookedIndex=state.bookings.findIndex(item=>item.classId===id&&item.date===date);
        if(bookedIndex>=0){state.bookings.splice(bookedIndex,1);toast(`${cls.name} booking cancelled.`);}
        else {
          const currentIds=[...(sampleSchedule[date]||[]),...bookedClassIds(date)];
          const conflict=currentIds.some(otherId=>otherId!==id&&classesOverlap(cls,classCatalog.find(item=>item.id===otherId)));
          if(conflict){toast("This class conflicts with another session on your schedule.");return;}
          if(seatsLeft(cls,date)<=0){toast("This class is full. Please choose another session.");return;}
          state.bookings.push({
            id:`member-booking:${id}:${date}`,
            classId:id,date,memberId:"current-member",memberName:state.member.name,status:"booked"
          });
          toast(`You're booked for ${cls.name}!`);
        }
        persist();renderCalendar();renderClassCards("#classList");renderBookings();renderUpcomingClasses();
      }
      function openBookingConfirmation(id,date) {
        const cls=classCatalog.find(item=>item.id===id);
        if(!cls)return;
        const classDate=new Date(`${date}T12:00:00`);
        openModal("Confirm Booking",`<div class="class-confirmation"><p class="eyebrow">CLASS BOOKING</p><h2>${escapeHtml(cls.name)}</h2><p>Review your session before reserving your spot.</p><dl class="class-confirmation-details"><div><dt>Date &amp; time</dt><dd>${escapeHtml(formatDate(classDate,{weekday:"long",month:"long",day:"numeric"}))} · ${escapeHtml(formatClassTime(cls.time))}</dd></div><div><dt>Studio room</dt><dd>${escapeHtml(cls.studio)}</dd></div><div><dt>Trainer</dt><dd>${escapeHtml(cls.coach)}</dd></div><div><dt>Difficulty</dt><dd>${cls.difficulty}</dd></div></dl><div class="modal-actions"><button class="btn btn-outline" type="button" data-close-modal>Keep browsing</button><button class="btn btn-primary" type="button" data-confirm-book data-class-id="${escapeHtml(cls.id)}" data-date="${escapeHtml(date)}">Confirm Booking</button></div></div>`);
      }
      function openWaitlistConfirmation(id,date) {
        const cls=classCatalog.find(item=>item.id===id);
        if(!cls)return;
        openModal("Join Waitlist",`<div class="class-confirmation"><p class="eyebrow">CLASS WAITLIST</p><h2>${escapeHtml(cls.name)}</h2><p>This class is full. Join the waitlist for a spot in ${escapeHtml(cls.studio)} on ${escapeHtml(formatDate(new Date(`${date}T12:00:00`),{weekday:"long",month:"long",day:"numeric"}))}.</p><div class="modal-actions"><button class="btn btn-outline" type="button" data-close-modal>Not now</button><button class="btn btn-waitlist" type="button" data-confirm-waitlist data-class-id="${escapeHtml(cls.id)}" data-date="${escapeHtml(date)}">Join Waitlist</button></div></div>`);
      }
      function joinWaitlist(id,date) {
        const cls=classCatalog.find(item=>item.id===id);
        if(!cls)return;
        if(seatsLeft(cls,date)>0) {
          $("#modalRoot").replaceChildren();
          toast("A spot is now available. Book this class instead.");
          renderCalendar();renderClassCards("#classList");
          return;
        }
        if(!state.waitlists.some(item=>item.classId===id&&item.date===date)) state.waitlists.push({classId:id,date});
        persist();
        $("#modalRoot").replaceChildren();
        renderCalendar();renderClassCards("#classList");renderBookings();
        toast(`You're on the waitlist for ${cls.name}.`);
      }
      function openModal(title,content) {
        showModal($("#modalRoot"), title, content, escapeHtml);
      }
      function openQr() {
        const status=effectiveMembershipStatus();
        const statusClass=status==="active"?"pill-success":status==="expired"||status==="suspended"?"pill-danger":"pill-warning";
        openModal("Digital member pass",`<div class="eyebrow qr-eyebrow">GYMCARE DIGITAL PASS</div><h2 class="qr-title">Scan to check in</h2><div class="qr-large"><canvas id="memberQrCanvas" width="172" height="172" aria-label="GymCare member QR code"></canvas></div><div class="qr-name">${escapeHtml(state.member.name)}</div><p class="qr-sub">Member ID · ${escapeHtml(memberIdCode())}</p><div class="qr-active"><span class="pill ${statusClass}">● ${escapeHtml(membershipStatusLabel(status))} · ${daysRemaining()} days remaining</span></div>`);
        renderMemberQr($("#memberQrCanvas"),172).catch(error=>{
          console.error("GymCare could not render the member QR.",error);
          toast("Could not generate QR pass.");
        });
      }
      function bindEvents() {
        $("#authForm").addEventListener("submit",event=>{
          event.preventDefault();
          const email=$("#authEmail").value.trim(), password=$("#authPassword").value;
          if(!email||!password){$("#authMessage").textContent="Please enter your email address and password.";return;}
          if(!isValidEmail(email)){$("#authMessage").textContent="Please enter a valid email address.";return;}
          $("#authMessage").textContent="";
          completeLogin(email,password);
        });
        $("#showRegistration").addEventListener("click",()=>{
          $("#authForm").classList.add("hidden");
          $("#registrationForm").classList.remove("hidden");
          $("#registrationName").focus();
        });
        $("#showSignIn").addEventListener("click",()=>{
          $("#registrationForm").classList.add("hidden");
          $("#authForm").classList.remove("hidden");
          $("#authEmail").focus();
        });
        $("#registrationForm").addEventListener("submit",event=>{
          event.preventDefault();
          const name=$("#registrationName").value.trim();
          const email=$("#registrationEmail").value.trim();
          const password=$("#registrationPassword").value;
          const confirmation=$("#registrationPasswordConfirm").value;
          if(!name){$("#registrationMessage").textContent="Enter your name.";return;}
          if(!isValidEmail(email)){$("#registrationMessage").textContent="Enter a valid email address.";return;}
          if(password.length<8){$("#registrationMessage").textContent="Use a password with at least 8 characters.";return;}
          if(password!==confirmation){$("#registrationMessage").textContent="The passwords do not match.";return;}
          $("#registrationMessage").textContent="";
          completeRegistration(name,email,password);
        });
        $("#adminSubscriptionSearch").addEventListener("input",event=>{
          if(!state.authenticated||state.role!=="admin") return;
          $("#adminDashboardSubscriptions").innerHTML=subscriptionRows(event.target.value,true);
        });
        $("#adminStaffSearch").addEventListener("input",()=>{
          if(!state.authenticated||state.role!=="admin") return;
          renderAdminStaff();
        });
        $("#adminSubscriptionsSearch").addEventListener("input",event=>{
          if(!state.authenticated||state.role!=="admin") return;
          renderAdminSubscriptions();
        });
        ["adminMembershipStatusFilter","adminMembershipPlanFilter","adminMembershipSort"].forEach(id=>{
          $(`#${id}`).addEventListener("change",()=>{
            if(state.authenticated&&state.role==="admin") renderAdminSubscriptions();
          });
        });
        $("#adminClassesSearch").addEventListener("input",()=>{
          if(state.authenticated&&state.role==="admin") renderAdminClassTable();
        });
        ["adminPaymentsSearch","adminPaymentStatusFilter","adminPaymentMethodFilter"].forEach(id=>{
          $(`#${id}`).addEventListener(id==="adminPaymentsSearch"?"input":"change",()=>{
            if(state.authenticated&&state.role==="admin") renderAdminPayments();
          });
        });
        $("#adminChartRange").addEventListener("change",event=>{
          if(!state.authenticated||state.role!=="admin") return;
          loadAdminTrend(event.target.value);
        });
        $("#adminReportRange").addEventListener("change",event=>{
          if(!state.authenticated||state.role!=="admin") return;
          loadAdminReports(event.target.value);
        });
        $("#adminReportsRefresh").addEventListener("click",()=>{
          if(!state.authenticated||state.role!=="admin") return;
          const button=$("#adminReportsRefresh");
          button.disabled=true;
          button.setAttribute("aria-busy","true");
          void loadAdminDashboard().finally(()=>{button.disabled=false;button.setAttribute("aria-busy","false");});
        });
        document.addEventListener("click",event=>{
          const reportExport=event.target.closest("[data-report-export]");
          if(reportExport){
            if(!state.authenticated||state.role!=="admin")return;
            if(reportExport.dataset.reportExport==="excel") {
              if(currentAdminReportModel) exportAdminReportExcel(currentAdminReportModel,adminCurrency);
            } else window.print();
            return;
          }
          const pageButton=event.target.closest("[data-page]");
          if(pageButton){if(!state.authenticated||state.role!=="user")return;const page=pageButton.dataset.page;showPage(page);if(pageButton.dataset.classView==="browse")switchClassTab("browse");return;}
          const action=event.target.closest("[data-action]");
          if(action?.dataset.action==="logout"){logout();return;}
          const adminSection=event.target.closest("[data-admin-section]");
          if(adminSection){if(!state.authenticated||state.role!=="admin")return;showAdminSection(adminSection.dataset.adminSection);return;}
          const staffCard=event.target.closest("[data-admin-staff-id]");
          if(staffCard){if(!state.authenticated||state.role!=="admin")return;openAdminStaffDialog(staffCard.dataset.adminStaffId,staffCard);return;}
          const dialogClose=event.target.closest("[data-admin-dialog-close]");
          if(dialogClose&&(dialogClose===event.target||dialogClose.tagName==="BUTTON")){closeAdminDialog();return;}
          const adminAction=event.target.closest("[data-admin-action]");
          if(adminAction){
            if(!state.authenticated||state.role!=="admin")return;
            if(adminAction.dataset.adminAction==="refresh")refreshAdminWorkspace(adminAction);
            if(adminAction.dataset.adminAction==="report-print")window.print();
            if(adminAction.dataset.adminAction==="class-add")openAdminClassDialog();
            if(adminAction.dataset.adminAction==="class-edit")openAdminClassDialog(adminAction.dataset.classId);
            if(adminAction.dataset.adminAction==="class-view")openAdminClassDetails(adminAction.dataset.classId,adminAction);
            if(adminAction.dataset.adminAction==="class-delete")deleteAdminClass(adminAction.dataset.classId);
            if(adminAction.dataset.adminAction==="membership-add")openAdminMembershipDialog();
            if(adminAction.dataset.adminAction==="membership-view")openAdminMembershipDetails(adminAction.dataset.memberId,adminAction);
            if(adminAction.dataset.adminAction==="membership-edit")openAdminMembershipDialog(adminAction.dataset.memberId);
            if(adminAction.dataset.adminAction==="membership-renew")openAdminMembershipRenewal(adminAction.dataset.memberId,adminAction);
            if(adminAction.dataset.adminAction==="membership-payments")openAdminMemberPayments(adminAction.dataset.memberId,adminAction);
            if(adminAction.dataset.adminAction==="membership-delete")deleteAdminMembership(adminAction.dataset.memberId);
            if(adminAction.dataset.adminAction==="trainer-add")openAdminTrainerDialog();
            if(adminAction.dataset.adminAction==="trainer-view")openAdminStaffDialog(adminAction.dataset.trainerId,adminAction);
            if(adminAction.dataset.adminAction==="trainer-edit")openAdminTrainerDialog(adminAction.dataset.trainerId);
            if(adminAction.dataset.adminAction==="trainer-delete")deleteAdminTrainer(adminAction.dataset.trainerId);
            if(adminAction.dataset.adminAction==="payment-add")openAdminPaymentDialog(adminAction);
            if(adminAction.dataset.adminAction==="payment-view")openAdminPaymentDetails(adminAction.dataset.paymentId,adminAction);
            if(adminAction.dataset.adminAction==="payments-export")exportAdminPayments();
            if(adminAction.dataset.adminAction==="plan-add")openAdminPlanDialog("",adminAction);
            if(adminAction.dataset.adminAction==="plan-edit")openAdminPlanDialog(adminAction.dataset.planId,adminAction);
            if(adminAction.dataset.adminAction==="plan-toggle")toggleAdminPlan(adminAction);
            return;
          }
          if(!state.authenticated||state.role!=="user")return;
          if(action?.dataset.action==="qr"){openQr();return;}
          const receipt=event.target.closest("[data-receipt]");
          if(receipt){downloadPaymentReceipt(receipt.dataset.receipt);return;}
          const upcomingCancel=event.target.closest("[data-cancel-upcoming]");
          if(upcomingCancel){confirmUpcomingCancellation(upcomingCancel.dataset.cancelUpcoming,upcomingCancel.dataset.date);return;}
          const cancelBooking=event.target.closest("[data-cancel-book]");
          if(cancelBooking){bookClass(cancelBooking.dataset.classId,cancelBooking.dataset.date);return;}
          const confirmBooking=event.target.closest("[data-confirm-book]");
          if(confirmBooking){
            const {classId,date}=confirmBooking.dataset;
            $("#modalRoot").replaceChildren();
            if(state.bookings.some(item=>item.classId===classId&&item.date===date)) {
              toast("This class is already booked.");
              renderCalendar();renderClassCards("#classList");
              return;
            }
            bookClass(classId,date);
            return;
          }
          const confirmWaitlist=event.target.closest("[data-confirm-waitlist]");
          if(confirmWaitlist){joinWaitlist(confirmWaitlist.dataset.classId,confirmWaitlist.dataset.date);return;}
          const joinWaitlistButton=event.target.closest("[data-join-waitlist]");
          if(joinWaitlistButton){openWaitlistConfirmation(joinWaitlistButton.dataset.classId,joinWaitlistButton.dataset.date);return;}
          const book=event.target.closest("[data-book]");if(book){openBookingConfirmation(book.dataset.book,book.dataset.date);return;}
          const categoryFilter=event.target.closest("[data-category-filter]");
          if(categoryFilter){selectedCategory=categoryFilter.dataset.categoryFilter;renderCalendar();renderClassCards("#classList");return;}
          const day=event.target.closest("[data-date]");if(day){selectedDate=day.dataset.date;const date=new Date(`${selectedDate}T12:00:00`);calendarDate=new Date(date.getFullYear(),date.getMonth(),1);renderCalendar();return;}
          const mark=event.target.closest("[data-read]");if(mark){const item=state.notifications.find(note=>note.id===mark.dataset.read);if(item)item.unread=false;persist();renderNotifications();return;}
          const remove=event.target.closest("[data-delete-notice]");if(remove){state.notifications=state.notifications.filter(note=>note.id!==remove.dataset.deleteNotice);persist();renderNotifications();return;}
          const choose=event.target.closest(".plan-choose");if(choose){toast(`${choose.dataset.plan} selected. Choose a duration in My Payments to continue.`);showPage("payments");return;}
        });
        document.addEventListener("keydown",event=>{
          const dialog=$("#adminDialogRoot .admin-dialog");
          if(!dialog||!state.authenticated||state.role!=="admin") return;
          if(event.key==="Escape") {
            event.preventDefault();
            closeAdminDialog();
            return;
          }
          if(event.key!=="Tab") return;
          const focusable=$$("button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])",dialog);
          if(!focusable.length) return;
          const first=focusable[0],last=focusable[focusable.length-1];
          if(event.shiftKey&&document.activeElement===first) { event.preventDefault(); last.focus(); }
          else if(!event.shiftKey&&document.activeElement===last) { event.preventDefault(); first.focus(); }
        });
        $("#prevMonth").addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);renderCalendar();});
        $("#nextMonth").addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);renderCalendar();});
        $("#todayMonth").addEventListener("click",()=>{calendarDate=new Date(today.getFullYear(),today.getMonth(),1);selectedDate=dateKey(today);renderCalendar();});
        $$("[data-class-tab]").forEach(button=>button.addEventListener("click",()=>switchClassTab(button.dataset.classTab)));
        $("#trainerFilter").addEventListener("change",event=>{selectedTrainer=event.target.value;renderCalendar();renderClassCards("#classList");});
        $("#bookClassJump").addEventListener("click",()=>switchClassTab("bookings"));
        $("#markAllRead").addEventListener("click",()=>{state.notifications.forEach(note=>note.unread=false);persist();renderNotifications();toast("All notifications marked as read.");});
        $("#durationOptions").addEventListener("change",event=>{if(event.target.name==="duration"){selectedDuration=Number(event.target.value);renderPayments();}});
        $$(".method").forEach(button=>button.addEventListener("click",()=>{selectedMethod=button.dataset.method;renderPayments();}));
        $("#payNow").addEventListener("click",()=>{
          const option=paymentDurations.find(item=>item.months===selectedDuration);
          if(selectedMethod==="Gym Desk"){toast("Your payment is ready to complete at the GymCare front desk.");return;}
          state.payments.unshift(createPaymentRecord(selectedMethod,option));
          state.expiry=extendMembership(state.expiry,selectedDuration);persist();renderAll();toast(`Payment successful via ${selectedMethod}. Membership extended!`);
        });
        $("#profileForm").addEventListener("submit",event=>{event.preventDefault();state.member.name=$("#profileName").value.trim()||"GymCare Member";state.member.email=$("#profileEmail").value.trim();state.member.phone=$("#profilePhone").value.trim();state.member.birthday=$("#profileBirthday").value;persist();renderAll();toast("Your profile has been updated.");});
        $("#avatarUpload").addEventListener("change",event=>{
          const file=event.target.files?.[0];if(!file)return;
          if(!file.type.startsWith("image/")){toast("Please choose an image file.");event.target.value="";return;}
          if(file.size>2*1024*1024){toast("Choose an image smaller than 2 MB.");event.target.value="";return;}
          const reader=new FileReader();reader.onload=()=>{if(typeof reader.result!=="string"){toast("We couldn't read that image. Please try again.");return;}state.member.avatar=reader.result;persist();updateMemberIdentity();toast("Profile photo saved.");};reader.onerror=()=>toast("We couldn't read that image. Please try again.");reader.readAsDataURL(file);
        });
        $$("[data-setting]").forEach(input=>input.addEventListener("change",()=>{state.settings[input.dataset.setting]=input.checked;persist();toast("Preference saved.");}));
        $$(".language-switcher").forEach(selector=>selector.addEventListener("change",event=>changeLanguage(event.target.value)));
        $("#adminProfileForm").addEventListener("submit",event=>{
          event.preventDefault();
          const name=$("#adminProfileName").value.trim(),email=$("#adminProfileEmail").value.trim();
          if(!name||!isValidEmail(email)) { $("#adminProfileMessage").textContent="Enter a name and valid email address."; return; }
          sharedState.adminProfile={...sharedState.adminProfile,name,email,phone:$("#adminProfilePhone").value.trim()};
          if(currentUser) { currentUser.name=name;currentUser.email=email; }
          persistAdminWorkspace();
          renderAdminProfile();
          $("#adminProfileMessage").textContent="Profile saved on this device.";
        });
        $("#adminProfilePhoto").addEventListener("change",event=>{
          const file=event.target.files?.[0];
          if(!file) return;
          if(!file.type.startsWith("image/")||file.size>2*1024*1024) {
            $("#adminProfileMessage").textContent="Choose an image file smaller than 2 MB.";
            event.target.value="";
            return;
          }
          const reader=new FileReader();
          reader.onload=()=>{
            if(typeof reader.result!=="string") { $("#adminProfileMessage").textContent="Could not read that image."; return; }
            sharedState.adminProfile={...sharedState.adminProfile,photo:reader.result};
            persistAdminWorkspace();
            renderAdminProfile();
          };
          reader.onerror=()=>{ $("#adminProfileMessage").textContent="Could not read that image."; };
          reader.readAsDataURL(file);
        });
        $("#adminPasswordForm").addEventListener("submit",event=>{
          event.preventDefault();
          const fields=new FormData(event.currentTarget);
          const password=String(fields.get("password")||""),confirmPassword=String(fields.get("confirmPassword")||"");
          if(password.length<8) { $("#adminPasswordMessage").textContent="Use at least 8 characters."; return; }
          if(password!==confirmPassword) { $("#adminPasswordMessage").textContent="The passwords do not match."; return; }
          $("#adminPasswordMessage").textContent="Password validation passed. Password updates are not sent to a server in demo mode.";
          event.currentTarget.reset();
        });
        $("#adminThemeSelect").addEventListener("change",event=>{
          sharedState.adminSettings.theme=event.target.value==="dark"?"dark":"light";
          $("#adminView").dataset.theme=sharedState.adminSettings.theme;
          persistAdminWorkspace();
          toast("Display mode saved.");
        });
        $("#resetDemo").addEventListener("click",()=>{openModal(t("Reset demo data"),`<h2>${t("Reset demo data?")}</h2><p>${t("This restores the sample member, notifications, bookings and payment history on this device. You will be signed out.")}</p><div class="modal-actions"><button class="btn btn-outline" data-close-modal>${t("Keep my data")}</button><button class="btn btn-danger" id="confirmReset">${t("Reset demo data")}</button></div>`);$("#confirmReset").addEventListener("click",()=>{try{localStorage.removeItem(STORAGE_KEY);}catch(error){console.error("GymCare could not clear saved member data.",error);}state=defaultState();state.settings.language=getLanguage();currentUser=null;authToken="";$("#modalRoot").innerHTML="";showAuth();renderAll();toast("Demo data reset.");});});
      }
      bindEvents();
      $("#pass-qr").innerHTML=passQrCanvas(49);
      showAuth();
      renderAll();
      initializeTranslations(document);

      window.addEventListener("popstate", () => {
        const requestedRole=pageRoleForPath(window.location.pathname);
        if(requestedRole==="login") {
          if(state.authenticated) logout();
          else showAuth();
          return;
        }
        const allowedPage=(requestedRole==="user"&&state.role==="user")
          ||(requestedRole==="admin"&&state.role==="admin");
        if(state.authenticated&&allowedPage) showRoleView(state.role);
        else showAuth();
      });
    })();
   
