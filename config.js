// ใส่ค่าจาก Supabase > Project Settings > API
// ใช้ได้เฉพาะ anon / publishable key เท่านั้น ห้ามใส่ service_role หรือ secret key
const CONFIG = {
  SUPABASE_URL: "https://pitylupgyrkjjfjrfhoq.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_caHlPCUuH6mNDusn68HTDw_7dGtVEN2",
  SCHOOL_NAME: "โรงเรียนของเรา",
  BUILDINGS: Array.from({ length: 19 }, (_, i) => `อาคาร ${i + 1}`),
  ROOMS: {
    "ห้องผู้หญิง": ["5/1", "5/2", "5/3", "5/4", "5/5", "5/6", "5/7", "5/8", "5/9", "5/10"],
    "ห้องโปรแกรม": ["5/11", "5/12", "5/14", "5/15"],
    "ห้องผู้ชาย": ["5/13", "5/16", "5/17"],
  },
  PROBLEMS: ["พัดลมเสีย", "โปรเจคเตอร์เสีย", "หลอดไฟเสีย", "ปลั๊กไฟ / สวิตช์ไฟ"],
};
