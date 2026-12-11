"use strict";

const sigapActions = {
  wash: { icon: "wash", color: "blue" },
  guidance: { icon: "clinic", color: "blue" },
  shoe: { icon: "shoe", color: "orange" },
  prepare: { icon: "food", color: "green" },
  nails: { icon: "nails", color: "purple" },
};

const sigapScenes = [
  {
    id: "hands",
    title: "Sebelum makan",
    situation: "Habis bermain di tanah, seorang anak hendak makan dengan tangan yang belum dicuci.",
    route: "Telur cacing menuju mulut",
    origin: { label: "Tangan kotor", icon: "hand" },
    destination: { label: "Mulut", icon: "mouth" },
    choices: [
      { label: "Bilas tangan dengan air", feedback: "Membilas dengan air membantu melepas kotoran. Pakai sabun untuk mencuci tangan sebelum makan." },
      { label: "Cuci tangan dengan sabun", correct: true, feedback: "Tangan bersih sebelum makan membantu memutus jalur telur cacing ke mulut." },
      { label: "Seka tangan dengan tisu", feedback: "Tisu bisa mengangkat kotoran yang terlihat. Cuci tangan dengan sabun sebelum menyentuh makanan." },
      { label: "Cuci tangan setelah makan", feedback: "Saat mulai makan, telur cacing dari tangan sudah bisa ikut tertelan. Cuci tangan dengan sabun sebelum makan." },
    ],
  },
  {
    id: "treatment",
    title: "Program obat cacing",
    situation: "Puskesmas mengadakan program pemberian obat cacing untuk murid. Apa yang sebaiknya dilakukan keluarga?",
    route: "Program pemberian obat cacing",
    origin: { label: "Puskesmas", icon: "clinic" },
    destination: { label: "Keluarga", icon: "family" },
    success: { title: "Langkah tepat!", target: "Tepat!" },
    choices: [
      { label: "Tunggu sampai ada keluhan", feedback: "Program ini dapat ditujukan juga untuk murid yang tidak mengeluh. Tanyakan kepada petugas apakah anak termasuk sasaran program." },
      { label: "Pakai jadwal tahun lalu", feedback: "Jadwal tahun ini bisa berbeda. Ikuti informasi terbaru dari petugas kesehatan." },
      { label: "Pakai jadwal dari internet", feedback: "Jadwal di internet belum tentu berlaku di daerahmu. Konfirmasi jadwal dan ketentuannya ke petugas kesehatan setempat." },
      { label: "Ikuti anjuran petugas kesehatan", correct: true, feedback: "Ikuti anjuran pemberian obat cacing dari petugas kesehatan agar sesuai dengan sasaran dan jadwal program setempat." },
    ],
  },
  {
    id: "soil",
    title: "Berjalan di tanah",
    situation: "Seorang anak akan melewati tanah yang mungkin mengandung larva cacing tambang. Apa yang sebaiknya dilakukan?",
    route: "Larva cacing tambang dapat masuk lewat kulit",
    origin: { label: "Tanah", icon: "soil" },
    destination: { label: "Kulit kaki", icon: "foot" },
    choices: [
      { label: "Pakai alas kaki", correct: true, feedback: "Alas kaki membantu mengurangi kontak kulit dengan tanah yang mungkin mengandung larva cacing tambang." },
      { label: "Pakai kaus kaki", feedback: "Kaus kaki saja kurang melindungi kulit saat berjalan di tanah. Gunakan alas kaki untuk membatasi kontak." },
      { label: "Pilih tanah yang tampak kering", feedback: "Tampilan tanah saja tidak menunjukkan apakah larva ada. Gunakan alas kaki saat berjalan di tanah." },
      { label: "Cuci kaki setelah berjalan", feedback: "Selama berjalan tanpa alas kaki, kulit sudah bersentuhan dengan tanah. Pakai alas kaki sejak awal." },
    ],
  },
  {
    id: "food",
    title: "Menyiapkan makanan",
    situation: "Bahan makanan terkena tanah. Apa yang perlu dilakukan sebelum dimakan?",
    route: "Telur cacing dapat tertelan lewat makanan",
    origin: { label: "Bahan makanan", icon: "raw" },
    destination: { label: "Mulut", icon: "mouth" },
    choices: [
      { label: "Seka permukaan dengan tisu", feedback: "Menyeka permukaan bisa mengangkat tanah yang tampak. Bahan makanan tetap perlu dicuci atau diolah dengan benar." },
      { label: "Buang bagian yang tampak kotor", feedback: "Telur cacing bisa menempel di bagian yang terlihat bersih. Bersihkan atau olah bahan makanan sebelum dimakan." },
      { label: "Cuci dan olah bahan makanan", correct: true, feedback: "Bersihkan atau olah bahan makanan dengan benar sebelum dimakan." },
      { label: "Pindahkan ke wadah bersih", feedback: "Wadah bersih membantu menjaga makanan tetap bersih setelah disiapkan. Telur yang sudah menempel perlu dibersihkan dari bahan makanan." },
    ],
  },
  {
    id: "nails",
    title: "Kotoran di sela kuku",
    situation: "Tanah sering terselip di bawah kuku yang panjang. Kebiasaan apa yang mencegah kotoran menumpuk?",
    route: "Telur cacing di tangan dapat tertelan",
    origin: { label: "Kuku kotor", icon: "nails" },
    destination: { label: "Mulut", icon: "mouth" },
    choices: [
      { label: "Rendam ujung jari", feedback: "Merendam jari bisa membantu melonggarkan kotoran. Memotong kuku rutin mengurangi tempat kotoran terselip." },
      { label: "Potong kuku secara rutin", correct: true, feedback: "Kuku pendek lebih mudah dibersihkan. Potong kuku secara rutin dan cuci tangan dengan sabun setelah bermain." },
      { label: "Sikat kuku saat tampak kotor", feedback: "Menyikat membantu membersihkan kotoran yang sudah masuk. Jaga kuku tetap pendek agar kotoran lebih sulit menumpuk saat bermain lagi." },
      { label: "Seka permukaan kuku", feedback: "Menyeka bagian atas kuku belum menjangkau kotoran di bawahnya. Kuku pendek lebih mudah dibersihkan." },
    ],
  },
];

const sigapPledges = [
  { action: "wash", label: "Cuci tangan", reminder: "Hari ini, cuci tangan dengan sabun sebelum makan." },
  { action: "guidance", label: "Cek jadwal obat cacing", reminder: "Hari ini, tanyakan jadwal obat cacing ke petugas kesehatan." },
  { action: "shoe", label: "Pakai alas kaki", reminder: "Hari ini, pakai alas kaki saat berjalan di luar ruangan." },
  { action: "prepare", label: "Bersihkan makanan", reminder: "Hari ini, cuci atau olah bahan makanan sebelum dimakan." },
  { action: "nails", label: "Potong kuku", reminder: "Hari ini, cek kukumu dan potong bila sudah panjang." },
];

const sigapSummary = [
  ["S", "Selalu cuci tangan dengan sabun."],
  ["I", "Ikuti anjuran pemberian obat cacing."],
  ["G", "Gunakan alas kaki ketika berada di luar ruangan."],
  ["A", "Amankan makanan dan minuman dari kontaminasi."],
  ["P", "Potong kuku secara rutin."],
];

const sigapTransmissionNote = "Cacing yang bergerak melambangkan jalur yang dipelajari. Telur beberapa jenis cacing dapat tertelan lewat tangan, makanan, atau air yang terkontaminasi. Larva cacing tambang dapat menembus kulit. Program pemberian obat membantu mengendalikan cacingan dan melengkapi kebiasaan menjaga kebersihan.";
