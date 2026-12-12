(() => {
  const cfg = window.MENEX_CONFIG || {};
  const base = String(cfg.API_BASE_URL || "").replace(/\/$/, "");
  const $ = (id) => document.getElementById(id);
  let token = sessionStorage.getItem("menex_token") || "";
  let me = null;
  const message = (id, text, good=false) => { const el=$(id); el.textContent=text; el.style.color=good?"#83d9a7":"#e7a4ba"; };
  async function api(path, body, auth=true) {
    if (!base || base.includes("YOUR-WORKER-NAME")) throw new Error("Önce config.js içindeki API_BASE_URL alanına Worker adresini yaz.");
    const headers={"Content-Type":"application/json"}; if(auth && token) headers.Authorization=`Bearer ${token}`;
    const res=await fetch(base+path,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)});
    let data={}; try{data=await res.json()}catch{}
    if(!res.ok || data.ok===false) throw new Error(data.error || `Sunucu hatası (${res.status})`);
    return data;
  }
  function showAuth(tab="login") { $("authView").classList.remove("hidden"); $("appView").classList.add("hidden"); document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===tab)); $("loginForm").classList.toggle("hidden",tab!=="login"); $("registerForm").classList.toggle("hidden",tab!=="register"); }
  function showApp(data) { me=data; $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); $("usernameLabel").textContent=data.user.username; $("profileName").textContent=data.user.username; $("profileUid").textContent=data.uid; $("balanceValue").textContent=Number(data.user.balance||0); $("roleValue").textContent=String(data.user.role||"user").toUpperCase(); $("adminPanel").classList.toggle("hidden",!data.admin); $("apiLabel").textContent=new URL(base).host; }
  async function refresh(){const d=await api("/me");showApp(d)}
  async function health(){try{await api("/health",undefined,false);$("serverDot").style.background="#72d6a0";$("serverText").textContent="Sunucu çevrimiçi";$("serverText").parentElement.classList.add("online")}catch(e){$("serverText").textContent="Sunucu yapılandırılmadı";$("serverDot").style.background="#d39a49";}}
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showAuth(b.dataset.tab)));
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();message("authMessage","Giriş yapılıyor...");try{const f=new FormData(e.currentTarget);const d=await api("/auth/login",{username:f.get("username"),password:f.get("password")},false);token=d.token;sessionStorage.setItem("menex_token",token);await refresh()}catch(err){message("authMessage",err.message)}});
  $("registerForm").addEventListener("submit",async e=>{e.preventDefault();message("authMessage","Hesap oluşturuluyor...");try{const f=new FormData(e.currentTarget);const d=await api("/auth/register",{username:f.get("username"),password:f.get("password"),referenceCode:f.get("referenceCode")},false);token=d.token;sessionStorage.setItem("menex_token",token);await refresh()}catch(err){message("authMessage",err.message)}});
  $("logoutBtn").addEventListener("click",async()=>{try{await api("/auth/logout",{})}catch{}token="";sessionStorage.removeItem("menex_token");showAuth()});
  $("keyForm").addEventListener("submit",async e=>{e.preventDefault();message("keyMessage","KEY oluşturuluyor...");try{const f=new FormData(e.currentTarget);const d=await api("/keys/create",{name:f.get("name"),durationDays:Number(f.get("durationDays")),limit:Number(f.get("limit")),note:f.get("note")});$("createdKeyValue").textContent=d.key;$("createdKey").classList.remove("hidden");message("keyMessage","KEY başarıyla oluşturuldu.",true);await refresh()}catch(err){message("keyMessage",err.message)}});
  $("copyKey").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("createdKeyValue").textContent);$("copyKey").textContent="Kopyalandı"}catch{message("keyMessage","Tarayıcı kopyalamaya izin vermedi.")}});
  const adminSubmit=(id,path,make)=>$(id).addEventListener("submit",async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget);await api(path,make(f));message("adminMessage","İşlem başarıyla tamamlandı.",true)}catch(err){message("adminMessage",err.message)}});
  adminSubmit("refForm","/admin/references",f=>({code:f.get("code"),maxUses:Number(f.get("maxUses"))}));
  adminSubmit("balanceForm","/admin/users/balance",f=>({uid:f.get("uid"),balance:Number(f.get("balance"))}));
  adminSubmit("banForm","/admin/users/ban",f=>({uid:f.get("uid"),banned:f.get("banned")==="true"}));
  adminSubmit("revokeForm","/admin/keys/revoke",f=>({key:f.get("key")}));
  adminSubmit("resetForm","/admin/keys/hwid-reset",f=>({key:f.get("key")}));
  // Discourage casual context-menu inspection only. This is not a security boundary.
  document.addEventListener("contextmenu",e=>e.preventDefault());
  health(); if(token) refresh().catch(()=>{token="";sessionStorage.removeItem("menex_token");showAuth()});
})();
