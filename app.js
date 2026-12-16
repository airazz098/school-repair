const sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const portal = document.body.dataset.portal;
const app = document.getElementById("app");
const STATUS = { pending: "รอตรวจสอบ", assigned: "มอบหมายแล้ว", in_progress: "กำลังซ่อม", done: "ซ่อมเสร็จ", rejected: "ไม่รับเรื่อง" };
const URGENCY = { normal: "ทั่วไป", urgent: "เร่งด่วน", danger: "อันตราย" };
const ROLES = { reporter: "ผู้แจ้ง", technician: "ช่าง", admin: "แอดมิน", banned: "ระงับการใช้งาน" };
const ERRORS = {
  "Invalid login credentials": "เลขประจำตัวหรือรหัสผ่านไม่ถูกต้อง",
  "User already registered": "เลขประจำตัวนี้สมัครไว้แล้ว",
  "Database error saving new user": "สมัครไม่สำเร็จ ลองใหม่อีกครั้ง",
  "daily limit": "วันนี้แจ้งครบ 15 เรื่องแล้ว",
  "invalid status": "สถานะเรื่องนี้เปลี่ยนไปแล้ว ลองรีเฟรช",
  "not allowed": "คุณไม่มีสิทธิ์ทำรายการนี้",
};
// Supabase login ด้วยอีเมล จึงแปลงเลขประจำตัวเป็นอีเมลภายใน และเติมรหัสผ่านให้ยาวพอ
const DOMAIN = "@users.school-repair.app";
const loginName = email => /^t-[0-9a-f]{32}@/.test(email) ? "อาจารย์ (เข้าด้วยชื่อ-นามสกุล)" : email.replaconst sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const portal = document.body.dataset.portal;
const app = document.getElementById("app");
const STATUS = { pending: "รอตรวจสอบ", assigned: "มอบหมายแล้ว", in_progress: "กำลังซ่อม", done: "ซ่อมเสร็จ", rejected: "ไม่รับเรื่อง" };
const URGENCY = { normal: "ทั่วไป", urgent: "เร่งด่วน", danger: "อันตราย" };
const ROLES = { reporter: "ผู้แจ้ง", technician: "ช่าง", admin: "แอดมิน", banned: "ระงับการใช้งาน" };
const ERRORS = {
  "Invalid login credentials": "เลขประจำตัวหรือรหัสผ่านไม่ถูกต้อง",
  "User already registered": "เลขประจำตัวนี้สมัครไว้แล้ว",
  "Database error saving new user": "สมัครไม่สำเร็จ ลองใหม่อีกครั้ง",
  "daily limit": "วันนี้แจ้งครบ 15 เรื่องแล้ว",
  "invalid status": "สถานะเรื่องนี้เปลี่ยนไปแล้ว ลองรีเฟรช",
  "not allowed": "คุณไม่มีสิทธิ์ทำรายการนี้",
};
// Supabase login ด้วยอีเมล จึงแปลงเลขประจำตัวเป็นอีเมลภายใน และเติมรหัสผ่านให้ยาวพอ
const DOMAIN = "@users.school-repair.app";
const loginName = email => /^t-[0-9a-f]{32}@/.test(email) ? "อาจารย์ (เข้าด้วยชื่อ-นามสกุล)" : email.replace(DOMAIN, "");
// ชื่อผู้ใช้ / เลขประจำตัว ใช้ตรงๆ ส่วนชื่อ-นามสกุลแปลงเป็นรหัสก่อน เพราะอีเมลใส่ภาษาไทยไม่ได้
async function toEmail(id) {
  id = id.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  if (/^[a-z0-9_]+$/.test(id)) return id + DOMAIN;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
  return "t-" + Array.from(new Uint8Array(buf).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("") + DOMAIN;
}
let me, tickets = [], users = [], tab, filterStatus = "", search = "";

// สร้าง element โดยใส่ข้อความแบบ text เสมอ (กัน XSS)
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat(Infinity).filter(k => k !== null && k !== false && k !== undefined));
  return e;
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = ERRORS[msg] || msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3500);
}
function logo() {
  const d = h("div", { className: "logo" });
  d.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>';
  return d;
}
const field = (label, input) => [h("label", {}, label), input];
const options = (map, value) => Object.entries(map).map(([k, t]) => h("option", { value: k, selected: k === value }, t));
const date = s => new Date(s).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });

function authView(signup = false) {
  const staff = portal === "staff";
  const user = h("input", { required: true, autocomplete: "username", autocapitalize: "none" });
  const pass = h("input", { type: "password", required: true, minLength: signup ? 5 : 1, maxLength: 60, autocomplete: signup ? "new-password" : "current-password" });
  const eye = h("button", { type: "button", className: "eye", onclick: () => {
    pass.type = pass.type === "password" ? "text" : "password";
    eye.textContent = pass.type === "password" ? "แสดง" : "ซ่อน";
  } }, "แสดง");
  const name = h("input", { required: true, maxLength: 120 });
  const type = h("select", {}, options({ student: "นักเรียน", teacher: "อาจารย์" }));
  const userLabel = h("label", {});
  const setRule = () => {
    userLabel.textContent = staff ? "ชื่อผู้ใช้ หรือ ชื่อ-นามสกุล" : !signup ? "เลขประจำตัวนักเรียน / ชื่อ-นามสกุลอาจารย์" : "เลขประจำตัวนักเรียน (5 หลัก)";
    if (!signup) return;
    const teacher = type.value === "teacher";
    userLabel.hidden = user.hidden = user.disabled = teacher;
    user.pattern = "[0-9]{5}";
    user.title = "ตัวเลข 5 หลัก";
  };
  type.onchange = setRule; setRule();
  const btn = h("button", { className: "primary wide" }, signup ? "สมัครสมาชิก" : "เข้าสู่ระบบ");
  const form = h("form", { className: "card" },
    h("div", { className: "seg" },
      h("a", { href: "index.html", className: staff ? "" : "on" }, "นักเรียน / อาจารย์"),
      h("a", { href: "staff.html", className: staff ? "on" : "" }, "แอดมิน / ทีมช่าง")),
    signup && [field("ชื่อ-นามสกุล", name), field("ฉันเป็น", type)],
    userLabel, user, field(signup ? "รหัสผ่าน (5 ตัวขึ้นไป)" : "รหัสผ่าน", h("div", { className: "pass" }, pass, eye)),
    btn,
    !staff && h("button", { type: "button", className: "link", onclick: () => authView(!signup) },
      signup ? "มีบัญชีแล้ว เข้าสู่ระบบ" : "ยังไม่มีบัญชี สมัครสมาชิก"));
  form.onsubmit = async ev => {
    ev.preventDefault(); btn.disabled = true;
    const cred = { email: await toEmail(signup && type.value === "teacher" ? name.value : user.value), password: "sr#" + pass.value };
    const { data, error } = signup
      ? await sb.auth.signUp({ ...cred, options: { data: { full_name: name.value.trim(), user_type: type.value } } })
      : await sb.auth.signInWithPassword(cred);
    btn.disabled = false;
    if (error) return toast(error.message);
    if (!data.session) return toast("สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ");
    start();
  };
  app.replaceChildren(h("div", { className: "auth" }, logo(),
    h("h1", {}, "ระบบแจ้งซ่อม"), h("p", { className: "muted center" }, CONFIG.SCHOOL_NAME), form));
}

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return authView();
  const { data, error } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
  if (error) { authView(); return toast(error.message); }
  me = data;
  if (me.role === "banned") { await sb.auth.signOut(); authView(); return toast("บัญชีนี้ถูกระงับ ติดต่อแอดมิน"); }
  const staff = me.role !== "reporter";
  if (staff !== (portal === "staff")) return location.replace(staff ? "staff.html" : "index.html");
  tab = "list";
  await refresh();
}

async function fetchAll(table) {
  let all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").order("created_at", { ascending: false }).range(from, from + 999);
    if (error) { toast(error.message); return all; }
    all = all.concat(data);
    if (data.length < 1000) return all;
  }
}
async function refresh() {
  tickets = await fetchAll("tickets");
  if (me.role === "admin") users = await fetchAll("profiles");
  render();
}
async function rpc(name, args, ok) {
  const { error } = await sb.rpc(name, args);
  if (error) { toast(error.message); return false; }
  toast(ok); await refresh(); return true;
}

// ย่อรูปในเครื่องก่อนอัปโหลด ประหยัดพื้นที่และลบพิกัด GPS ออกจากรูป
async function upload(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = h("canvas", { width: bmp.width * s, height: bmp.height * s });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.8));
  const path = `${me.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}
async function showPhoto(path) {
  const w = window.open();
  const { data, error } = await sb.storage.from("photos").createSignedUrl(path, 120);
  if (error) { w?.close(); return toast(error.message); }
  w ? (w.location = data.signedUrl) : (location.href = data.signedUrl);
}

function ticketCard(t) {
  const acts = [h("button", { onclick: () => showPhoto(t.photo_path) }, "ดูรูป"),
    t.after_photo_path && h("button", { onclick: () => showPhoto(t.after_photo_path) }, "รูปหลังซ่อม")];
  const open = ["pending", "assigned", "in_progress"].includes(t.status);
  if (me.role === "admin" && open) {
    const techs = users.filter(u => u.role === "technician");
    const sel = h("select", {}, h("option", { value: "" }, techs.length ? "เลือกช่าง..." : "ยังไม่มีบัญชีช่าง"),
      techs.map(u => h("option", { value: u.id, selected: u.id === t.technician_id }, u.full_name)));
    acts.push(sel,
      h("button", { className: "primary", onclick: () => sel.value ? rpc("assign_ticket", { p_id: t.id, p_tech: sel.value }, "มอบหมายแล้ว") : toast("เลือกช่างก่อน") }, "มอบหมาย"),
      h("button", { className: "danger", onclick: () => { const r = prompt("เหตุผลที่ไม่รับเรื่องนี้"); if (r?.trim()) rpc("reject_ticket", { p_id: t.id, p_reason: r }, "ปิดเรื่องแล้ว"); } }, "ไม่รับเรื่อง"));
  }
  if (me.role === "technician" && t.status === "assigned")
    acts.push(h("button", { className: "primary", onclick: () => rpc("start_ticket", { p_id: t.id }, "เริ่มซ่อมแล้ว") }, "เริ่มซ่อม"));
  if (me.role === "technician" && t.status === "in_progress") {
    const file = h("input", { type: "file", accept: "image/*", hidden: true });
    const b = h("button", { className: "primary", onclick: () => file.click() }, "ถ่ายรูปและปิดงาน");
    file.onchange = async () => {
      if (!file.files[0]) return;
      const note = prompt("ซ่อมอะไรไปบ้าง (เว้นว่างได้)"); if (note === null) { file.value = ""; return; }
      b.disabled = true;
      try { await rpc("finish_ticket", { p_id: t.id, p_note: note, p_photo: await upload(file.files[0]) }, "ปิดงานแล้ว"); }
      catch (e) { toast(e.message); }
      b.disabled = false; file.value = "";
    };
    acts.push(b, file);
  }
  const who = id => users.find(u => u.id === id)?.full_name;
  return h("div", { className: "card ticket" },
    h("div", { className: "top" },
      h("div", {}, h("h3", {}, t.title), h("div", { className: "meta" }, `#${t.id} · ${t.building} · ${t.room} · ${date(t.created_at)}`)),
      h("span", { className: "badge " + t.status }, STATUS[t.status])),
    t.urgency !== "normal" && h("div", { style: "margin-top:8px" }, h("span", { className: "badge " + t.urgency }, URGENCY[t.urgency])),
    t.detail && h("p", {}, t.detail),
    me.role === "admin" && h("p", { className: "meta" }, `ผู้แจ้ง: ${who(t.reporter_id) || "-"}` + (t.technician_id ? ` · ช่าง: ${who(t.technician_id) || "-"}` : "")),
    t.note && h("p", { className: "note" }, t.note),
    h("div", { className: "actions" }, acts));
}

function listView() {
  const box = h("div");
  const draw = () => {
    const q = search.toLowerCase();
    const rows = tickets.filter(t => (!filterStatus || t.status === filterStatus) &&
      `#${t.id} ${t.title} ${t.detail} ${t.building} ${t.room}`.toLowerCase().includes(q));
    box.replaceChildren(...(rows.length ? rows.map(ticketCard) : [h("p", { className: "empty" }, "ไม่มีรายการ")]));
  };
  draw();
  return [h("div", { className: "filters" },
    h("input", { placeholder: "ค้นหา...", value: search, oninput: e => { search = e.target.value; draw(); } }),
    h("select", { onchange: e => { filterStatus = e.target.value; draw(); } }, options({ "": "ทุกสถานะ", ...STATUS }, filterStatus))), box];
}

function formView() {
  const pick = (label, items) => h("select", { required: true }, h("option", { value: "" }, label), items);
  const opt = v => h("option", {}, v);
  const title = pick("เลือกปัญหา...", CONFIG.PROBLEMS.map(opt));
  const building = pick("เลือกอาคาร...", CONFIG.BUILDINGS.map(opt));
  const level = pick("ชั้น...", CONFIG.LEVELS.map(l => h("option", { value: "ม." + l }, "ม." + l)));
  const num = pick("ห้อง...", []);
  const fillNum = () => {
    const l = level.value.replace("ม.", "");
    const keep = num.value;
    num.replaceChildren(h("option", { value: "" }, "ห้อง..."),
      ...CONFIG.CLASSROOMS.map(n => h("option", { value: String(n), selected: String(n) === keep }, l ? `${l}/${n}` : `/${n}`)));
  };
  level.onchange = fillNum; fillNum();
  const room = h("div", { className: "two" }, level, num);
  const urgency = h("select", {}, options(URGENCY));
  const detail = h("textarea", { maxLength: 2000, placeholder: "รายละเอียดเพิ่มเติม (ไม่บังคับ)" });
  const file = h("input", { type: "file", accept: "image/*", required: true });
  const btn = h("button", { className: "primary wide" }, "ส่งเรื่อง");
  const form = h("form", { className: "card" },
    field("อะไรพัง", title), field("อาคาร", building), field("ห้อง / จุด", room),
    field("ความเร่งด่วน", urgency), field("รายละเอียด", detail), field("รูปถ่าย", file), btn);
  form.onsubmit = async ev => {
    ev.preventDefault(); btn.disabled = true;
    try {
      const p_photo = await upload(file.files[0]);
      tab = "list";
      if (!await rpc("create_ticket", { p_title: title.value, p_detail: detail.value, p_building: building.value, p_room: level.value + "/" + num.value, p_urgency: urgency.value, p_photo }, "ส่งเรื่องแล้ว")) tab = "new";
    } catch (e) { toast(e.message); }
    btn.disabled = false;
  };
  return form;
}

function statsView() {
  const count = f => tickets.filter(f).length;
  const done = tickets.filter(t => t.status === "done");
  const avg = done.length ? (done.reduce((s, t) => s + (new Date(t.done_at) - new Date(t.created_at)), 0) / done.length / 864e5).toFixed(1) : "-";
  const by = {}; tickets.filter(t => t.status !== "rejected").forEach(t => by[t.room] = (by[t.room] || 0) + 1);
  const max = Math.max(1, ...Object.values(by));
  const tile = (n, l) => h("div", { className: "card" }, h("b", {}, String(n)), h("span", { className: "muted" }, l));
  return [h("div", { className: "stats" },
      tile(tickets.length, "เรื่องทั้งหมด"),
      tile(count(t => t.status === "pending"), "รอตรวจสอบ"),
      tile(count(t => ["assigned", "in_progress"].includes(t.status)), "กำลังดำเนินการ"),
      tile(done.length, "ซ่อมเสร็จ"), tile(avg, "วันเฉลี่ยจนซ่อมเสร็จ")),
    h("div", { className: "card" }, h("b", {}, "จำนวนเรื่องแยกตามห้อง"),
      Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) =>
        h("div", { className: "bar" }, h("span", {}, k), h("div", {}, h("i", { style: `width:${n / max * 100}%` })), h("span", {}, String(n)))),
      !tickets.length && h("p", { className: "muted" }, "ยังไม่มีข้อมูล"))];
}

function usersView() {
  return h("div", { className: "card" },
    h("b", {}, "ผู้ใช้ทั้งหมด"), h("p", { className: "meta" }, "เพิ่มช่าง: ให้ช่างสมัครที่หน้านักเรียน/อาจารย์ก่อน แล้วเปลี่ยนบทบาทเป็น “ช่าง” ที่นี่"),
    users.map(u => h("div", { className: "user" },
      h("span", {}, u.full_name, h("div", { className: "meta" }, loginName(u.email))),
      u.id === me.id ? h("span", { className: "badge", style: "flex:0;min-width:0" }, "คุณ") :
      h("select", { onchange: e => confirm(`เปลี่ยน ${u.full_name} เป็น “${ROLES[e.target.value]}” ?`) ? rpc("set_role", { p_user: u.id, p_role: e.target.value }, "บันทึกแล้ว") : render() }, options(ROLES, u.role)))));
}

function render() {
  const tabs = me.role === "admin" ? { list: "รายการแจ้งซ่อม", stats: "ภาพรวม", users: "ผู้ใช้" }
    : me.role === "technician" ? { list: "งานของฉัน" } : { list: "เรื่องที่ฉันแจ้ง", new: "+ แจ้งของพัง" };
  const view = { list: listView, new: formView, stats: statsView, users: usersView }[tab]();
  app.replaceChildren(
    h("header", {}, h("div", {},
      h("span", {}, h("b", {}, "ระบบแจ้งซ่อม"), h("small", {}, `${me.full_name} · ${ROLES[me.role]}`)),
      h("button", { onclick: async () => { await sb.auth.signOut(); location.reload(); } }, "ออกจากระบบ"))),
    h("div", { className: "wrap" },
      h("nav", {}, Object.entries(tabs).map(([k, t]) => h("button", { className: k === tab ? "on" : "", onclick: () => { tab = k; k === "new" ? render() : refresh(); } }, t))),
      view));
}

start();
ce(DOMAIN, "");
// ชื่อผู้ใช้ / เลขประจำตัว ใช้ตรงๆ ส่วนชื่อ-นามสกุลแปลงเป็นรหัสก่อน เพราะอีเมลใส่ภาษาไทยไม่ได้
async function toEmail(id) {
  id = id.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  if (/^[a-z0-9_]+$/.test(id)) return id + DOMAIN;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
  return "t-" + Array.from(new Uint8Array(buf).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("") + DOMAIN;
}
let me, tickets = [], users = [], tab, filterStatus = "", search = "";

// สร้าง element โดยใส่ข้อความแบบ text เสมอ (กัน XSS)
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat(Infinity).filter(k => k !== null && k !== false && k !== undefined));
  return e;
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = ERRORS[msg] || msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3500);
}
function logo() {
  const d = h("div", { className: "logo" });
  d.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>';
  return d;
}
const field = (label, input) => [h("label", {}, label), input];
const options = (map, value) => Object.entries(map).map(([k, t]) => h("option", { value: k, selected: k === value }, t));
const date = s => new Date(s).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });

function authView(signup = false) {
  const staff = portal === "staff";
  const user = h("input", { required: true, autocomplete: "username", autocapitalize: "none" });
  const pass = h("input", { type: "password", required: true, minLength: signup ? 5 : 1, maxLength: 60, autocomplete: signup ? "new-password" : "current-password" });
  const eye = h("button", { type: "button", className: "eye", onclick: () => {
    pass.type = pass.type === "password" ? "text" : "password";
    eye.textContent = pass.type === "password" ? "แสดง" : "ซ่อน";
  } }, "แสดง");
  const name = h("input", { required: true, maxLength: 120 });
  const type = h("select", {}, options({ student: "นักเรียน", teacher: "อาจารย์" }));
  const userLabel = h("label", {});
  const setRule = () => {
    userLabel.textContent = staff ? "ชื่อผู้ใช้ หรือ ชื่อ-นามสกุล" : !signup ? "เลขประจำตัวนักเรียน / ชื่อ-นามสกุลอาจารย์" : "เลขประจำตัวนักเรียน (5 หลัก)";
    if (!signup) return;
    const teacher = type.value === "teacher";
    userLabel.hidden = user.hidden = user.disabled = teacher;
    user.pattern = "[0-9]{5}";
    user.title = "ตัวเลข 5 หลัก";
  };
  type.onchange = setRule; setRule();
  const btn = h("button", { className: "primary wide" }, signup ? "สมัครสมาชิก" : "เข้าสู่ระบบ");
  const form = h("form", { className: "card" },
    h("div", { className: "seg" },
      h("a", { href: "index.html", className: staff ? "" : "on" }, "นักเรียน / อาจารย์"),
      h("a", { href: "staff.html", className: staff ? "on" : "" }, "แอดมิน / ทีมช่าง")),
    signup && [field("ชื่อ-นามสกุล", name), field("ฉันเป็น", type)],
    userLabel, user, field(signup ? "รหัสผ่าน (5 ตัวขึ้นไป)" : "รหัสผ่าน", h("div", { className: "pass" }, pass, eye)),
    btn,
    !staff && h("button", { type: "button", className: "link", onclick: () => authView(!signup) },
      signup ? "มีบัญชีแล้ว เข้าสู่ระบบ" : "ยังไม่มีบัญชี สมัครสมาชิก"));
  form.onsubmit = async ev => {
    ev.preventDefault(); btn.disabled = true;
    const cred = { email: await toEmail(signup && type.value === "teacher" ? name.value : user.value), password: "sr#" + pass.value };
    const { data, error } = signup
      ? await sb.auth.signUp({ ...cred, options: { data: { full_name: name.value.trim(), user_type: type.value } } })
      : await sb.auth.signInWithPassword(cred);
    btn.disabled = false;
    if (error) return toast(error.message);
    if (!data.session) return toast("สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ");
    start();
  };
  app.replaceChildren(h("div", { className: "auth" }, logo(),
    h("h1", {}, "ระบบแจ้งซ่อม"), h("p", { className: "muted center" }, CONFIG.SCHOOL_NAME), form));
}

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return authView();
  const { data, error } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
  if (error) { authView(); return toast(error.message); }
  me = data;
  if (me.role === "banned") { await sb.auth.signOut(); authView(); return toast("บัญชีนี้ถูกระงับ ติดต่อแอดมิน"); }
  const staff = me.role !== "reporter";
  if (staff !== (portal === "staff")) return location.replace(staff ? "staff.html" : "index.html");
  tab = "list";
  await refresh();
}

async function fetchAll(table) {
  let all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").order("created_at", { ascending: false }).range(from, from + 999);
    if (error) { toast(error.message); return all; }
    all = all.concat(data);
    if (data.length < 1000) return all;
  }
}
async function refresh() {
  tickets = await fetchAll("tickets");
  if (me.role === "admin") users = await fetchAll("profiles");
  render();
}
async function rpc(name, args, ok) {
  const { error } = await sb.rpc(name, args);
  if (error) { toast(error.message); return false; }
  toast(ok); await refresh(); return true;
}

// ย่อรูปในเครื่องก่อนอัปโหลด ประหยัดพื้นที่และลบพิกัด GPS ออกจากรูป
async function upload(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = h("canvas", { width: bmp.width * s, height: bmp.height * s });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.8));
  const path = `${me.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}
async function showPhoto(path) {
  const w = window.open();
  const { data, error } = await sb.storage.from("photos").createSignedUrl(path, 120);
  if (error) { w?.close(); return toast(error.message); }
  w ? (w.location = data.signedUrl) : (location.href = data.signedUrl);
}

function ticketCard(t) {
  const acts = [h("button", { onclick: () => showPhoto(t.photo_path) }, "ดูรูป"),
    t.after_photo_path && h("button", { onclick: () => showPhoto(t.after_photo_path) }, "รูปหลังซ่อม")];
  const open = ["pending", "assigned", "in_progress"].includes(t.status);
  if (me.role === "admin" && open) {
    const techs = users.filter(u => u.role === "technician");
    const sel = h("select", {}, h("option", { value: "" }, techs.length ? "เลือกช่าง..." : "ยังไม่มีบัญชีช่าง"),
      techs.map(u => h("option", { value: u.id, selected: u.id === t.technician_id }, u.full_name)));
    acts.push(sel,
      h("button", { className: "primary", onclick: () => sel.value ? rpc("assign_ticket", { p_id: t.id, p_tech: sel.value }, "มอบหมายแล้ว") : toast("เลือกช่างก่อน") }, "มอบหมาย"),
      h("button", { className: "danger", onclick: () => { const r = prompt("เหตุผลที่ไม่รับเรื่องนี้"); if (r?.trim()) rpc("reject_ticket", { p_id: t.id, p_reason: r }, "ปิดเรื่องแล้ว"); } }, "ไม่รับเรื่อง"));
  }
  if (me.role === "technician" && t.status === "assigned")
    acts.push(h("button", { className: "primary", onclick: () => rpc("start_ticket", { p_id: t.id }, "เริ่มซ่อมแล้ว") }, "เริ่มซ่อม"));
  if (me.role === "technician" && t.status === "in_progress") {
    const file = h("input", { type: "file", accept: "image/*", hidden: true });
    const b = h("button", { className: "primary", onclick: () => file.click() }, "ถ่ายรูปและปิดงาน");
    file.onchange = async () => {
      if (!file.files[0]) return;
      const note = prompt("ซ่อมอะไรไปบ้าง (เว้นว่างได้)"); if (note === null) { file.value = ""; return; }
      b.disabled = true;
      try { await rpc("finish_ticket", { p_id: t.id, p_note: note, p_photo: await upload(file.files[0]) }, "ปิดงานแล้ว"); }
      catch (e) { toast(e.message); }
      b.disabled = false; file.value = "";
    };
    acts.push(b, file);
  }
  const who = id => users.find(u => u.id === id)?.full_name;
  return h("div", { className: "card ticket" },
    h("div", { className: "top" },
      h("div", {}, h("h3", {}, t.title), h("div", { className: "meta" }, `#${t.id} · ${t.building} · ${t.room} · ${date(t.created_at)}`)),
      h("span", { className: "badge " + t.status }, STATUS[t.status])),
    t.urgency !== "normal" && h("div", { style: "margin-top:8px" }, h("span", { className: "badge " + t.urgency }, URGENCY[t.urgency])),
    t.detail && h("p", {}, t.detail),
    me.role === "admin" && h("p", { className: "meta" }, `ผู้แจ้ง: ${who(t.reporter_id) || "-"}` + (t.technician_id ? ` · ช่าง: ${who(t.technician_id) || "-"}` : "")),
    t.note && h("p", { className: "note" }, t.note),
    h("div", { className: "actions" }, acts));
}

function listView() {
  const box = h("div");
  const draw = () => {
    const q = search.toLowerCase();
    const rows = tickets.filter(t => (!filterStatus || t.status === filterStatus) &&
      `#${t.id} ${t.title} ${t.detail} ${t.building} ${t.room}`.toLowerCase().includes(q));
    box.replaceChildren(...(rows.length ? rows.map(ticketCard) : [h("p", { className: "empty" }, "ไม่มีรายการ")]));
  };
  draw();
  return [h("div", { className: "filters" },
    h("input", { placeholder: "ค้นหา...", value: search, oninput: e => { search = e.target.value; draw(); } }),
    h("select", { onchange: e => { filterStatus = e.target.value; draw(); } }, options({ "": "ทุกสถานะ", ...STATUS }, filterStatus))), box];
}

function formView() {
  const pick = (label, items) => h("select", { required: true }, h("option", { value: "" }, label), items);
  const opt = v => h("option", {}, v);
  const title = pick("เลือกปัญหา...", CONFIG.PROBLEMS.map(opt));
  const building = pick("เลือกอาคาร...", CONFIG.BUILDINGS.map(opt));
  const level = pick("ชั้น...", CONFIG.LEVELS.map(l => h("option", { value: "ม." + l }, "ม." + l)));
  const num = pick("ห้อง...", []);
  const fillNum = () => {
    const l = level.value.replace("ม.", "");
    const keep = num.value;
    num.replaceChildren(h("option", { value: "" }, "ห้อง..."),
      ...CONFIG.CLASSROOMS.map(n => h("option", { value: String(n), selected: String(n) === keep }, l ? `${l}/${n}` : `/${n}`)));
  };
  level.onchange = fillNum; fillNum();
  const room = h("div", { className: "two" }, level, num);
  const urgency = h("select", {}, options(URGENCY));
  const detail = h("textarea", { maxLength: 2000, placeholder: "รายละเอียดเพิ่มเติม (ไม่บังคับ)" });
  const file = h("input", { type: "file", accept: "image/*", required: true });
  const btn = h("button", { className: "primary wide" }, "ส่งเรื่อง");
  const form = h("form", { className: "card" },
    field("อะไรพัง", title), field("อาคาร", building), field("ห้อง / จุด", room),
    field("ความเร่งด่วน", urgency), field("รายละเอียด", detail), field("รูปถ่าย", file), btn);
  form.onsubmit = async ev => {
    ev.preventDefault(); btn.disabled = true;
    try {
      const p_photo = await upload(file.files[0]);
      tab = "list";
      if (!await rpc("create_ticket", { p_title: title.value, p_detail: detail.value, p_building: building.value, p_room: level.value + "/" + num.value, p_urgency: urgency.value, p_photo }, "ส่งเรื่องแล้ว")) tab = "new";
    } catch (e) { toast(e.message); }
    btn.disabled = false;
  };
  return form;
}

function statsView() {
  const count = f => tickets.filter(f).length;
  const done = tickets.filter(t => t.status === "done");
  const avg = done.length ? (done.reduce((s, t) => s + (new Date(t.done_at) - new Date(t.created_at)), 0) / done.length / 864e5).toFixed(1) : "-";
  const by = {}; tickets.filter(t => t.status !== "rejected").forEach(t => by[t.room] = (by[t.room] || 0) + 1);
  const max = Math.max(1, ...Object.values(by));
  const tile = (n, l) => h("div", { className: "card" }, h("b", {}, String(n)), h("span", { className: "muted" }, l));
  return [h("div", { className: "stats" },
      tile(tickets.length, "เรื่องทั้งหมด"),
      tile(count(t => t.status === "pending"), "รอตรวจสอบ"),
      tile(count(t => ["assigned", "in_progress"].includes(t.status)), "กำลังดำเนินการ"),
      tile(done.length, "ซ่อมเสร็จ"), tile(avg, "วันเฉลี่ยจนซ่อมเสร็จ")),
    h("div", { className: "card" }, h("b", {}, "จำนวนเรื่องแยกตามห้อง"),
      Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) =>
        h("div", { className: "bar" }, h("span", {}, k), h("div", {}, h("i", { style: `width:${n / max * 100}%` })), h("span", {}, String(n)))),
      !tickets.length && h("p", { className: "muted" }, "ยังไม่มีข้อมูล"))];
}

function usersView() {
  return h("div", { className: "card" },
    h("b", {}, "ผู้ใช้ทั้งหมด"), h("p", { className: "meta" }, "เพิ่มช่าง: ให้ช่างสมัครที่หน้านักเรียน/อาจารย์ก่อน แล้วเปลี่ยนบทบาทเป็น “ช่าง” ที่นี่"),
    users.map(u => h("div", { className: "user" },
      h("span", {}, u.full_name, h("div", { className: "meta" }, loginName(u.email))),
      u.id === me.id ? h("span", { className: "badge", style: "flex:0;min-width:0" }, "คุณ") :
      h("select", { onchange: e => confirm(`เปลี่ยน ${u.full_name} เป็น “${ROLES[e.target.value]}” ?`) ? rpc("set_role", { p_user: u.id, p_role: e.target.value }, "บันทึกแล้ว") : render() }, options(ROLES, u.role)))));
}

function render() {
  const tabs = me.role === "admin" ? { list: "รายการแจ้งซ่อม", stats: "ภาพรวม", users: "ผู้ใช้" }
    : me.role === "technician" ? { list: "งานของฉัน" } : { list: "เรื่องที่ฉันแจ้ง", new: "+ แจ้งของพัง" };
  const view = { list: listView, new: formView, stats: statsView, users: usersView }[tab]();
  app.replaceChildren(
    h("header", {}, h("div", {},
      h("span", {}, h("b", {}, "ระบบแจ้งซ่อม"), h("small", {}, `${me.full_name} · ${ROLES[me.role]}`)),
      h("button", { onclick: async () => { await sb.auth.signOut(); location.reload(); } }, "ออกจากระบบ"))),
    h("div", { className: "wrap" },
      h("nav", {}, Object.entries(tabs).map(([k, t]) => h("button", { className: k === tab ? "on" : "", onclick: () => { tab = k; k === "new" ? render() : refresh(); } }, t))),
      view));
}

start();
