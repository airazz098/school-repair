const CONFIG = {
  SUPABASE_URL: "https://pitylupgyrkjjfjrfhoq.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_caHlPCUuH6mNDusn68HTDw_7dGtVEN2",
  SCHOOL_NAME: "โรงเรียนของเรา",
  BUILDINGS: Array.from({ length: 19 }, (_, i) => `อาคาร ${i + 1}`),
  LEVELS: [1, 2, 3, 4, 5, 6],
  CLASSROOMS: Array.from({ length: 17 }, (_, i) => i + 1),
  PROBLEMS: ["พัดลมเสีย", "โปรเจคเตอร์เสีย", "หลอดไฟเสีย", "ปลั๊กไฟ / สวิตช์ไฟ"],
};
