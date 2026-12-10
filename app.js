/* B-SMART shared logic: data, storage, and interactive features (jQuery) */
const SERVICES=[
 {name:"Classic Haircut & Styling",price:25,mins:30,icon:"fa-scissors",desc:"Precision haircut tailored to your preferences, complete with hair washing and warm towel finish."},
 {name:"Revitalizing Facial",price:45,mins:45,icon:"fa-spa",desc:"Deep cleansing, exfoliation, and soothing face mask designed to hydrate and refresh your skin."},
 {name:"Therapeutic Massage",price:60,mins:60,icon:"fa-hands",desc:"Relaxing full-body tension relief massage using natural essential oils to relieve everyday stress."},
 {name:"Deluxe Manicure & Pedicure",price:40,mins:45,icon:"fa-hand-sparkles",desc:"Complete nail care, cuticle treatment, gentle foot scrub, and long-lasting polish application."},
 {name:"VIP Grooming Package",price:95,mins:90,icon:"fa-crown",desc:"Our flagship session including haircut, facial treatment, hand care, and scalp massage."}
];
const SLOTS=["09:00 AM","10:00 AM","11:00 AM","01:00 PM","02:00 PM","03:00 PM","04:00 PM","05:00 PM"];
const KEY="bsmart_appointments_v1";
const esc=s=>$("<div>").text(s==null?"":s).html();
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const fmtDate=s=>new Date(s+"T00:00:00").toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});
const svc=n=>SERVICES.find(s=>s.name===n);

function load(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(d))return d;}catch(e){}
  const base=new Date();const next=n=>{const d=new Date(base);d.setDate(d.getDate()+n);if(d.getDay()===0)d.setDate(d.getDate()+1);return iso(d);};
  const seed=[
   {id:"BS-100245",name:"Juan Dela Cruz",service:SERVICES[0].name,date:next(1),time:"09:00 AM",contact:"0912 345 6789",notes:"",status:"Confirmed"},
   {id:"BS-100246",name:"Maria Santos",service:SERVICES[1].name,date:next(1),time:"10:00 AM",contact:"maria@email.com",notes:"",status:"Done"},
   {id:"BS-100247",name:"Carlo Reyes",service:SERVICES[2].name,date:next(2),time:"02:00 PM",contact:"0917 555 0123",notes:"",status:"Canceled"}];
  save(seed);return seed;
}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
function slotsFor(dateStr){
  const day=new Date(dateStr+"T00:00:00").getDay();
  if(day===0)return [];
  return day===6?SLOTS.slice(0,7):SLOTS; // Saturday closes 5 PM
}
function toast(msg,type){
  const $t=$(`<div class="toast align-items-center text-bg-${type||"success"} border-0" role="alert"><div class="d-flex"><div class="toast-body">${esc(msg)}</div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div></div>`);
  $("#toastArea").append($t);const t=new bootstrap.Toast($t[0],{delay:3200});t.show();$t.on("hidden.bs.toast",()=>$t.remove());
}

/* ---------- Services page: search + filter ---------- */
function initServices(){
  const $grid=$("#serviceGrid");
  SERVICES.forEach(s=>$grid.append(`<div class="col-md-6 col-lg-4 service-item" data-name="${esc(s.name.toLowerCase())}" data-mins="${s.mins}">
   <article class="card service-card h-100 hover-lift"><div class="head"><div><h3>${esc(s.name)}</h3><small><i class="fa-regular fa-clock"></i> ${s.mins} Minutes</small></div><span class="price">$${s.price}</span></div>
   <div class="card-body d-flex flex-column"><div class="icon icon-indigo"><i class="fa-solid ${s.icon}"></i></div><p class="flex-grow-1">${esc(s.desc)}</p>
   <div class="d-flex gap-2"><button class="btn btn-outline-indigo btn-sm flex-fill details-btn" data-name="${esc(s.name)}">Details</button><a class="btn btn-primary btn-sm flex-fill" href="booking.html?service=${encodeURIComponent(s.name)}">Select &amp; Book</a></div></div></article></div>`));
  const apply=()=>{
    const q=$("#svcSearch").val().toLowerCase().trim(),f=$("#svcFilter").val();let n=0;
    $(".service-item").each(function(){
      const m=+$(this).data("mins");
      const ok=$(this).data("name").includes(q)&&(f==="all"||(f==="short"&&m<=30)||(f==="mid"&&m>30&&m<=60)||(f==="long"&&m>60));
      $(this).toggle(ok);if(ok)n++;
    });
    $("#noResults").toggleClass("d-none",n>0);$("#resultCount").text(n+" of "+SERVICES.length+" services");
  };
  $("#svcSearch").on("input",apply);$("#svcFilter").on("change",apply);
  $("#resetFilters").on("click",()=>{$("#svcSearch").val("");$("#svcFilter").val("all");apply();});
  $grid.on("click",".details-btn",function(){
    const s=svc($(this).data("name"));
    $("#svcModalTitle").text(s.name);
    $("#svcModalBody").html(`<p>${esc(s.desc)}</p><ul class="list-unstyled mb-0"><li><i class="fa-regular fa-clock me-2"></i><strong>Duration:</strong> ${s.mins} minutes</li><li><i class="fa-solid fa-tag me-2"></i><strong>Price:</strong> $${s.price}</li></ul>`);
    $("#svcModalBook").attr("href","booking.html?service="+encodeURIComponent(s.name));
    new bootstrap.Modal("#svcModal").show();
  });
  apply();
}

/* ---------- Booking page ---------- */
function initBooking(){
  const $s=$("#service"),$d=$("#date");
  SERVICES.forEach(s=>$s.append(new Option(`${s.name} ($${s.price} - ${s.mins} mins)`,s.name)));
  const today=new Date();$d.attr("min",iso(today));
  const q=new URLSearchParams(location.search).get("service");if(q&&svc(q))$s.val(q);
  const renderSlots=()=>{
    const ds=$d.val(),$box=$("#slots").empty();$("#dateMsg").addClass("d-none");
    if(!ds){$box.html('<p class="text-muted mb-0">Pick a date to see available time slots.</p>');return;}
    const list=slotsFor(ds);
    if(!list.length){$("#dateMsg").removeClass("d-none").text("Sorry, we are closed on Sundays. Please pick another date.");$d.addClass("is-invalid");return;}
    $d.removeClass("is-invalid");
    const taken=load().filter(a=>a.date===ds&&a.status!=="Canceled").map(a=>a.time);
    const now=new Date();
    list.forEach(t=>{
      let off=taken.includes(t);
      if(ds===iso(now)){const[h,m,ap]=t.match(/(\d+):(\d+) (AM|PM)/).slice(1);let H=+h%12+(ap==="PM"?12:0);if(H*60+ +m<=now.getHours()*60+now.getMinutes())off=true;}
      $box.append(`<label class="slot"><input type="radio" name="time" value="${t}" ${off?"disabled":""} required><span>${t}</span></label>`);
    });
    if(!$box.find("input:enabled").length)$("#dateMsg").removeClass("d-none").text("All slots for this date are taken. Try another day.");
    summary();
  };
  const summary=()=>{
    const s=svc($s.val()),t=$("input[name=time]:checked").val();
    $("#sumService").text(s?s.name:"—");$("#sumLen").text(s?s.mins+" minutes":"—");$("#sumPrice").text(s?"$"+s.price:"—");
    $("#sumDate").text($d.val()?fmtDate($d.val()):"—");$("#sumTime").text(t||"—");
  };
  $d.on("change",renderSlots);$s.on("change",summary);$("#slots").on("change","input",summary);
  $("#notes").on("input",function(){$("#noteCount").text(this.value.length+"/150");});
  // validation
  const contactOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)||/^[+\d][\d\s\-()]{6,}$/.test(v);
  $("#contact").on("input",function(){this.setCustomValidity(contactOk(this.value.trim())?"":"Enter a valid phone number or email.");});
  $("#name").on("input",function(){this.setCustomValidity(/^[A-Za-z .'\-ñÑ]{2,}$/.test(this.value.trim())?"":"Letters only, please.");});
  $("#bookingForm").on("submit",function(e){
    e.preventDefault();
    if(!this.checkValidity()||$d.hasClass("is-invalid")){$(this).addClass("was-validated");toast("Please fix the highlighted fields.","danger");return;}
    const all=load(),time=$("input[name=time]:checked").val(),date=$d.val();
    if(all.some(a=>a.date===date&&a.time===time&&a.status!=="Canceled")){toast("That slot was just taken.","danger");renderSlots();return;}
    const id="BS-"+(100000+Math.floor(Math.random()*900000));
    const a={id,name:$("#name").val().trim(),service:$s.val(),date,time,contact:$("#contact").val().trim(),notes:$("#notes").val().trim(),status:"Confirmed"};
    all.push(a);save(all);
    $("#receipt").html(`<dl class="row mb-0"><dt class="col-5">Reference</dt><dd class="col-7">${a.id}</dd><dt class="col-5">Name</dt><dd class="col-7">${esc(a.name)}</dd><dt class="col-5">Service</dt><dd class="col-7">${esc(a.service)} ($${svc(a.service).price})</dd><dt class="col-5">Date</dt><dd class="col-7">${fmtDate(a.date)}</dd><dt class="col-5">Time</dt><dd class="col-7">${a.time}</dd><dt class="col-5">Status</dt><dd class="col-7"><span class="status Confirmed">Confirmed</span></dd></dl>`);
    new bootstrap.Modal("#confirmModal").show();
    this.reset();$(this).removeClass("was-validated");$("#noteCount").text("0/150");renderSlots();summary();
  });
  $("#bookingForm").on("reset",()=>setTimeout(()=>{renderSlots();summary();},0));
  renderSlots();summary();
}

/* ---------- Owner dashboard ---------- */
function initDashboard(){
  let data=load(),sort="date";
  const render=()=>{
    const q=$("#search").val().toLowerCase().trim(),f=$("#statusFilter").val();
    $("#totalCount").text(data.length);
    ["Confirmed","Done","Canceled"].forEach(s=>$("#"+s+"Count").text(data.filter(a=>a.status===s).length));
    const rows=data.filter(a=>(f==="all"||a.status===f)&&(a.name+a.id+a.service+a.contact).toLowerCase().includes(q))
      .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    const $b=$("#appointmentTableBody").empty();
    $("#emptyMsg").toggleClass("d-none",rows.length>0);
    rows.forEach(a=>{const s=svc(a.service);
      const btn=(st,l,c)=>`<button type="button" class="btn btn-sm ${a.status===st?"btn-"+c:"btn-outline-"+c}" data-id="${a.id}" data-status="${st}">${l}</button>`;
      $b.append(`<tr><td><strong>${esc(a.name)}</strong><small>ID: ${a.id}</small></td><td>${esc(a.service)}<small>$${s?s.price:"-"}</small></td><td>${fmtDate(a.date)}<small>${a.time}</small></td><td>${esc(a.contact)}<small>Notes: ${esc(a.notes)||"None"}</small></td><td class="text-center"><span class="status ${a.status}">${a.status}</span></td>
      <td class="text-center"><div class="switches btn-group">${btn("Confirmed","Conf","primary")}${btn("Done","Done","success")}${btn("Canceled","Canc","danger")}</div> <button class="btn btn-sm btn-link text-danger del" data-id="${a.id}" title="Delete" aria-label="Delete appointment"><i class="fa-solid fa-trash"></i></button></td></tr>`);});
  };
  $("#appointmentTableBody").on("click","[data-status]",function(){
    const a=data.find(x=>x.id===$(this).data("id"));a.status=$(this).data("status");save(data);render();toast(a.name+" marked "+a.status+".");
  }).on("click",".del",function(){
    const id=$(this).data("id");$("#delConfirm").data("id",id);new bootstrap.Modal("#delModal").show();
  });
  $("#delConfirm").on("click",function(){data=data.filter(a=>a.id!==$(this).data("id"));save(data);render();bootstrap.Modal.getInstance("#delModal").hide();toast("Appointment deleted.","secondary");});
  $("#search").on("input",render);$("#statusFilter").on("change",render);
  $("#resetData").on("click",()=>{localStorage.removeItem(KEY);data=load();render();toast("Sample data restored.","secondary");});
  render();
}

/* ---------- Home page ---------- */
function initHome(){
  const n=load().filter(a=>a.status==="Confirmed").length;$("#upcoming").text(n);
  $(".count").each(function(){const t=+$(this).data("to");$({v:0}).animate({v:t},{duration:1200,step:v=>$(this).text(Math.floor(v)),complete:()=>$(this).text(t)});});
}

$(function(){
  const page=$("body").data("page");
  $(".navbar .nav-link").each(function(){if($(this).attr("href")===(page==="home"?"index":page)+".html")$(this).addClass("active").attr("aria-current","page");});
  $("body").append('<div class="toast-container position-fixed bottom-0 end-0 p-3" id="toastArea"></div>');
  $("#year").text(new Date().getFullYear());
  ({home:initHome,services:initServices,booking:initBooking,dashboard:initDashboard})[page]?.();
  // back-to-top
  const $up=$('<button class="btn btn-amber position-fixed rounded-circle" style="right:18px;bottom:18px;width:46px;height:46px;display:none;z-index:1030" aria-label="Back to top"><i class="fa-solid fa-arrow-up"></i></button>').appendTo("body");
  $(window).on("scroll",()=>$up.toggle($(window).scrollTop()>300));$up.on("click",()=>$("html,body").animate({scrollTop:0},300));
});
