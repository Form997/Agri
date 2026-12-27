'use strict';
/* =========================================================
   ĐẠI TU BỔ KHO TRI THỨC ĐA NHÂN TỐ & DỊCH TỄ HỌC (28 NGUỒN KHOA HỌC)
   8 Nhóm Nhân Tố Đầu Vào (76 nơ-ron) -> 34 Lớp Chẩn Đoán & Dự Báo:
     ① Cây trồng & Thời vụ (14)
     ② Giai đoạn sinh trưởng (4)
     ③ Hình thế khí hậu WMO-134 / FAO-56 / IMHEN (5)
     ④ Đất – Giá thể & Nước tưới (5)
     ⑤ Chế độ Dinh dưỡng & Phân bón (5)
     ⑥ Canh tác – Mật độ & Phòng hộ IPM (5)
     ⑦ Lịch thu hoạch – Cách ly & Lưu gốc (4)
     ⑧ Triệu chứng bệnh học & Sâu hại thực địa (34)
   ========================================================= */

const SCIENTIFIC_SOURCES = [
  { id: 'WMO134', cat: 'Quy chuẩn Khí tượng Quốc tế', authors: 'World Meteorological Organization (WMO – C.J. Stigter Ed.)', year: 2010,
    title: 'Guide to Agricultural Meteorological Practices (GAMP), WMO-No. 134', venue: 'WMO, Geneva (Chuẩn khí tượng bảo vệ thực vật, LWD & GDD)' },
  { id: 'FAO56', cat: 'Quy chuẩn FAO Quốc tế', authors: 'Allen, R. G., Pereira, L. S., Raes, D., & Smith, M.', year: 1998,
    title: 'Crop Evapotranspiration – Guidelines for Computing Crop Water Requirements (FAO Paper No. 56)', venue: 'FAO, Rome (Chuẩn bốc thoát hơi nước ETo & VPD)' },
  { id: 'IMHEN_VN', cat: 'Khí tượng Quốc gia VN', authors: 'Viện Khoa học Khí tượng Thủy văn & Biến đổi khí hậu (IMHEN)', year: 2022,
    title: 'Phân vùng Khí hậu Nông nghiệp Việt Nam & Đánh giá tác động cực đoan thời tiết đến trồng trọt', venue: 'Bộ Tài nguyên và Môi trường Việt Nam' },
  { id: 'AGRIOS2005', cat: 'Chuyên khảo Kinh điển', authors: 'Agrios, G. N.', year: 2005,
    title: 'Plant Pathology (5th Edition) – Environmental & Nutritional Effects on Infectious Plant Disease', venue: 'Elsevier Academic Press' },
  { id: 'GARRETT2006', cat: 'Bài báo Khí hậu–Bệnh cây (Q1)', authors: 'Garrett, K. A., Dendy, S. P., Frank, E. E., Rouse, M. N., & Travers, S. E.', year: 2006,
    title: 'Climate change effects on plant disease: genomes to ecosystems', venue: 'Annual Review of Phytopathology, 44, 489–509' },
  { id: 'VELASQUEZ2018', cat: 'Bài báo Khí hậu–Miễn dịch (Q1)', authors: 'Velásquez, A. C., Castroverde, C. D. M., & He, S. Y.', year: 2018,
    title: 'Plant–pathogen warfare under changing climate conditions', venue: 'Current Biology, 28(10), R619–R634' },
  { id: 'WHO2003', cat: 'Quy chuẩn Quốc tế', authors: 'World Health Organization (WHO)', year: 2003,
    title: 'WHO Guidelines on Good Agricultural and Collection Practices (GACP) for Medicinal Plants', venue: 'WHO Press, Geneva' },
  { id: 'BYT2017', cat: 'Quy chuẩn Quốc gia', authors: 'Bộ Y tế – Hội đồng Dược điển Việt Nam', year: 2017,
    title: 'Dược điển Việt Nam V (Phần II: Chuyên luận Dược liệu và Thuốc cổ truyền)', venue: 'NXB Y học, Hà Nội' },
  { id: 'BYT2019', cat: 'Quy chuẩn Quốc gia', authors: 'Bộ Y tế Việt Nam', year: 2019,
    title: 'Thông tư 19/2019/TT-BYT quy định Thực hành tốt nuôi trồng, thu hái dược liệu (GACP)', venue: 'Bộ Y tế' },
  { id: 'NIMM2006', cat: 'Chuyên khảo Dược liệu', authors: 'Viện Dược liệu (NIMM)', year: 2006,
    title: 'Cây thuốc và động vật làm thuốc ở Việt Nam (Tập I & Tập II)', venue: 'NXB Khoa học và Kỹ thuật, Hà Nội' },
  { id: 'TCVN2017', cat: 'Quy chuẩn Quốc gia', authors: 'Bộ KH&CN / Bộ NN&PTNT', year: 2017,
    title: 'TCVN 11892-1:2017 Thực hành nông nghiệp tốt (VietGAP) – Phần 1: Trồng trọt', venue: 'Tiêu chuẩn Quốc gia Việt Nam' },
  { id: 'VAAS_PPRI', cat: 'Viện Nghiên cứu VN', authors: 'Viện Bảo vệ thực vật (PPRI) & Trung tâm Khuyến nông Quốc gia', year: 2020,
    title: 'Quy trình Quản lý dịch hại tổng hợp (IPM) trên rau họ Thập tự, họ Cà và họ Bầu bí', venue: 'Viện Khoa học Nông nghiệp Việt Nam (VAAS)' },
  { id: 'FRY2008', cat: 'Bài báo Quốc tế (Q1)', authors: 'Fry, W. E.', year: 2008,
    title: 'Phytophthora infestans: the plant (and R gene) destroyer', venue: 'Molecular Plant Pathology, 9(3), 385–402' },
  { id: 'HAYWARD1991', cat: 'Bài báo Quốc tế (Q1)', authors: 'Hayward, A. C.', year: 1991,
    title: 'Biology and epidemiology of bacterial wilt caused by Pseudomonas (Ralstonia) solanacearum', venue: 'Annual Review of Phytopathology, 29, 65–87' },
  { id: 'DIXON2009', cat: 'Bài báo Quốc tế (Q1)', authors: 'Dixon, G. R.', year: 2009,
    title: 'Plasmodiophora brassicae: Biology and pathology – A review of an emerging problem', venue: 'Journal of Plant Growth Regulation, 28(3), 194–202' },
  { id: 'WILLIAMSON2007', cat: 'Bài báo Quốc tế (Q1)', authors: 'Williamson, B., Tudzynski, B., Tudzynski, P., & van Kan, J. A. L.', year: 2007,
    title: 'Botrytis cinerea: the cause of grey mould disease', venue: 'Molecular Plant Pathology, 8(5), 561–580' },
  { id: 'BOLTON2006', cat: 'Bài báo Quốc tế (Q1)', authors: 'Bolton, M. D., Thomma, B. P., & Nelson, B. D.', year: 2006,
    title: 'Sclerotinia sclerotiorum: biology and molecular traits of a cosmopolitan pathogen', venue: 'Molecular Plant Pathology, 7(1), 1–16' },
  { id: 'POTNIS2015', cat: 'Bài báo Quốc tế (Q1)', authors: 'Potnis, N., Timilsina, S., Strayer, A., et al.', year: 2015,
    title: 'Bacterial spot of tomato and pepper caused by Xanthomonas spp.', venue: 'Molecular Plant Pathology, 16(9), 907–920' },
  { id: 'CHARKOWSKI2018', cat: 'Bài báo Quốc tế (Q1)', authors: 'Charkowski, A. O.', year: 2018,
    title: 'The changing face of bacterial soft-rot diseases (Pectobacterium & Dickeya)', venue: 'Annual Review of Phytopathology, 56, 269–288' },
  { id: 'NAVAS2011', cat: 'Bài báo Quốc tế (Q1)', authors: 'Navas-Castillo, J., Fiallo-Olivé, E., & Sánchez-Campos, S.', year: 2011,
    title: 'Emerging virus diseases transmitted by whiteflies (Bemisia tabaci)', venue: 'Annual Review of Phytopathology, 49, 219–248' },
  { id: 'JONES2013', cat: 'Bài báo Quốc tế (Q1)', authors: 'Jones, J. T., Haegeman, A., Danchin, E. G., et al.', year: 2013,
    title: 'Top 10 plant-parasitic nematodes in molecular plant pathology (Meloidogyne spp.)', venue: 'Molecular Plant Pathology, 14(9), 946–961' },
  { id: 'FURLONG2013', cat: 'Bài báo Quốc tế (Q1)', authors: 'Furlong, M. J., Wright, D. J., & Dosdall, L. M.', year: 2013,
    title: 'Diamondback moth (Plutella xylostella) ecology and management', venue: 'Annual Review of Entomology, 58, 517–541' },
  { id: 'REITZ2020', cat: 'Bài báo Quốc tế (Q1)', authors: 'Reitz, S. R., Gao, Y., Kirk, W. D., et al.', year: 2020,
    title: 'Invasion biology, ecology, and management of Thrips', venue: 'Annual Review of Entomology, 65, 17–37' },
  { id: 'TAYLOR2004', cat: 'Bài báo Quốc tế (Q1)', authors: 'Taylor, M. D., & Locascio, S. J.', year: 2004,
    title: 'Blossom-end rot: A calcium deficiency', venue: 'Journal of Plant Nutrition, 27(1), 123–139' },
  { id: 'APS_TOMATO', cat: 'Chuyên khảo Bệnh cây', authors: 'Jones, J. B., Zitter, T. A., Momol, T. M., & Miller, S. A.', year: 2014,
    title: 'Compendium of Tomato Diseases and Pests (2nd ed.)', venue: 'APS Press (American Phytopathological Society)' },
  { id: 'APS_CUCURBIT', cat: 'Chuyên khảo Bệnh cây', authors: 'Keinath, A. P., Wintermantel, W. M., & Zitter, T. A.', year: 2017,
    title: 'Compendium of Cucurbit Diseases and Pests (2nd ed.)', venue: 'APS Press (American Phytopathological Society)' },
  { id: 'MARSCHNER2012', cat: 'Chuyên khảo Dinh dưỡng', authors: 'Marschner, P. (Ed.)', year: 2012,
    title: "Marschner's Mineral Nutrition of Higher Plants (3rd ed.)", venue: 'Academic Press / Elsevier' },
  { id: 'CABI_COMP', cat: 'Cơ sở dữ liệu Quốc tế', authors: 'CABI Digital Library', year: 2023,
    title: 'CABI Compendium: Crop Protection Datasheets (Epilachna, Maruca, Bactrocera, Phyllotreta, Spodoptera)', venue: 'CAB International, UK' },
];
const SOURCE_MAP = Object.fromEntries(SCIENTIFIC_SOURCES.map(s => [s.id, s]));

function formatRefShort(id) {
  const s = SOURCE_MAP[id];
  return s ? `${s.authors.split(',')[0]} (${s.year}) – ${s.venue.split(',')[0]}` : id;
}

const CYCLE_GROUPS = [
  { id: 'all',        label: 'Tất cả chu kỳ' },
  { id: 'ngan_ngay',  label: '⏱ Ngắn ngày (< 60 ngày)' },
  { id: 'trung_ngay', label: '📅 Trung ngày (2–4 tháng)' },
  { id: 'dai_ngay',   label: '🌳 Dài ngày / Lưu gốc' },
];

const CLIMATE_GROUPS = [
  { id: 'all',      label: 'Mọi vùng khí hậu' },
  { id: 'mat_am',   label: '🌤 Ưa mát (Đông Xuân / Cao nguyên 18–26°C)' },
  { id: 'am_nang',  label: '☀ Ưa ấm nắng (Xuân Hè / Quanh năm 24–32°C)' },
  { id: 'chiu_han', label: '🔥 Ưa bức xạ cao / Chịu hạn khỏe (25–35°C)' },
];

/* NHÂN TỐ ②: GIAI ĐOẠN SINH TRƯỞNG (4) */
const STAGE_LIST = [
  { id: 'gd_cay_con',   short: 'GĐ cây con',      name: '🌱 Cây con / Vườn ươm – Mới bén rễ' },
  { id: 'gd_than_la',   short: 'GĐ thân lá',      name: '🌿 Phát triển thân lá / Đẻ nhánh – Vươn giàn' },
  { id: 'gd_hoa_qua',   short: 'GĐ hoa / củ non', name: '🌼 Ra hoa – Đậu quả non / Bắt đầu tạo củ' },
  { id: 'gd_thu_hoach', short: 'GĐ cận thu hoạch', name: '🧺 Quả lớn – Chín / Tích dược chất – Kỳ thu hoạch' },
];
const STAGE_IDS = STAGE_LIST.map(s => s.id);

/* NHÂN TỐ ③: 5 HÌNH THẾ KHÍ HẬU NÔNG NGHIỆP (WMO-No.134, FAO-56 & IMHEN) */
const WEATHER_LIST = [
  { id: 'kh_lanh_suong', short: 'KH lạnh sương mù',
    name: '🌫 Lạnh ẩm – Mưa phùn & Sương mù (15–22°C · RH ≥ 90% · Ướt lá ≥ 8h)',
    wmoNote: 'Đông Xuân miền Bắc / đêm Cao nguyên: màng nước sương đọng lâu kích phát nấm noãn Oomycetes & nấm ưa lạnh (Phytophthora, Botrytis, Sclerotinia).' },
  { id: 'kh_giao_mua', short: 'KH giao mùa nắng–sương',
    name: '🌤 Giao mùa Ngày nắng ấm – Đêm se lạnh có sương (20–28°C · Biên độ 8–10°C)',
    wmoNote: 'Thu Đông / Xuân: đêm sương ẩm nảy mầm bào tử, trưa nắng khô giảm RH giúp bào tử Phấn trắng, Đốm vòng, Gỉ sắt phát tán mạnh theo gió.' },
  { id: 'kh_mua_nong_am', short: 'KH mưa dầm nóng ẩm',
    name: '🌧 Mưa rào / Mưa dầm Nóng ẩm (26–33°C · RH > 85% · Ướt lá ≥ 6h)',
    wmoNote: 'Xuân Hè – Hè Thu / Mùa mưa Nam Bộ: nhiệt cao làm suy giảm miễn dịch cây (Velásquez et al., 2018), bùng phát vi khuẩn Ralstonia, Xanthomonas, Pectobacterium & nấm Thán thư.' },
  { id: 'kh_nang_gat_kho', short: 'KH nắng gắt khô hạn',
    name: '☀ Nắng nóng gay gắt – Hanh khô (> 32–36°C · RH < 55% · ETo & VPD cao)',
    wmoNote: 'Mùa khô / Gió Tây nóng (FAO-56 ETo cao): rút ngắn vòng đời Nhện đỏ, Bọ trĩ, Bọ phấn truyền Virus còn 5–10 ngày; hút cạn dòng Canxi gây thối đáy quả.' },
  { id: 'kh_nang_mua_dot_ngot', short: 'KH nắng hạn xen mưa dông',
    name: '⛈ Nắng hạn xen Mưa dông đột ngột (Sốc nhiệt – ẩm & mưa gió dập)',
    wmoNote: 'Biến động cực đoan (IMHEN / Garrett et al., 2006): gây nứt toác quả chín, rụng hoa, cháy tía đầu lá, kích hoạt hạch nấm Sclerotium rolfsii và vi khuẩn qua vết mưa dập.' },
];
const WEATHER_IDS = WEATHER_LIST.map(w => w.id);

/* NHÂN TỐ ④: NỀN ĐẤT – GIÁ THỂ & NGUỒN NƯỚC TƯỚI (5 – Marschner 2012 & FAO-56) */
const SOIL_LIST = [
  { id: 'dat_ung',            short: 'Đất trũng úng / bí oxy',      isHealthy: false,
    name: '💧 Đất trũng ngập úng, thoát nước kém thiếu oxy (> 24h)' },
  { id: 'dat_chua_ngheo_voi', short: 'Đất chua pH < 5,8',            isHealthy: false,
    name: '🧪 Đất chua phèn (pH < 5,8), nghèo Canxi/Magie chưa xử lý vôi' },
  { id: 'dat_cat_kho_kiem',   short: 'Đất cát khô / kiềm pH > 7,2',  isHealthy: false,
    name: '🏜 Đất cát pha thoát ẩm quá nhanh hoặc đất kiềm vôi (pH > 7,2 khóa Fe/Zn/Bo)' },
  { id: 'tuoi_khong_deu',     short: 'Tưới thất thường / nước mặn',  isHealthy: false,
    name: '🚿 Tưới khô–ướt thất thường hoặc nguồn nước lợ mặn EC cao (> 2,5 dS/m)' },
  { id: 'dat_toi_xop_chuan',  short: 'Đất luống cao chuẩn pH 6–6,8', isHealthy: true,
    name: '🌱 Đất lên luống cao tơi xốp (pH 6,0–6,8), tưới giữ ẩm đều 65–75%' },
];
const SOIL_IDS = SOIL_LIST.map(s => s.id);

/* NHÂN TỐ ⑤: CHẾ ĐỘ DINH DƯỠNG & PHÂN BÓN (5 – Marschner 2012 & TCVN 11892-1) */
const NUTRITION_LIST = [
  { id: 'dd_thua_dam_ure',       short: 'Thừa Đạm / Urê lốp lá',         isHealthy: false,
    name: '⚡ Bón thừa Đạm vô cơ / Urê (lá xanh đen non mềm, vách mỏng, đối kháng Ca²⁺)' },
  { id: 'dd_phan_tuoi_kem_huu_co', short: 'Phân chưa hoai / bón đặc gốc', isHealthy: false,
    name: '🍂 Dùng phân chuồng chưa hoai mục hoặc rải phân hóa học đặc sát cổ rễ' },
  { id: 'dd_thieu_canxi_bo_mg',  short: 'Thiếu Vôi – Canxi – Bo – Mg',   isHealthy: false,
    name: '🦴 Không bón lót Vôi/Dolomite hoặc thiếu phun Canxi–Bo giai đoạn hoa quả' },
  { id: 'dd_thieu_kali_nuoi_qua', short: 'Thiếu Đạm/Kali kỳ mang tải',   isHealthy: false,
    name: '🔋 Mưa rửa trôi dinh dưỡng hoặc thiếu Kali (K₂SO₄) lúc nuôi quả/phình củ' },
  { id: 'dd_can_doi_huu_co',     short: 'Hữu cơ hoai + NPK cân đối',     isHealthy: true,
    name: '✅ Bón cân đối NPK theo giai đoạn + Hữu cơ hoai mục ủ nấm Trichoderma' },
];
const NUTRITION_IDS = NUTRITION_LIST.map(n => n.id);

/* NHÂN TỐ ⑥: CANH TÁC – MẬT ĐỘ & PHÒNG HỘ IPM (5 – VAAS-PPRI & GACP-WHO) */
const IPM_LIST = [
  { id: 'ipm_doc_canh_tan_du',   short: 'Độc canh / còn tàn dư bệnh',      isHealthy: false,
    name: '🔄 Độc canh liên tiếp cây cùng họ hoặc còn tàn dư bệnh / cỏ dại bờ ruộng' },
  { id: 'ipm_tan_ram_tuoi_mua',  short: 'Trồng dày rậm / tưới mưa tối',     isHealthy: false,
    name: '💦 Mật độ dày tán rậm thiếu gió, không tỉa lá chân, tưới phun mưa chiều tối' },
  { id: 'ipm_lam_dung_hoa_hoc',  short: 'Phun nhiều hóa học mất thiên địch', isHealthy: false,
    name: '☠ Lạm dụng thuốc trừ sâu hóa học phổ rộng (diệt thiên địch, gây kháng thuốc)' },
  { id: 'ipm_khong_che_chan_bay', short: 'Không vòm lưới / bao trái / bẫy', isHealthy: false,
    name: '🔓 Canh tác hở không vòm lưới, không bao trái non, không treo bẫy dính/Pheromone' },
  { id: 'ipm_sinh_hoc_luan_canh', short: 'IPM chuẩn: Luân canh + Vi sinh',  isHealthy: true,
    name: '🛡 Luân canh khác họ, tỉa thoáng, che lưới/bao trái & dùng chế phẩm sinh học' },
];
const IPM_IDS = IPM_LIST.map(i => i.id);

/* NHÂN TỐ ⑦: LỊCH THU HOẠCH – CÁCH LY PHI & LƯU GỐC (4 – VietGAP & GACP-WHO) */
const HARVEST_LIST = [
  { id: 'th_kien_thiet_som',   short: 'Xa thu hoạch (kiến thiết)',
    name: '🌱 Xa kỳ thu hoạch – giai đoạn kiến thiết rễ, thân, lá ban đầu' },
  { id: 'th_mang_tai_nuoi_qua', short: 'Đang mang tải quả / củ non',
    name: '⚖ Đang dồn nhựa mang tải nuôi quả/củ (cần kiểm soát chặt hạn cách ly PHI)' },
  { id: 'th_cua_so_thu_hoach', short: 'Trong cửa sổ thu hoạch (PHI=0)',
    name: '🧺 Đang cận hoặc trong cửa sổ thu hoạch thương phẩm / đỉnh dược chất (PHI = 0)' },
  { id: 'th_luu_goc_tai_sinh', short: 'Cây lưu gốc / cắt tái sinh',
    name: '✂ Sau thu lứa đầu – chăm lưu gốc cắt lứa lặp lại hoặc dược liệu dài năm' },
];
const HARVEST_IDS = HARVEST_LIST.map(h => h.id);

const CONTEXT_FACTOR_GROUPS = new Set([
  'Giai đoạn sinh trưởng',
  'Hình thế khí hậu',
  'Đất & Nước tưới',
  'Dinh dưỡng & Phân bón',
  'Canh tác & IPM',
  'Lịch thu hoạch & Cách ly',
]);

/* Ánh xạ tương thích tự động cho các file CSV cũ */
const LEGACY_SYM_MAP = {
  mat_suong: 'kh_lanh_suong',
  mua_am: 'kh_mua_nong_am',
  nong_kho: 'kh_nang_gat_kho',
};

const CROPS = [
  { id: 'cachua', name: 'Cà chua', short: 'Cà chua', sciName: 'Solanum lycopersicum', medicinal: false,
    cycleGroup: 'trung_ngay', cycleText: '90 – 120 ngày',
    climateGroup: 'mat_am', climateText: 'Nhiệt độ quang hợp tối ưu 21–26°C (hạt phấn bất thụ nếu đêm > 28°C hoặc < 13°C) · Vụ chính: Đông Xuân & Thu Đông',
    stageDays: [20, 42, 65], harvestStart: 65, harvestEnd: 115,
    harvestText: 'Thu lứa đầu 65–75 ngày sau trồng; khoảng thu hoạch kéo dài 35–45 ngày (3–4 ngày/đợt ở độ chín hồng 70–80%).',
    bioactive: 'Lycopene và β-carotene đạt đỉnh khi quả chín ở 18–26°C (nhiệt độ bề mặt quả > 32°C ức chế sinh tổng hợp lycopene).',
    guide: 'Đất tơi xốp pH 6,0–6,8, EC < 2,5 dS/m; lên luống cao 25–30 cm, cắm giàn tỉa chồi nách, luân canh khác họ Cà ≥ 2 vụ.',
    refs: ['APS_TOMATO', 'FAO56', 'TCVN2017'] },

  { id: 'ot', name: 'Ớt / Cà tím', short: 'Ớt/Cà tím', sciName: 'Capsicum annuum / Solanum melongena', medicinal: false,
    cycleGroup: 'trung_ngay', cycleText: '110 – 160 ngày',
    climateGroup: 'am_nang', climateText: 'Nhiệt độ tối ưu 24–30°C, ưa bức xạ mạnh; rễ rất mẫn cảm thiếu oxy khi đất ngập úng > 24 giờ',
    stageDays: [25, 45, 65], harvestStart: 65, harvestEnd: 155,
    harvestText: 'Thu lứa đầu 60–75 ngày sau trồng (cà tím 55–65 ngày); khoảng thu hoạch kéo dài 2–3 tháng liên tục (5–7 ngày/lứa).',
    bioactive: 'Capsaicinoid trong vách ngăn quả ớt tích lũy cực đại giai đoạn quả đạt kích thước tối đa chuyển chín đỏ.',
    guide: 'Phủ màng bạc hạn chế bọ trĩ mùa khô; mùa mưa khơi rãnh sâu thoát nước ngăn Phytophthora, Colletotrichum và Ralstonia.',
    refs: ['POTNIS2015', 'IMHEN_VN', 'VAAS_PPRI'] },

  { id: 'raucai', name: 'Rau họ cải (cải xanh, cải ngọt, bắp cải…)', short: 'Rau họ cải', sciName: 'Brassica spp. (Họ Brassicaceae)', medicinal: false,
    cycleGroup: 'ngan_ngay', cycleText: '28 – 45 ngày (bắp cải 70–85 ngày)',
    climateGroup: 'mat_am', climateText: 'Ưa khí hậu mát lành 18–24°C · Vụ thuận: Thu Đông & Đông Xuân (trồng mùa hè mưa nóng cần vòm lưới)',
    stageDays: [10, 22, 28], harvestStart: 28, harvestEnd: 42,
    harvestText: 'Cải ăn lá thu gọn trong khoảng 28–40 ngày sau gieo (trước khi phân hóa ngồng hoa); bắp cải thu ở 70–85 ngày.',
    bioactive: 'VietGAP TCVN 11892-1:2017: ngừng bón đạm vô cơ trước thu hoạch ≥ 7–10 ngày để dư lượng Nitrat (NO₃⁻) dưới ngưỡng an toàn.',
    guide: 'Duy trì pH đất 6,8–7,2 bằng vôi Dolomite ức chế sưng rễ Plasmodiophora brassicae; che lưới mắt 1 mm chắn bọ nhảy.',
    refs: ['DIXON2009', 'FURLONG2013', 'TCVN2017'] },

  { id: 'raula', name: 'Rau ăn lá khác (xà lách, muống, mồng tơi, dền)', short: 'Rau ăn lá', sciName: 'Lactuca / Ipomoea / Basella / Amaranthus', medicinal: false,
    cycleGroup: 'ngan_ngay', cycleText: '25 – 45 ngày',
    climateGroup: 'am_nang', climateText: 'Muống, mồng tơi, dền ưa nóng ẩm 25–35°C; xà lách ưa mát 16–22°C (trên 28°C dễ trổ ngồng đắng)',
    stageDays: [9, 20, 25], harvestStart: 25, harvestEnd: 40,
    harvestText: 'Thu lứa đầu khoảng 25–35 ngày sau gieo; rau muống, mồng tơi cắt chừa gốc 5–7 cm thu tiếp mỗi 15–20 ngày/lứa.',
    bioactive: 'Thu hoạch vào sáng sớm khi tế bào lá trương nước tốt và hàm lượng Nitrat nội bào thấp hơn buổi sáng sớm thiếu nắng.',
    guide: 'Chu kỳ cực ngắn nên tuyệt đối không dùng thuốc BVTV hóa học dài ngày; dùng nước tưới sạch chuẩn VietGAP.',
    refs: ['TCVN2017', 'FAO56', 'VAAS_PPRI'] },

  { id: 'dualeo', name: 'Dưa leo / Bầu bí / Khổ qua', short: 'Dưa/Bầu bí', sciName: 'Cucumis sativus / Momordica charantia', medicinal: false,
    cycleGroup: 'trung_ngay', cycleText: '60 – 85 ngày (khổ qua/bầu bí 80–110 ngày)',
    climateGroup: 'am_nang', climateText: 'Nhiệt độ sinh trưởng tối ưu 24–30°C; biên độ nhiệt ngày–đêm 8–10°C tăng tỷ lệ phân hóa hoa cái',
    stageDays: [12, 26, 36], harvestStart: 36, harvestEnd: 72,
    harvestText: 'Dưa leo thu từ 35–42 ngày sau gieo, hái cách 1–2 ngày/lần suốt 25–30 ngày; khổ qua thu từ 45–55 ngày.',
    bioactive: 'Khổ qua thu ở độ già sinh lý xanh bóng (12–15 ngày sau đậu quả) cho hàm lượng charantin & vitamin C tối ưu.',
    guide: 'Làm giàn chữ A thông gió giảm thời gian ướt lá (LWD < 6h theo WMO-134) để phòng giả sương mai; bao trái non ngăn ruồi vàng.',
    refs: ['APS_CUCURBIT', 'WMO134', 'CABI_COMP'] },

  { id: 'daudo', name: 'Đậu đỗ (đậu cove, đậu đũa, đậu bắp)', short: 'Đậu đỗ', sciName: 'Phaseolus vulgaris / Vigna unguiculata', medicinal: false,
    cycleGroup: 'trung_ngay', cycleText: '65 – 90 ngày',
    climateGroup: 'am_nang', climateText: 'Đậu đũa, đậu bắp ưa ấm nắng 25–33°C; đậu cove ưa khí hậu mát 18–26°C (nắng hạn > 33°C gây rụng nụ hoa)',
    stageDays: [14, 30, 45], harvestStart: 45, harvestEnd: 82,
    harvestText: 'Thu quả non từ 45–55 ngày sau gieo, hái đều 2–3 ngày/lần kéo dài 25–35 ngày (khi vách quả còn mềm, chưa lộ xơ).',
    bioactive: 'Rễ cộng sinh Rhizobium cố định 40–80 kg N/ha/vụ (hoạt động tối ưu ở nhiệt độ đất 22–28°C và pH 6,0–6,8).',
    guide: 'Chỉ bón ít đạm khởi động giai đoạn cây con, tăng Lân – Kali và Mo/Bo để kích thích nốt sần và đậu quả.',
    refs: ['MARSCHNER2012', 'CABI_COMP', 'VAAS_PPRI'] },

  { id: 'hanhla', name: 'Hành lá / Hẹ / Tỏi', short: 'Hành/Hẹ/Tỏi', sciName: 'Allium fistulosum / A. tuberosum / A. sativum', medicinal: false,
    cycleGroup: 'ngan_ngay', cycleText: '40 – 55 ngày (tỏi củ 110–130 ngày)',
    climateGroup: 'mat_am', climateText: 'Ưa mát khô ráo 18–25°C, ẩm độ không khí 65–75% · Vụ chính: Thu Đông & Đông Xuân',
    stageDays: [12, 28, 38], harvestStart: 40, harvestEnd: 55,
    harvestText: 'Hành lá thu nhổ cả bụi ở 40–55 ngày sau trồng; Hẹ cắt lá lứa đầu sau 55–65 ngày rồi thu lặp lại 25–30 ngày/lứa.',
    bioactive: 'Hợp chất lưu huỳnh hữu cơ (allicin / thiosulfinate) cần đủ Lưu huỳnh (S) – nên ưu tiên phân K₂SO₄ thay vì KCl.',
    guide: 'Tránh mưa dông táp nắng gây tía cháy đầu lá; quản lý ổ trứng sâu xanh da láng Spodoptera exigua mùa nắng khô.',
    refs: ['MARSCHNER2012', 'IMHEN_VN', 'VAAS_PPRI'] },

  { id: 'gungnghe', name: 'Gừng / Nghệ / Địa liền', short: 'Gừng/Nghệ', sciName: 'Zingiber officinale / Curcuma longa', medicinal: true,
    cycleGroup: 'dai_ngay', cycleText: '240 – 300 ngày (8 – 10 tháng)',
    climateGroup: 'am_nang', climateText: 'Ưa khí hậu nhiệt đới ẩm 24–30°C, che bóng nhẹ 20–30% đầu vụ · Trồng đầu mưa xuân (tháng 2–4 dương lịch)',
    stageDays: [35, 120, 225], harvestStart: 240, harvestEnd: 300,
    harvestText: 'Thu đào thân rễ dược liệu ở 8–10 tháng sau trồng vào mùa khô (tháng 11–1 năm sau) khi thân lá vàng lụi tự nhiên.',
    bioactive: 'Dược điển VN V & NIMM: thân rễ Nghệ đạt đỉnh Curcuminoid (2–6%) & tinh dầu (1,5–5%), Gừng đạt đỉnh Zingiberene & Gingerol vào mùa khô khi lá lụi.',
    guide: 'Lên luống cao thoát nước tuyệt đối mùa mưa Hè Thu để ngăn Ralstonia và Pectobacterium gây thối củ.',
    refs: ['BYT2017', 'NIMM2006', 'WHO2003'] },

  { id: 'sa', name: 'Sả / Hương nhu', short: 'Sả/Hương nhu', sciName: 'Cymbopogon citratus / Ocimum gratissimum', medicinal: true,
    cycleGroup: 'dai_ngay', cycleText: '105 – 120 ngày lứa đầu (lưu gốc 2–3 năm)',
    climateGroup: 'chiu_han', climateText: 'Ưa nhiệt đới bức xạ cao 25–35°C (số giờ nắng nhiều quyết định hàm lượng tinh dầu), chịu hạn khỏe, kỵ ngập úng',
    stageDays: [25, 75, 100], harvestStart: 105, harvestEnd: 135,
    harvestText: 'Cắt lá lứa đầu sau 105–120 ngày, các lứa sau cách 45–55 ngày vào ngày nắng ráo; thu củ/tép thương phẩm sau 10–12 tháng.',
    bioactive: 'NIMM: lá Sả chanh tích lũy tinh dầu giàu Citral (65–85% tổng tinh dầu); Hương nhu trắng đạt đỉnh Eugenol lúc chớm nở hoa trong tiết trời nắng ráo.',
    guide: 'Bóc tỉa sạch bẹ lá khô già sau mỗi đợt cắt để giảm ẩm độ bụi, ngăn nấm gỉ sắt Puccinia mùa mưa – giao mùa.',
    refs: ['NIMM2006', 'BYT2017', 'WHO2003'] },

  { id: 'dinhlang', name: 'Đinh lăng', short: 'Đinh lăng', sciName: 'Polyscias fruticosa (L.) Harms', medicinal: true,
    cycleGroup: 'dai_ngay', cycleText: '3 – 5 năm thu củ (tỉa lá từ năm 2)',
    climateGroup: 'am_nang', climateText: 'Ưa ấm áp 22–30°C, lượng mưa vừa phải nhưng đất phải thoát nước hoàn toàn · Trồng vụ Xuân (tháng 2–4) hoặc Thu (8–10)',
    stageDays: [90, 540, 1000], harvestStart: 1095, harvestEnd: 1825,
    harvestText: 'Tỉa lá dược liệu từ năm thứ 2 (2 đợt/năm); đào rễ củ trong khoảng 3–5 năm tuổi vào mùa khô (thu – đông, tháng 10–12).',
    bioactive: 'GACP-WHO & Dược điển VN V: rễ củ Đinh lăng ≥ 3 năm tuổi mới tích lũy đủ Saponin triterpenoid (acid oleanolic); thu mùa khô giúp rễ chắc, không mốc.',
    guide: 'Lên luống cao 30–35 cm, bổ sung Trichoderma đầu mùa mưa Hè Thu để bảo vệ củ khỏi thối rễ Fusarium.',
    refs: ['BYT2017', 'BYT2019', 'NIMM2006'] },

  { id: 'cagaileo', name: 'Cà gai leo', short: 'Cà gai leo', sciName: 'Solanum procumbens Lour.', medicinal: true,
    cycleGroup: 'dai_ngay', cycleText: '150 – 180 ngày lứa đầu (lưu gốc 3 lứa/năm)',
    climateGroup: 'chiu_han', climateText: 'Cây ưa sáng hoàn toàn, ấm nóng 23–33°C, chịu khô hạn khá nhưng thối rễ rất nhanh nếu ngập úng > 24–48 giờ',
    stageDays: [30, 90, 140], harvestStart: 150, harvestEnd: 180,
    harvestText: 'Cắt dây lứa đầu sau 5–6 tháng (chừa gốc 15–20 cm); thu tái sinh mỗi 3,5–4 tháng/lứa vào ngày nắng khô ráo.',
    bioactive: 'Viện Dược liệu (NIMM): hàm lượng Glycoalkaloid (solasodin) đạt đỉnh vào kỳ cây mang quả chín đỏ và tiết trời nắng ráo.',
    guide: 'Chuẩn GACP (Thông tư 19/2019/TT-BYT): không dùng thuốc hóa học; phòng bọ rùa 28 chấm bằng bắt thủ công, Bt và dầu Neem.',
    refs: ['NIMM2006', 'BYT2019', 'WHO2003'] },

  { id: 'ngaicuu', name: 'Ngải cứu / Ích mẫu / Cúc hoa', short: 'Ngải cứu/Cúc', sciName: 'Artemisia vulgaris / Leonurus japonicus / Chrysanthemum indicum', medicinal: true,
    cycleGroup: 'trung_ngay', cycleText: '60 – 90 ngày lứa đầu (cúc hoa 100–120 ngày)',
    climateGroup: 'mat_am', climateText: 'Ưa mát đến ấm 18–28°C; quang chu kỳ ngày ngắn mùa Thu Đông kích thích phân hóa nụ Cúc hoa',
    stageDays: [18, 45, 60], harvestStart: 60, harvestEnd: 85,
    harvestText: 'Ngải cứu cắt lứa đầu sau 60–75 ngày, thu lại mỗi 35–45 ngày; làm thuốc cắt lúc chớm nụ; Cúc hoa hái khi đầu hoa vừa nở.',
    bioactive: 'Dược điển VN V: tinh dầu Ngải cứu (cineol, α-thujone) và alcaloid stachydrin trong Ích mẫu đạt cao nhất ngay trước kỳ nở hoa.',
    guide: 'Tỉa thưa thông gió hạn chế mốc xám Botrytis và thối hạch Sclerotinia trong vụ Đông Xuân mưa phùn.',
    refs: ['BYT2017', 'NIMM2006', 'WHO2003'] },

  { id: 'hungchanh', name: 'Húng chanh / Tía tô / Kinh giới / Bạc hà', short: 'Rau thơm DL', sciName: 'Coleus amboinicus / Perilla frutescens / Elsholtzia ciliata', medicinal: true,
    cycleGroup: 'ngan_ngay', cycleText: '45 – 75 ngày lứa đầu (hái nhiều đợt)',
    climateGroup: 'am_nang', climateText: 'Ưa ấm ẩm 22–30°C, nắng vừa · Trồng quanh năm miền Nam, vụ Xuân – Hè – Thu miền Bắc',
    stageDays: [15, 35, 45], harvestStart: 45, harvestEnd: 75,
    harvestText: 'Bấm ngọn lá tươi từ 40–50 ngày, lặp lại 20–25 ngày/đợt; thu toàn cây cất tinh dầu lúc nhú cụm hoa (65–80 ngày) lúc 9–10h sáng nắng.',
    bioactive: 'GACP-WHO: thu hái cây tinh dầu (Carvacrol, Perillaldehyd, Menthol) buổi sáng nắng ngay sau khi tan sương cho hàm lượng cao nhất.',
    guide: 'Canh tác hữu cơ – vi sinh hoàn toàn, làm luống ráo nước tránh thối nhũn thân mọng nước mùa mưa.',
    refs: ['WHO2003', 'BYT2017', 'NIMM2006'] },

  { id: 'diephachau', name: 'Diệp hạ châu / Nha đam / Lạc tiên', short: 'Diệp hạ châu', sciName: 'Phyllanthus amarus / Aloe vera / Passiflora foetida', medicinal: true,
    cycleGroup: 'trung_ngay', cycleText: '75 – 100 ngày (nha đam tỉa bẹ từ 6–8 tháng)',
    climateGroup: 'chiu_han', climateText: 'Ưa nắng ấm nhiệt đới 25–34°C, đất cát pha thoát nước nhanh · Vụ Xuân Hè & Hè Thu',
    stageDays: [20, 50, 72], harvestStart: 75, harvestEnd: 95,
    harvestText: 'Diệp hạ châu đắng cắt toàn thân trên mặt đất sau gieo 75–90 ngày; Nha đam thu tỉa các bẹ lá bánh tẻ sát gốc từ tháng thứ 6–8.',
    bioactive: 'Chuyên luận GACP Viện Dược liệu: Diệp hạ châu đắng (P. amarus) đạt đỉnh lignan (Phyllanthin & Hypophyllanthin) ở giai đoạn mang hàng quả xanh dưới lá.',
    guide: 'Thu vào ngày nắng ráo, rửa nhanh bằng nước sạch đạt chuẩn GACP và sấy/phơi râm thoáng ngay.',
    refs: ['NIMM2006', 'BYT2017', 'BYT2019'] },
];

const SYMPTOMS = [
  // NHÂN TỐ ②: GIAI ĐOẠN SINH TRƯỞNG (4)
  ...STAGE_LIST.map(s => ({ id: s.id, group: 'Giai đoạn sinh trưởng', short: s.short, name: s.name })),

  // NHÂN TỐ ③: HÌNH THẾ KHÍ HẬU (5)
  ...WEATHER_LIST.map(w => ({ id: w.id, group: 'Hình thế khí hậu', short: w.short, name: w.name })),

  // NHÂN TỐ ④: ĐẤT & NƯỚC TƯỚI (5)
  ...SOIL_LIST.map(s => ({ id: s.id, group: 'Đất & Nước tưới', short: s.short, name: s.name })),

  // NHÂN TỐ ⑤: DINH DƯỠNG & PHÂN BÓN (5)
  ...NUTRITION_LIST.map(n => ({ id: n.id, group: 'Dinh dưỡng & Phân bón', short: n.short, name: n.name })),

  // NHÂN TỐ ⑥: CANH TÁC & IPM (5)
  ...IPM_LIST.map(i => ({ id: i.id, group: 'Canh tác & IPM', short: i.short, name: i.name })),

  // NHÂN TỐ ⑦: LỊCH THU HOẠCH & CÁCH LY (4)
  ...HARVEST_LIST.map(h => ({ id: h.id, group: 'Lịch thu hoạch & Cách ly', short: h.short, name: h.name })),

  // NHÂN TỐ ⑧: TRIỆU CHỨNG BỆNH HỌC & SÂU HẠI THỰC ĐỊA (34)
  // LÁ (15)
  { id: 'dom_vong',              group: 'Lá', short: 'Đốm vòng đồng tâm',     name: 'Đốm nâu có vòng đồng tâm như bia bắn (thường từ lá già)' },
  { id: 'loang_ung',             group: 'Lá', short: 'Vết loang úng nước',    name: 'Mảng loang xanh xám úng nước như luộc hóa nâu đen, lan rất nhanh' },
  { id: 'dom_goc_canh',          group: 'Lá', short: 'Đốm vàng đa giác',      name: 'Đốm vàng góc cạnh bị giới hạn bởi gân lá (hình đa giác)' },
  { id: 'dom_giot_dau_seo_qua',  group: 'Lá', short: 'Đốm giọt dầu / sẹo quả', name: 'Đốm nhỏ ướt trong như giọt dầu sau hóa đen rách tâm lá, quả nổi nốt sẹo ghẻ nhám' },
  { id: 'moc_trang_duoi',        group: 'Lá', short: 'Mốc tơ mặt dưới lá',    name: 'Lớp mốc tơ trắng / xám tím mịn ở mặt dưới vết bệnh khi ẩm' },
  { id: 'moc_xam_tro',           group: 'Lá', short: 'Lông mốc xám tro dày',  name: 'Vết thối nâu xám trên lá, hoa hoặc quả phủ lớp lông mốc màu xám tro tơi xốp' },
  { id: 'phan_trang',            group: 'Lá', short: 'Phủ bột phấn trắng',    name: 'Lớp bột trắng mịn như rắc bột mì phủ trên mặt lá, cuống lá' },
  { id: 'gi_sat',                group: 'Lá', short: 'Ụ bột gỉ sắt cam nâu',  name: 'Các ụ bột nổi màu cam / nâu đỏ như gỉ sắt trên phiến lá' },
  { id: 'dom_nho_vien_vang',     group: 'Lá', short: 'Đốm tròn viền vàng',    name: 'Nhiều đốm tròn nhỏ khô, tâm xám trắng hoặc nâu, viền vàng rõ' },
  { id: 'chay_dau_la',           group: 'Lá', short: 'Tía / cháy khô đầu lá', name: 'Chóp lá (đầu lá) hoặc rìa mép lá chuyển vàng tía rồi cháy khô' },
  { id: 'xoan_la',               group: 'Lá', short: 'Lá non xoăn, chùn đọt', name: 'Lá non xoăn tít, cong vểnh/úp, đọt sượng chùn lại, cây còi' },
  { id: 'kham_vang',             group: 'Lá', short: 'Lá khảm xanh – vàng',   name: 'Phiến lá loang lổ mảng xanh đậm xen vàng nhạt (khảm), sần sùi' },
  { id: 'vang_la_gia',           group: 'Lá', short: 'Vàng đều lá già',       name: 'Lá già dưới gốc vàng nhạt đều lan dần lên, cây mảnh khảnh' },
  { id: 'vang_giua_gan',         group: 'Lá', short: 'Vàng thịt lá, gân xanh', name: 'Phần thịt giữa các gân chuyển vàng nhưng gân lá vẫn xanh rõ' },
  { id: 'vay_bac',               group: 'Lá', short: 'Vệt trắng bạc / ánh đồng', name: 'Mặt lá hoặc ống hành có vệt cạo trắng bạc / ánh đồng li ti' },

  // SÂU & NHỆN HẠI (8)
  { id: 'duong_ngoan',       group: 'Sâu & Nhện hại', short: 'Đường đục ngoằn ngoèo',    name: 'Đường đục ngoằn ngoèo màu trắng bạc nằm giữa hai mặt lá' },
  { id: 'la_thung',          group: 'Sâu & Nhện hại', short: 'Lá thủng to, phân sâu',    name: 'Lá bị ăn khuyết mảng lớn hoặc thủng lỗ to, có viên phân sâu' },
  { id: 'lo_li_ti_bo_nhay',  group: 'Sâu & Nhện hại', short: 'Lỗ thủng li ti (bọ nhảy)', name: 'Lá thủng chi chít lỗ tròn nhỏ như rây bột, có bọ đen nhảy mạnh' },
  { id: 'an_bieu_bi_mang',   group: 'Sâu & Nhện hại', short: 'Ăn trơ màng lưới lá',      name: 'Lá bị cạp hết diệp lục chỉ còn trơ màng mỏng và gân như lưới' },
  { id: 'con_trung_duoi',    group: 'Sâu & Nhện hại', short: 'Rệp / bọ phấn mặt dưới',   name: 'Rệp mềm, rệp sáp trắng hoặc bọ phấn bám đọt/mặt dưới lá, có mật dính' },
  { id: 'cham_vang_to_nhen', group: 'Sâu & Nhện hại', short: 'Chấm đồng + tơ nhện mịn',  name: 'Lá lấm tấm chấm vàng đồng khô cứng, mặt dưới có tơ mịn & nhện đỏ li ti' },
  { id: 'sau_duc_ong_than',  group: 'Sâu & Nhện hại', short: 'Sâu chui ống lá / lõi thân', name: 'Sâu đục lỗ chui vào trong ống lá hành hoặc đục rỗng lõi thân ngọn' },
  { id: 'qua_bi_duc_lo',     group: 'Sâu & Nhện hại', short: 'Quả bị đục lỗ / có dòi',   name: 'Quả non, nụ hoa có lỗ đục chảy nhựa/phân sâu hoặc dòi bên trong' },

  // THÂN / GỐC / RỄ (8)
  { id: 'heo_xanh',                 group: 'Thân / Gốc / Rễ', short: 'Héo rũ khi lá còn xanh',        name: 'Cây đang xanh tươi bỗng héo rũ đột ngột ban ngày, chiều mát tỉnh nhẹ rồi chết' },
  { id: 'lo_co_re_con',             group: 'Thân / Gốc / Rễ', short: 'Teo thắt cổ rễ cây con',        name: 'Đoạn gốc sát mặt đất teo tóp, thối nâu đen làm cây con gục đổ' },
  { id: 'goc_nam_trang',            group: 'Thân / Gốc / Rễ', short: 'Gốc tơ trắng & hạch hạt cải',   name: 'Gốc sát đất mục thối, có tơ trắng hình rẻ quạt và hạch tròn nâu nhỏ như hạt cải' },
  { id: 'than_bong_trang_hach_den', group: 'Thân / Gốc / Rễ', short: 'Thân bông trắng & hạch đen to', name: 'Thân/cành phủ bông nấm trắng dày như gòn, trong ruột thân có hạch đen to như phân chuột' },
  { id: 'thoi_nhun',                group: 'Thân / Gốc / Rễ', short: 'Thối nhũn chảy nước hôi',       name: 'Gốc, bẹ lá hoặc củ thối nhũn mọng nước, bốc mùi hôi thối nồng' },
  { id: 'vang_heo_cham_mach_nau',   group: 'Thân / Gốc / Rễ', short: 'Vàng héo + mạch thân nâu',      name: 'Cây vàng héo chậm từng bên nhánh, chẻ dọc gốc thân thấy sọc mạch dẫn nâu' },
  { id: 're_u',                     group: 'Thân / Gốc / Rễ', short: 'Rễ u sưng cục / chuỗi hạt',     name: 'Nhổ lên thấy rễ sưng phồng thành khối u sần sùi hoặc chuỗi hạt tròn' },
  { id: 'chay_chop_re_den',         group: 'Thân / Gốc / Rễ', short: 'Cháy đen chóp rễ tơ (xót phân)', name: 'Cây táp lá đồng loạt sau bón phân/tưới mặn, nhổ lên chóp rễ non bị cháy thâm nâu đen' },

  // HOA & QUẢ (3)
  { id: 'qua_thoi_lom',     group: 'Hoa & Quả', short: 'Quả đốm thối lõm tròn', name: 'Trên quả/bẹ có vết thối lõm tròn, có vòng chấm đen hoặc lớp bào tử hồng' },
  { id: 'day_qua_tham',     group: 'Hoa & Quả', short: 'Đít quả thâm đen khô',  name: 'Phần đáy (đít) quả thâm đen, lõm phẳng khô cứng, không hôi' },
  { id: 'rung_hoa_nut_qua', group: 'Hoa & Quả', short: 'Rụng hoa / nứt vỏ trái', name: 'Hoa và trái non rụng hàng loạt, hoặc trái lớn bị nứt vỏ, méo mó' },
];

const ALL_CROPS = CROPS.map(c => c.id);

/* Hồ sơ Đa Nhân Tố cho toàn bộ 34 lớp chẩn đoán & dự báo */
const CLASSES = [
  { id: 'khoe', short: 'Cây khỏe', name: 'Cây sinh trưởng khỏe mạnh / An toàn sinh thái', cause: 'Các nhân tố đất – dinh dưỡng – IPM đang cân bằng tốt',
    crops: ALL_CROPS, stages: STAGE_IDS,
    climates: ['kh_giao_mua'], subClimates: WEATHER_IDS, forbidClimates: [],
    soils: ['dat_toi_xop_chuan'], forbidSoils: ['dat_ung', 'dat_chua_ngheo_voi', 'tuoi_khong_deu'],
    nutritions: ['dd_can_doi_huu_co'], forbidNutritions: ['dd_thua_dam_ure', 'dd_phan_tuoi_kem_huu_co', 'dd_thieu_canxi_bo_mg', 'dd_thieu_kali_nuoi_qua'],
    ipms: ['ipm_sinh_hoc_luan_canh'], forbidIpms: ['ipm_doc_canh_tan_du', 'ipm_tan_ram_tuoi_mua', 'ipm_lam_dung_hoa_hoc'],
    harvestStates: HARVEST_IDS,
    climateNote: 'Nhiệt – ẩm – đất – dinh dưỡng cân bằng chuẩn VietGAP/GACP',
    epiThreshold: 'Độ ẩm đất 65–75% độ ẩm đồng ruộng, pH đất 6,0–6,8, hữu cơ hoai ủ Trichoderma và thông gió tán lá tốt (ETc cân bằng theo FAO-56).',
    core: [], common: [], rare: [], refs: ['TCVN2017', 'FAO56', 'WHO2003'],
    check: 'Quan sát kỹ mặt dưới lá non, kẽ bẹ và vùng cổ rễ sát mặt đất vào sáng sớm.',
    desc: 'Tổ hợp nhân tố canh tác đang bảo vệ cây tốt, nguy cơ bùng phát dịch hại ở mức thấp.',
    advice: [
      'Duy trì thăm vườn định kỳ 2–3 ngày/lần theo nguyên tắc IPM/VietGAP, tỉa bỏ lá già sát đất.',
      'Bổ sung phân hữu cơ hoai mục ủ nấm đối kháng Trichoderma (10⁸ CFU/g) bảo vệ vùng rễ.',
      'Điều chỉnh tưới tiêu & dinh dưỡng theo giai đoạn: N–P lúc kiến thiết thân lá, K–Ca–Bo giai đoạn hoa quả/củ.',
    ] },

  { id: 'moc_suong', short: 'Mốc sương', name: 'Bệnh mốc sương (cháy muộn)', cause: 'Nấm giả Oomycete Phytophthora infestans',
    crops: ['cachua', 'ot'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_lanh_suong'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung'], forbidSoils: ['dat_cat_kho_kiem'],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Lạnh ẩm Đông Xuân / Cao nguyên (15–22°C, mưa phùn sương mù, LWD ≥ 8h) + lốp Đạm tán rậm',
    epiThreshold: 'Đa nhân tố (Fry, 2008; WMO-No. 134): bọc bào tử sinh sản tối ưu ở 18–22°C, RH ≥ 90%, LWD ≥ 8–12 giờ; ruộng bón thừa đạm Urê làm vách biểu bì mỏng và tán rậm tưới chiều tối khiến bệnh hủy diệt cả ruộng sau 5–7 ngày.',
    core: ['loang_ung'], common: ['moc_trang_duoi'], rare: ['qua_thoi_lom'],
    refs: ['FRY2008', 'WMO134', 'APS_TOMATO'],
    check: 'Buổi sáng còn sương lật mặt dưới rìa vết loang xanh xám ướt sẽ thấy vành tơ bọc bào tử trắng xốp.',
    desc: 'Vết bệnh úng nước như luộc rồi hóa nâu đen lan hủy diệt cả ruộng chỉ sau 5–7 ngày thời tiết sương lạnh.',
    advice: [
      'Ngắt bỏ ngay lá/quả chớm bệnh cho vào túi kín đem tiêu hủy xa ruộng (tránh phát tán bọc bào tử theo gió ẩm).',
      'Ngưng đạm Urê, tỉa thưa lá gốc, không tưới phun mưa chiều tối để rút ngắn thời gian ướt lá LWD < 6 giờ.',
      'Phòng trị sớm khi dự báo sương mù lạnh: dùng gốc Đồng, Mancozeb, Cymoxanil hoặc Mandipropamid luân phiên nhóm FRAC (ngưng hoàn toàn hóa học trong cửa sổ thu hái).',
    ] },

  { id: 'suong_mai_bau_bi', short: 'Giả sương mai', name: 'Bệnh giả sương mai (Downy mildew)', cause: 'Oomycete Pseudoperonospora cubensis / Peronospora destructor',
    crops: ['dualeo', 'hanhla', 'raucai'], stages: ['gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_lanh_suong', 'kh_giao_mua'], subClimates: ['kh_mua_nong_am'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Đêm lạnh sương mù đọng lá (15–22°C, RH ≥ 85–90%) + giàn rậm tưới muộn',
    epiThreshold: 'Đa nhân tố (APS Cucurbit Compendium, 2017; WMO-No. 134): động bào tử chỉ cần màng sương tự do 2–6 giờ ở 15–22°C; giàn dưa rậm rạp thiếu gió và thừa đạm làm tăng cấp số nhân tốc độ cháy lá.',
    core: ['dom_goc_canh'], common: ['moc_trang_duoi'], rare: ['chay_dau_la'],
    refs: ['APS_CUCURBIT', 'WMO134', 'VAAS_PPRI'],
    check: 'Soi lá dưới nắng thấy vết vàng bị chặn vuông vức bởi các gân lá (hình đa giác), mặt dưới phủ mốc xám tím.',
    desc: 'Gây các đốm vàng góc cạnh trên bầu bí/dưa leo hoặc mốc xám tím trên cọng hành, làm khô cháy giàn rất nhanh.',
    advice: [
      'Thu gom lá già bị bệnh dưới gốc; làm giàn chữ A thông gió đón nắng sớm làm khô màng sương nhanh.',
      'Bón cân đối NPK, bổ sung Canxi – Silic giúp biểu bì lá dày cứng.',
      'Trước kỳ thu quả có thể phun gốc Đồng hoặc Propineb; đang kỳ hái dưa hàng ngày chỉ tỉa lá bệnh và phun Bacillus subtilis.',
    ] },

  { id: 'dom_vong', short: 'Đốm vòng', name: 'Bệnh đốm vòng (Early blight / Tía lá hành)', cause: 'Nấm Alternaria solani / A. porri / A. brassicae',
    crops: ['cachua', 'ot', 'hanhla', 'raucai'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_giao_mua', 'kh_nang_mua_dot_ngot'], subClimates: ['kh_mua_nong_am'], forbidClimates: [],
    soils: ['tuoi_khong_deu', 'dat_cat_kho_kiem'], forbidSoils: [],
    nutritions: ['dd_thieu_kali_nuoi_qua'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du', 'ipm_tan_ram_tuoi_mua'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Giao mùa đêm sương – ngày nắng khô (24–29°C) + cây suy dinh dưỡng K/N kỳ nuôi quả',
    epiThreshold: 'Đa nhân tố (Agrios, 2005; Marschner, 2012): Alternaria phát tán kiểu “ẩm đêm – khô trưa” và tấn công mạnh nhất vào tầng lá già bị suy kiệt Đạm/Kali khi cây đang dồn sức mang tải quả lớn trên nền đất còn tàn dư vụ trước.',
    core: ['dom_vong'], common: [], rare: ['vang_la_gia'],
    refs: ['AGRIOS2005', 'WMO134', 'APS_TOMATO'],
    check: 'Nhìn sát vết nâu tròn thấy rõ các đường vân vòng tròn đồng tâm giống bia bắn, quanh vết có quầng vàng do độc tố alternaric acid.',
    desc: 'Xuất hiện từ lá già dưới gốc lan dần lên; trên hành lá tạo vết lõm màu tím/nâu có vòng đồng tâm làm gãy cọng.',
    advice: [
      'Tỉa sạch lá chân nhiễm bệnh, thu dọn tàn dư sau thu hoạch và luân canh ≥ 1–2 vụ.',
      'Bổ sung đủ Kali (K₂SO₄) và hữu cơ giai đoạn mang tải quả lớn để lá già không suy kiệt sớm.',
      'Phun chế phẩm Bacillus subtilis / Trichoderma; nếu xa ngày thu hoạch và bệnh nặng mới dùng Difenoconazole hoặc Azoxystrobin đúng PHI.',
    ] },

  { id: 'dom_vk_xanthomonas', short: 'Đốm vi khuẩn', name: 'Bệnh đốm lá vi khuẩn & sẹo ghẻ quả', cause: 'Vi khuẩn Xanthomonas euvesicatoria / X. perforans / X. campestris',
    crops: ['cachua', 'ot', 'raucai'], stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_mua_nong_am', 'kh_nang_mua_dot_ngot'], subClimates: [], forbidClimates: ['kh_nang_gat_kho', 'kh_lanh_suong'],
    soils: ['dat_ung'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Mưa rào nóng ẩm (25–32°C) + tưới phun mưa làm bắn giọt vi khuẩn trên lá lốp đạm',
    epiThreshold: 'Đa nhân tố (Potnis et al., 2015; Velásquez et al., 2018): RH > 85% kèm mưa dông hoặc tưới phun mưa ép vi khuẩn xuyên qua khí khổng và thủy khổng, đặc biệt nặng khi dư đạm Urê và giữ hạt giống/tàn dư nhiễm khuẩn.',
    core: ['dom_giot_dau_seo_qua'], common: [], rare: ['rung_hoa_nut_qua'],
    refs: ['POTNIS2015', 'VELASQUEZ2018', 'APS_TOMATO'],
    check: 'Đốm lá nhỏ (1–3 mm) ướt mờ như thấm giọt dầu, không có vòng đồng tâm, khô đi dễ rách thủng tâm; trên quả xanh nổi nốt sẹo ghẻ nhám.',
    desc: 'Lây cực nhanh sau các trận mưa rào kèm gió lớn trên ớt, cà chua và họ cải (thối đen gân chữ V mép lá cải).',
    advice: [
      'Xử lý hạt giống bằng nước ấm 50°C trong 25 phút trước khi gieo để diệt nguồn khuẩn mang theo hạt.',
      'Tuyệt đối không đi tỉa cành, hái trái khi tán lá đang ướt sương/nước mưa; ngưng tưới phun mưa.',
      'Phun phòng bằng vi khuẩn đối kháng Bacillus amyloliquefaciens / B. subtilis hoặc thuốc gốc Đồng (kiểm tra kỹ thời gian cách ly).',
    ] },

  { id: 'moc_xam_botrytis', short: 'Mốc xám Botrytis', name: 'Bệnh mốc xám hoa, lá & quả', cause: 'Nấm hoại sinh Botrytis cinerea',
    crops: ['cachua', 'dualeo', 'daudo', 'ot', 'ngaicuu'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_lanh_suong'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_nang_gat_kho', 'kh_mua_nong_am'],
    soils: ['dat_ung'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure', 'dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Trời rét ẩm 15–22°C, mưa phùn (RH > 90%) + tán rậm thiếu Canxi làm mềm mô hoa quả',
    epiThreshold: 'Đa nhân tố (Williamson et al., 2007; Marschner, 2012): ở 18–23°C và RH > 90%, nấm xâm nhiễm qua cánh hoa tàn và vết cắt tỉa; cây thiếu Canxi hoặc thừa Đạm có thành tế bào pectin mỏng rất dễ thối mốc xám hàng loạt.',
    core: ['moc_xam_tro'], common: [], rare: ['rung_hoa_nut_qua'],
    refs: ['WILLIAMSON2007', 'WMO134', 'APS_TOMATO'],
    check: 'Trên cánh hoa héo, vết cắt tỉa cành hoặc cuống quả phủ một lớp lông nấm màu xám nâu / xám tro dày, búng nhẹ bay bụi bào tử.',
    desc: 'Gây thối rụng hoa hàng loạt và thối mềm quả giai đoạn nuôi trái – cận thu hoạch trong vụ Đông Xuân mưa phùn.',
    advice: [
      'Tỉa cành/lá già vào buổi trưa nắng ráo để vết thương mau khô sẹo; rung nhẹ giàn cho cánh hoa tàn rụng khỏi chùm quả non.',
      'Bổ sung Canxi–Bo làm cứng thành tế bào vỏ quả; thu gom hoa quả mốc vào túi nilon kín.',
      'Phun nấm đối kháng Trichoderma harzianum hoặc Bacillus subtilis bảo vệ vết thương và chùm hoa (PHI = 0).',
    ] },

  { id: 'thoi_hach_sclerotinia', short: 'Thối hạch trắng', name: 'Bệnh thối mềm bông trắng hạch đen', cause: 'Nấm Sclerotinia sclerotiorum',
    crops: ['cachua', 'daudo', 'raucai', 'dualeo', 'ngaicuu'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_lanh_suong'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_nang_gat_kho', 'kh_mua_nong_am'],
    soils: ['dat_ung', 'dat_chua_ngheo_voi'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du', 'ipm_tan_ram_tuoi_mua'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Lạnh mát 15–22°C, sương ẩm + ruộng độc canh lưu hạch nấm dưới đất & tán khép kín',
    epiThreshold: 'Đa nhân tố (Bolton et al., 2006): hạch nấm tích lũy qua các vụ độc canh rau/đậu nảy quả thể apothecia khi đất mát 15–22°C ẩm liên tục 10 ngày và tán cây rậm rạp thiếu nắng.',
    core: ['than_bong_trang_hach_den'], common: [], rare: ['heo_xanh'],
    refs: ['BOLTON2006', 'AGRIOS2005', 'APS_TOMATO'],
    check: 'Chẻ dọc đoạn thân/cành bị phủ lớp bông trắng như gòn thấy bên trong ruột rỗng nằm sẵn các cục hạch nấm cứng màu đen tuyền dài 5–10 mm giống phân chuột.',
    desc: 'Bệnh ưa lạnh điển hình vụ Đông Xuân và vùng cao, ăn mục cả thân cành và quả trên giàn.',
    advice: [
      'Cắt bỏ và thu gom triệt để thân cành bệnh trước khi hạch đen rơi xuống đất.',
      'Trồng thưa, tỉa cành thông gió; luân canh ngập nước 3–4 tuần với lúa nước sẽ làm thối hủy hoàn toàn hạch nấm Sclerotinia.',
      'Bón chế phẩm nấm ký sinh hạch Coniothyrium minitans hoặc Trichoderma viride vào đất trước trồng.',
    ] },

  { id: 'heo_xanh_vk', short: 'Héo xanh VK', name: 'Bệnh héo xanh vi khuẩn', cause: 'Vi khuẩn mạch dẫn Ralstonia solanacearum',
    crops: ['cachua', 'ot', 'dualeo', 'gungnghe', 'cagaileo'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am', 'kh_nang_mua_dot_ngot'], subClimates: [], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_ung', 'dat_chua_ngheo_voi'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thua_dam_ure', 'dd_phan_tuoi_kem_huu_co'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach', 'th_luu_goc_tai_sinh'],
    climateNote: 'Mưa nóng ẩm (28–35°C) + đất trũng chua + độc canh họ Cà/Gừng & thừa đạm Urê',
    epiThreshold: 'Đa nhân tố (Hayward, 1991; Velásquez et al., 2018): nhiệt độ đất > 28–32°C kèm ngập úng, pH chua, bón đạm Urê và độc canh họ Cà/Gừng làm mật độ khuẩn mạch gỗ vượt ngưỡng 10⁸ CFU/g gây héo rũ tức thời.',
    core: ['heo_xanh'], common: [], rare: [],
    refs: ['HAYWARD1991', 'VELASQUEZ2018', 'VAAS_PPRI'],
    check: 'Cắt ngang đoạn thân sát gốc nhúng vào ly nước sạch trong suốt, sau 2–3 phút thấy luồng dịch nhầy trắng đục như khói sữa tuôn từ bó mạch xuống đáy ly.',
    desc: 'Cây đang xanh tươi bỗng héo rũ toàn cây vào trưa nắng khi lá vẫn xanh nguyên; chết hẳn sau 3–5 ngày.',
    advice: [
      'Nhổ bỏ nhẹ nhàng cả bầu đất cây bệnh, rắc 100–200g vôi nung (CaO) khử trùng hố trồng; không chữa được khi mạch dẫn đã tắc.',
      'Ngăn nước mưa/nước tưới chảy tràn từ vùng bệnh sang vùng lành; phòng trừ tuyến trùng để giảm vết thương rễ.',
      'Luân canh lúa nước 1–2 vụ, chọn củ gừng/giống sạch bệnh, hoặc ghép ngọn cà chua lên gốc cà tím kháng bệnh.',
    ] },

  { id: 'heo_vang_fusarium', short: 'Héo vàng Fusarium', name: 'Bệnh héo vàng mạch nâu / Thối khô củ rễ', cause: 'Nấm đất Fusarium oxysporum',
    crops: ['cachua', 'dualeo', 'daudo', 'dinhlang', 'gungnghe'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am', 'kh_giao_mua'], subClimates: ['kh_nang_mua_dot_ngot'], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_chua_ngheo_voi', 'dat_ung'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_canxi_bo_mg', 'dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_luu_goc_tai_sinh'],
    climateNote: 'Ấm ẩm 25–30°C + đất chua pH < 5,8 thiếu vôi + độc canh / lưu gốc lâu năm',
    epiThreshold: 'Đa nhân tố (APS Compendium, 2014; Marschner, 2012): nấm phát mạnh ở đất ấm 26–30°C, pH chua < 5,8 nghèo Canxi và bón đạm dạng Amôn/Urê (ngược lại đạm Nitrat Ca(NO₃)₂ + vôi pH 6,8 ức chế mạnh Fusarium).',
    core: ['vang_heo_cham_mach_nau'], common: [], rare: ['vang_la_gia'],
    refs: ['APS_TOMATO', 'AGRIOS2005', 'NIMM2006'],
    check: 'Chẻ dọc gốc thân sát cổ rễ thấy các bó mạch gỗ hóa nâu đỏ kéo dài lên thân nhưng KHÔNG có dịch sữa chảy ra khi ngâm nước.',
    desc: 'Lá vàng héo chậm từng bên phiến lá hoặc từng nhánh; gây thối rễ củ nghiêm trọng trên Đinh lăng năm 2–3 khi đất chua úng.',
    advice: [
      'Bón vôi nâng pH đất lên 6,5–6,8 và ưu tiên nguồn đạm Nitrat Ca(NO₃)₂ thay vì đạm Amôn/Urê.',
      'Tưới vùng rễ bằng nấm đối kháng Trichoderma spp. (≥ 10⁸ CFU/g) trộn phân hữu cơ hoai.',
      'Làm luống cao ≥ 30 cm cho đinh lăng và gừng, đảm bảo ráo nước ngay sau mưa.',
    ] },

  { id: 'lo_co_re', short: 'Lở cổ rễ', name: 'Bệnh lở cổ rễ (Damping-off cây con)', cause: 'Nấm Rhizoctonia solani / Oomycete Pythium spp.',
    crops: ['raucai', 'raula', 'daudo', 'cachua', 'ot', 'cagaileo', 'dinhlang', 'hungchanh'], stages: ['gd_cay_con'],
    climates: ['kh_lanh_suong', 'kh_mua_nong_am'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung', 'dat_chua_ngheo_voi'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_phan_tuoi_kem_huu_co'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som'],
    climateNote: 'Giá thể ươm lạnh ướt (Pythium) hoặc ấm ướt (Rhizoctonia) + phân chuồng chưa hoai & gieo dày',
    epiThreshold: 'Đa nhân tố (Agrios, 2005): gieo hạt quá dày trên giá thể bí nước kết hợp phân hữu cơ chưa hoai mục giải phóng dịch tiết kích thích Pythium (15–20°C) và Rhizoctonia (24–30°C) thắt cổ rễ hàng loạt.',
    core: ['lo_co_re_con'], common: [], rare: [],
    refs: ['AGRIOS2005', 'APS_TOMATO', 'VAAS_PPRI'],
    check: 'Ngay cổ rễ sát mặt đất bị teo tóp nhỏ lại như sợi chỉ, vỏ thối nâu làm cây con ngã rạp dù hai lá mầm/lá non vẫn còn xanh.',
    desc: 'Bệnh đặc trưng giai đoạn vườn ươm và cây con mới ra ngôi.',
    advice: [
      'Nhổ bỏ chòm cây bệnh, rắc tro bếp trộn vôi mỏng và giảm tưới để mặt luống khô thoáng.',
      'Ươm cây bằng khay bầu với giá thể tiệt trùng phối trộn sẵn nấm đối kháng Trichoderma.',
      'Khi chớm phát sinh ở vườn ươm rau màu: tưới gốc chế phẩm sinh học Validamycin hoặc Streptomyces.',
    ] },

  { id: 'heo_ru_goc', short: 'Héo rũ mốc trắng', name: 'Bệnh héo rũ gốc mốc trắng (Southern blight)', cause: 'Nấm Sclerotium rolfsii (Athelia rolfsii)',
    crops: ['cachua', 'ot', 'daudo', 'gungnghe', 'dinhlang', 'diephachau'], stages: ['gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_nang_mua_dot_ngot', 'kh_mua_nong_am'], subClimates: [], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_chua_ngheo_voi', 'tuoi_khong_deu'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_phan_tuoi_kem_huu_co', 'dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Nắng hạn gặp mưa rào (28–35°C) + đất chua pH < 6,0 + xác hữu cơ/phân tươi chưa hoai',
    epiThreshold: 'Đa nhân tố (Agrios, 2005; Garrett et al., 2006): nấm cần nguồn xác bã thực vật chưa phân hủy ở lớp đất mặt chua (pH 3,5–6,0); khi nắng hạn gặp mưa ấm 28–33°C, hạch nảy mầm tiết acid oxalic ăn mục cổ rễ (bị ức chế khi bón vôi Canxi + Trichoderma).',
    core: ['goc_nam_trang'], common: [], rare: ['heo_xanh'],
    refs: ['AGRIOS2005', 'GARRETT2006', 'APS_TOMATO'],
    check: 'Sát mặt đất có lớp tơ nấm trắng mọc tỏa hình rẻ quạt kèm hàng chục hạt hạch nấm tròn xoe (1–2 mm) màu nâu bóng như hạt cải.',
    desc: 'Nấm tiết acid oxalic làm mục nát cổ rễ khiến cây héo chết nhanh trong mùa nắng mưa xen kẽ.',
    advice: [
      'Dùng xẻng hớt gọn cả gốc cây lẫn lớp đất mặt bán kính 15 cm (chứa hạch nấm) đem tiêu hủy, rắc vôi nâng pH > 6,5.',
      'Cày lật sâu (> 20 cm) vùi hạch nấm và chỉ bón phân hữu cơ đã ủ hoai hoàn toàn giàu Trichoderma harzianum.',
    ] },

  { id: 'virus_xoan', short: 'Virus khảm/xoăn', name: 'Bệnh virus xoăn vàng lá / Khảm lá', cause: 'Begomovirus (TYLCV), CMV, ToMV… truyền qua bọ phấn & bọ trĩ',
    crops: ['cachua', 'ot', 'dualeo', 'daudo'], stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_nang_gat_kho'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_khong_che_chan_bay', 'ipm_lam_dung_hoa_hoc', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Nắng nóng khô hạn (> 30–35°C) + vườn ươm không che lưới chắn bọ phấn & cỏ dại ký chủ',
    epiThreshold: 'Đa nhân tố (Navas-Castillo et al., 2011): nhiệt độ 28–34°C khô ráo kết hợp canh tác hở không nhà lưới 50 mesh, còn cỏ dại họ Cà và phun hóa học gây kháng thuốc làm bọ phấn Bemisia tabaci di cư truyền virus 100% ruộng.',
    core: ['xoan_la', 'kham_vang'], common: ['con_trung_duoi'], rare: [],
    refs: ['NAVAS2011', 'GARRETT2006', 'APS_TOMATO'],
    check: 'Đọt non xoăn vặn, phiến lá thu nhỏ giòn cứng, loang lổ mảng xanh đậm – vàng nhạt; mặt dưới lá có bọ phấn trắng hoặc bọ trĩ.',
    desc: 'Bệnh hệ thống nội bào do virus nên hoàn toàn KHÔNG thể chữa khỏi cây đã nhiễm bằng thuốc.',
    advice: [
      'Nhổ tiêu hủy sớm cây chớm bệnh; sát khuẩn kéo tỉa bằng cồn 70° hoặc dung dịch xà phòng để ngăn lây cơ giới (ToMV).',
      'Che nhà lưới chắn côn trùng (≥ 50 mesh) ở giai đoạn vườn ươm, treo bẫy dính vàng, phủ màng bạc phản quang.',
      'Chọn giống mang gen kháng Ty-1/Ty-2/Ty-3 đối với cà chua ở vụ nắng nóng.',
    ] },

  { id: 'than_thu', short: 'Thán thư', name: 'Bệnh thán thư (Anthracnose thối lõm quả)', cause: 'Nấm Colletotrichum scovillei / C. truncatum / C. gloeosporioides',
    crops: ['ot', 'cachua', 'dualeo', 'daudo', 'diephachau'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am'], subClimates: ['kh_nang_mua_dot_ngot'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure', 'dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_cua_so_thu_hoach', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Mưa dầm nóng ẩm (26–32°C, LWD ≥ 6h) + kỳ quả chín đường độ cao & tàn dư trái thối rụng',
    epiThreshold: 'Đa nhân tố (WMO-No. 134; APS, 2014): bào tử nhầy bắn lên từ trái bệnh rụng dưới đất khi mưa rào/tưới mưa; quả vào cửa sổ thu hoạch giảm hợp chất kháng nấm tự nhiên và vỏ mỏng thiếu Canxi bị thối lõm đồng loạt.',
    core: ['qua_thoi_lom'], common: [], rare: ['dom_nho_vien_vang'],
    refs: ['WMO134', 'APS_TOMATO', 'VAAS_PPRI'],
    check: 'Vết bệnh trên vỏ trái lõm sâu hình tròn đồng tâm, tâm vết tiết khối bào tử nhầy màu hồng cam (hoặc gai đen acervuli).',
    desc: 'Tác nhân gây thất thu số 1 trên ớt giai đoạn nuôi quả đến cửa sổ thu hoạch trong mùa mưa.',
    advice: [
      'Thu hái kịp thời trái vừa chín tới; nhặt sạch toàn bộ trái thối trên cây và rụng dưới đất đem chôn vôi.',
      'Phủ rơm/màng phủ ngăn hạt mưa đập bắn bào tử từ mặt đất lên tầng quả dưới.',
      'Trong cửa sổ thu hoạch chỉ phun Bacillus subtilis / Chaetomium (PHI = 0); ngoài kỳ thu nếu dùng Azoxystrobin bắt buộc giữ PHI 7–14 ngày.',
    ] },

  { id: 'thoi_nhun', short: 'Thối nhũn VK', name: 'Bệnh thối nhũn vi khuẩn (Bacterial soft rot)', cause: 'Vi khuẩn Pectobacterium carotovorum & Dickeya spp.',
    crops: ['raucai', 'raula', 'hanhla', 'gungnghe', 'hungchanh', 'diephachau'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am', 'kh_nang_mua_dot_ngot'], subClimates: [], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thua_dam_ure', 'dd_phan_tuoi_kem_huu_co'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_cua_so_thu_hoach', 'th_luu_goc_tai_sinh'],
    climateNote: 'Mưa ngập nóng ẩm (27–33°C) + bẹ/củ mọng nước thừa đạm Urê hoặc vết cắt thu hái',
    epiThreshold: 'Đa nhân tố (Charkowski, 2018; Marschner, 2012): ở 27–32°C đất đọng nước thiếu oxy, cây bón thừa đạm thiếu Canxi có vách tế bào nghèo pectate canxi nên enzyme vi khuẩn làm nhũn rữa bẹ cải/củ gừng chỉ sau 24–48 giờ.',
    core: ['thoi_nhun'], common: [], rare: [],
    refs: ['CHARKOWSKI2018', 'AGRIOS2005', 'VAAS_PPRI'],
    check: 'Mô bẹ cải, gốc hành hoặc củ gừng mọng nước nhũn rữa như cháo, bốc mùi hôi thối nồng nặc.',
    desc: 'Xâm nhập qua vết sâu cắn, vết thu cắt lứa trước hoặc lỗ khí củ gừng ngập nước.',
    advice: [
      'Nhổ bỏ ngay khóm thối vào xô kín (không để nước nhầy rớt ra luống), rắc vôi bột khử trùng ổ bệnh.',
      'Ngưng bón đạm, bổ sung Canxi củng cố vách tế bào calcium pectate chống enzyme pectate lyase.',
      'Phòng ngừa bằng Bacillus subtilis hoặc Kasugamycin sinh học.',
    ] },

  { id: 'gi_sat', short: 'Gỉ sắt', name: 'Bệnh gỉ sắt (Rust)', cause: 'Nấm ký sinh bắt buộc Puccinia nakanishikii (sả) / Uromyces appendiculatus (đậu)',
    crops: ['sa', 'daudo', 'hanhla', 'diephachau', 'hungchanh'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_giao_mua', 'kh_mua_nong_am'], subClimates: ['kh_lanh_suong'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_chua_ngheo_voi'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure', 'dd_thieu_kali_nuoi_qua'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_cua_so_thu_hoach', 'th_luu_goc_tai_sinh'],
    climateNote: 'Giao mùa sương đêm đọng lâu (18–26°C) + bụi lưu gốc rậm rạp chưa tỉa bẹ khô',
    epiThreshold: 'Đa nhân tố (WMO-No. 134; NIMM, 2006): bụi sả lưu gốc nhiều lứa không bóc bẹ già hoặc giàn đậu trồng dày thiếu Kali giữ màng sương đêm LWD ≥ 6–8 giờ ở 18–25°C làm bùng phát bào tử hạ gỉ sắt.',
    core: ['gi_sat'], common: [], rare: ['vang_la_gia'],
    refs: ['WMO134', 'NIMM2006', 'CABI_COMP'],
    check: 'Quệt ngón tay lên các nốt u nhỏ nứt biểu bì mặt dưới lá thấy bột mịn màu nâu đỏ/da cam như gỉ sắt dính tay.',
    desc: 'Làm cháy khô lá sả giảm mạnh sản lượng tinh dầu, khô rụng lá đậu cove và diệp hạ châu.',
    advice: [
      'Tỉa bỏ lá già nhiễm bệnh; trên bụi Sả ≥ 105 ngày tuổi nên thu cắt đồng loạt sát gốc 5–7 cm, dọn sạch lá khô và bón phân hữu cơ + Kali tái sinh lứa mới.',
      'Trồng khoảng cách thoáng đón nắng sáng.',
      'Trên dược liệu ưu tiên phun Lưu huỳnh ướt (Sulfur) hoặc Bacillus/Trichoderma (ngưng trước thu hái ≥ 7 ngày).',
    ] },

  { id: 'phan_trang', short: 'Phấn trắng', name: 'Bệnh phấn trắng (Powdery mildew)', cause: 'Nấm Podosphaera xanthii / Erysiphe / Leveillula taurica',
    crops: ['dualeo', 'ot', 'daudo', 'cachua', 'hungchanh', 'diephachau'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_giao_mua', 'kh_nang_gat_kho'], subClimates: [], forbidClimates: ['kh_mua_nong_am'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Giao mùa hanh khô (RH 50–75%), đêm mát + tán lá trong giàn khuất nắng thừa Đạm',
    epiThreshold: 'Đa nhân tố (Agrios, 2005; APS, 2017): bào tử phấn trắng nảy mầm trong không khí khô râm mát ở tầng lá khuất nắng giàu đạm mà không cần nước mưa (mưa rào lớn rửa trôi bào tử).',
    core: ['phan_trang'], common: [], rare: ['vang_la_gia'],
    refs: ['AGRIOS2005', 'APS_CUCURBIT', 'APS_TOMATO'],
    check: 'Mặt lá phủ từng đốm đến cả mảng bột trắng mịn như rắc bột mì, lá bên dưới úa vàng khô giòn.',
    desc: 'Phát triển rất mạnh ở tầng lá bánh tẻ râm khuất trong tiết giao mùa khô hanh hoặc nhà màng.',
    advice: [
      'Tỉa lá già khuất nắng tạo độ thoáng; phun tia nước rửa tán lá vào buổi sáng nắng (nước tự do ức chế bào tử phấn trắng!).',
      'Giải pháp an toàn GACP/hữu cơ (PHI = 0): phun Kali bicarbonat (KHCO₃) hoặc Baking soda (NaHCO₃) 0,4–0,5% + 2 ml dầu thực vật nhũ hóa/lít nước.',
      'Hoặc dùng Lưu huỳnh ướt sinh học khi nhiệt độ môi trường < 32°C.',
    ] },

  { id: 'dom_la', short: 'Đốm lá nấm', name: 'Bệnh đốm lá nấm (Cercospora / Septoria)', cause: 'Nấm Cercospora / Septoria lycopersici / Phyllosticta',
    crops: ['dinhlang', 'ngaicuu', 'raula', 'raucai', 'daudo', 'gungnghe', 'cagaileo'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am', 'kh_giao_mua'], subClimates: [], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_ung', 'dat_chua_ngheo_voi'], forbidSoils: [],
    nutritions: ['dd_thieu_kali_nuoi_qua'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_tan_ram_tuoi_mua', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_luu_goc_tai_sinh'],
    climateNote: 'Mưa nhiều ẩm cao > 85% (22–28°C) + tán cây lưu gốc rậm rạp & lá già rụng tại gốc',
    epiThreshold: 'Đa nhân tố (APS, 2014; NIMM, 2006): ổ bào tử pycnidia tồn lưu trên lá bệnh rụng dưới gốc bắn ngược lên tầng lá dưới khi mưa hoặc tưới phun mưa kéo dài LWD > 12 giờ.',
    core: ['dom_nho_vien_vang'], common: [], rare: ['vang_la_gia'],
    refs: ['APS_TOMATO', 'NIMM2006', 'VAAS_PPRI'],
    check: 'Các đốm tròn nhỏ (2–5 mm) tâm xám trắng (thường có chấm đen nhỏ pycnidia ở giữa tâm), viền nâu tím hoặc quầng vàng rõ.',
    desc: 'Gây rụng lá sớm từ tầng dưới lên trên đinh lăng, ngải cứu, rau ăn lá và đậu đỗ.',
    advice: [
      'Thu gom lá rụng dưới gốc; tỉa thưa cành lá gốc đinh lăng từ năm thứ 2 theo khuyến cáo GACP.',
      'Tưới gốc thay vì tưới phun mưa lên tán lá.',
      'Phun chế phẩm nấm đối kháng Chaetomium cupreum / Trichoderma.',
    ] },

  { id: 'sung_re_cai', short: 'Sưng rễ họ cải', name: 'Bệnh sưng rễ rau họ thập tự (Clubroot)', cause: 'Protist ký sinh nội bào Plasmodiophora brassicae',
    crops: ['raucai'], stages: ['gd_cay_con', 'gd_than_la'],
    climates: ['kh_mua_nong_am', 'kh_giao_mua'], subClimates: ['kh_lanh_suong'], forbidClimates: ['kh_nang_gat_kho'],
    soils: ['dat_chua_ngheo_voi', 'dat_ung'], forbidSoils: ['dat_cat_kho_kiem', 'dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som'],
    climateNote: 'Mưa ẩm + đất chua pH < 5,7 không bón vôi + chuyên canh độc canh rau họ cải',
    epiThreshold: 'Đa nhân tố kinh điển (Dixon, 2009): bào tử nghỉ tồn tại trong đất độc canh họ Cải 7–10 năm; chỉ nảy mầm bơi xâm nhiễm lông hút khi hội đủ 3 nhân tố: đất chua pH < 5,7 + thiếu Canxi/Bo + ẩm độ đất > 70% (bị khóa hoàn toàn khi nâng pH ≥ 6,8–7,2).',
    core: ['re_u'], common: ['heo_xanh'], rare: ['vang_la_gia'],
    refs: ['DIXON2009', 'VAAS_PPRI', 'TCVN2017'],
    check: 'Nhổ cây cải héo trưa lên thấy rễ cái và rễ bên phình to thành thỏi mập hoặc khối u sần sùi như ngón tay dị dạng.',
    desc: 'Đối tượng hủy diệt vùng chuyên canh rau họ Thập tự trên đất chua không luân canh.',
    advice: [
      'Thu gom toàn bộ rễ sưng đem đốt/chôn vôi sâu (tuyệt đối không vứt xuống mương nước tưới).',
      'Bón vôi CaO / Dolomite trước trồng 10–14 ngày nâng pH đất lên 6,8–7,2 kết hợp bổ sung Canxi – Bo.',
      'Luân canh bắt buộc ≥ 2–3 năm/vụ dài với cây không thuộc họ Brassicaceae.',
    ] },

  { id: 'tuyen_trung', short: 'Tuyến trùng rễ', name: 'Tuyến trùng nốt sưng rễ (Root-knot nematode)', cause: 'Tuyến trùng Meloidogyne incognita / M. javanica',
    crops: ['cachua', 'ot', 'dualeo', 'gungnghe', 'dinhlang', 'cagaileo', 'hungchanh'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_giao_mua', 'kh_nang_gat_kho'], subClimates: ['kh_mua_nong_am'], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: ['dat_ung', 'dat_toi_xop_chuan'],
    nutritions: ['dd_phan_tuoi_kem_huu_co', 'dd_thieu_kali_nuoi_qua'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_luu_goc_tai_sinh'],
    climateNote: 'Ấm nóng 25–32°C + đất cát pha nghèo hữu cơ + độc canh / lưu gốc nhiều năm',
    epiThreshold: 'Đa nhân tố (Jones et al., 2013): ấu trùng J2 di chuyển cực nhanh trong khe thoáng đất cát pha nghèo mùn ở 25–30°C trên ruộng độc canh hoặc vườn dược liệu lưu gốc; ngược lại đất giàu hữu cơ vi sinh và luân canh ngập lúa diệt > 90% J2.',
    core: ['re_u'], common: ['vang_la_gia'], rare: ['heo_xanh'],
    refs: ['JONES2013', 'APS_TOMATO', 'NIMM2006'],
    check: 'Rửa sạch rễ thấy các nốt u tròn nối tiếp như chuỗi hạt trên rễ tơ (khác u thỏi to trên đất chua của sưng rễ cải).',
    desc: 'Làm cây vàng còi cọc như thiếu phân, héo rũ trưa nắng và mở đường cho Ralstonia & Fusarium.',
    advice: [
      'Cày phơi ải đất nắng gắt hoặc luân canh lúa nước ngập 1 vụ (diệt > 90% ấu trùng J2).',
      'Bón phân hữu cơ giàu chitin/vỏ trấu + nấm ký sinh trứng tuyến trùng Purpureocillium lilacinum và Trichoderma.',
      'Trồng xen Cúc vạn thọ (Tagetes patula) quanh luống.',
    ] },

  { id: 'ngo_doc_phan_man_phen', short: 'Cháy rễ / Ngộ độc phân', name: 'Cháy rễ sinh lý (Xót phân / Ngộ độc mặn – phèn)', cause: 'Áp suất thẩm thấu dung dịch đất cao (EC > 3,5 dS/m) hoặc pH quá chua / phân chưa hoai',
    crops: ALL_CROPS, stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_nang_gat_kho', 'kh_nang_mua_dot_ngot'], subClimates: ['kh_giao_mua'], forbidClimates: [],
    soils: ['tuoi_khong_deu', 'dat_chua_ngheo_voi'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_phan_tuoi_kem_huu_co', 'dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Nắng gắt ETo cao + rải phân hóa học đặc sát gốc / phân tươi / nước tưới nhiễm mặn',
    epiThreshold: 'Đa nhân tố (FAO-56; Marschner, 2012): bón phân chưa hoai hoặc phân vô cơ đậm đặc gặp trời nắng khô ETo cao làm nồng độ muối vùng rễ vọt quá EC > 3,5–4,0 dS/m, rút nước ngược gây cháy đen chóp rễ tơ.',
    core: ['chay_chop_re_den'], common: [], rare: ['chay_dau_la'],
    refs: ['FAO56', 'MARSCHNER2012', 'TCVN2017'],
    check: 'Triệu chứng táp lá xuất hiện ĐỒNG LOẠT chỉ 1–3 ngày sau bón phân/tưới nước mặn; nhổ lên chóp rễ trắng bị thâm đen quắt lại.',
    desc: 'Lá táp cháy rìa, đọt héo rũ đồng loạt dù đất vẫn ẩm.',
    advice: [
      'Tưới xả đẫm ngay bằng nước ngọt sạch 2–3 lần (khơi rãnh xả bỏ nước rửa mặn/phân).',
      'Ngưng toàn bộ phân hóa học; sau 3–5 ngày tưới phục hồi rễ bằng Humic acid loãng + nấm Trichoderma.',
      'Luôn ủ hoai mục phân chuồng ≥ 60–90 ngày và pha thật loãng phân thúc khi trời nắng hạn.',
    ] },

  { id: 'rep_bo_phan', short: 'Rệp / Bọ phấn', name: 'Rệp muội, Rệp sáp, Bọ phấn trắng chích hút', cause: 'Aphis gossypii, Myzus persicae, Bemisia tabaci, Pseudococcus',
    crops: ALL_CROPS, stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_giao_mua', 'kh_nang_gat_kho'], subClimates: [], forbidClimates: ['kh_mua_nong_am'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_lam_dung_hoa_hoc', 'ipm_khong_che_chan_bay'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Ấm khô (24–32°C) + bón thừa đạm giàu acid amin nhựa cây & diệt mất bọ rùa thiên địch',
    epiThreshold: 'Đa nhân tố (Marschner, 2012; Navas-Castillo et al., 2011): bón dư Đạm làm tăng vọt hàm lượng acid amin tự do trong mạch rây (phloem) kích thích sức đẻ trinh sản của rệp/bọ phấn gấp 3 lần, càng nặng khi phun thuốc phổ rộng diệt mất bọ rùa đỏ thiên địch.',
    core: ['con_trung_duoi'], common: [], rare: ['xoan_la'],
    refs: ['NAVAS2011', 'MARSCHNER2012', 'VAAS_PPRI'],
    check: 'Mặt dưới lá non/chồi ngọn có đàn rệp, rệp sáp bông trắng hoặc bọ phấn trắng bay lên khi rung cây; mặt lá dính mật.',
    desc: 'Làm chùn xoăn ngọn non, suy yếu cây và truyền bệnh virus khảm lá.',
    advice: [
      'Giảm đạm vô cơ; treo bẫy dính vàng (20–30 bẫy/1.000 m²); phun tia nước rửa mặt dưới lá buổi sáng.',
      'Phun chế phẩm an toàn PHI = 0: xà phòng Kali sinh học (1%), dầu khoáng nông nghiệp (0,5%), tinh dầu Neem hoặc dịch Tỏi – Ớt – Gừng.',
      'Bảo tồn bọ rùa đỏ thiên địch và diệt tổ kiến cộng sinh tha rệp sáp.',
    ] },

  { id: 'bo_tri', short: 'Bọ trĩ (Bù lạch)', name: 'Bọ trĩ (Bù lạch) hại đọt, hoa & lá', cause: 'Thrips palmi / Thrips tabaci / Frankliniella',
    crops: ['ot', 'dualeo', 'hanhla', 'cachua', 'daudo', 'hungchanh'], stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_nang_gat_kho'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_lanh_suong', 'kh_mua_nong_am'],
    soils: ['dat_cat_kho_kiem', 'tuoi_khong_deu'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_lam_dung_hoa_hoc', 'ipm_khong_che_chan_bay'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Nắng nóng khô hạn (> 30–35°C) + đất khô tơi cho nhộng vũ hóa & kháng thuốc hóa học',
    epiThreshold: 'Đa nhân tố (Reitz et al., 2020): vòng đời rút còn 10–12 ngày khi khô nóng, mặt đất khô không phủ màng bạc giúp nhộng hóa trưởng thành > 90%, đồng thời phun lặp thuốc hóa học diệt sạch bọ xít bắt mồi Orius gây tái bùng dịch dữ dội.',
    core: ['vay_bac'], common: ['xoan_la'], rare: ['chay_dau_la'],
    refs: ['REITZ2020', 'VAAS_PPRI'],
    check: 'Đập nhẹ ngọn non hoặc bông hoa lên tờ giấy trắng thấy côn trùng nhỏ li ti (1 mm) thon dài màu vàng sẫm bò nhanh.',
    desc: 'Làm lá ớt/dưa xoăn cong vểnh lên trên, mặt dưới ánh bạc đồng; làm cọng hành bạc trắng tía gãy.',
    advice: [
      'Treo bẫy dính màu XANH DƯƠNG và phủ màng bạc trên mặt luống chặn nhộng hóa trưởng thành.',
      'Tưới phun sương chiều mát tăng ẩm độ tán lá làm giảm tốc độ sinh sản của bọ trĩ.',
      'Luân phiên nấm ký sinh Beauveria bassiana / Metarhizium anisopliae với dầu Neem hoặc Spinetoram sinh học.',
    ] },

  { id: 'nhen_do', short: 'Nhện đỏ', name: 'Nhện đỏ hai chấm / Nhện trắng hại đọt', cause: 'Tetranychus urticae / Polyphagotarsonemus latus',
    crops: ['dualeo', 'cachua', 'ot', 'daudo', 'dinhlang', 'cagaileo', 'ngaicuu'], stages: ['gd_than_la', 'gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_nang_gat_kho'], subClimates: [], forbidClimates: ['kh_lanh_suong', 'kh_mua_nong_am'],
    soils: ['dat_cat_kho_kiem', 'tuoi_khong_deu'], forbidSoils: ['dat_ung'],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_lam_dung_hoa_hoc'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Nắng nóng khô hạn (> 32°C, RH < 50%) + bùng phát thứ cấp do lạm dụng thuốc Pyrethroid',
    epiThreshold: 'Đa nhân tố sinh thái (CABI Compendium; FAO-56): VPD cao rút vòng đời nhện còn 5–7 ngày; đặc biệt việc lạm dụng thuốc trừ sâu cúc tổng hợp (Pyrethroid) tiêu diệt sạch nhện bắt mồi Phytoseiidae và kích thích sinh sản (hormoligosis) làm nhện đỏ bùng nổ cháy vườn.',
    core: ['cham_vang_to_nhen'], common: [], rare: ['xoan_la'],
    refs: ['CABI_COMP', 'FAO56', 'APS_CUCURBIT'],
    check: 'Mặt trên lá lấm tấm chấm li ti màu vàng đồng khô cứng; quệt giấy trắng vào mặt dưới lá thấy vệt đỏ nâu di động và mạng tơ mịn.',
    desc: 'Hút kiệt dịch diệp lục làm lá cháy đồng khô rụng hàng loạt trong mùa nắng nóng.',
    advice: [
      'Tưới phun sương mạnh rửa mặt dưới lá định kỳ nâng ẩm độ tiểu khí hậu tán lá > 70%.',
      'Ngưng tuyệt đối thuốc trừ sâu nhóm Pyrethroid để phục hồi quần thể nhện bắt mồi thiên địch.',
      'Phun dầu khoáng SK Enspray (PHI = 0) hoặc Lưu huỳnh ướt / Abamectin sinh học ướt đẫm mặt dưới lá chiều mát.',
    ] },

  { id: 'bo_nhay', short: 'Bọ nhảy', name: 'Bọ nhảy sọc cong hại rau họ cải', cause: 'Phyllotreta striolata (Coleoptera: Chrysomelidae)',
    crops: ['raucai', 'raula'], stages: ['gd_cay_con', 'gd_than_la'],
    climates: ['kh_nang_gat_kho', 'kh_giao_mua'], subClimates: [], forbidClimates: ['kh_mua_nong_am'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: ['dat_ung'],
    nutritions: ['dd_phan_tuoi_kem_huu_co'], forbidNutritions: [],
    ipms: ['ipm_khong_che_chan_bay', 'ipm_doc_canh_tan_du', 'ipm_lam_dung_hoa_hoc'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som'],
    climateNote: 'Nắng ấm khô ráo (25–32°C) + chuyên canh cải liên tục không che vòm lưới chắn',
    epiThreshold: 'Đa nhân tố (CABI Compendium; VAAS-PPRI): gieo rau cải nối vụ liên tục trên đất khô ráo không ngâm nước diệt nhộng và không căng vòm lưới mắt 1 mm làm bọ trưởng thành từ luống bên nhảy sang ăn trụi cây mầm trong 2–3 ngày.',
    core: ['lo_li_ti_bo_nhay'], common: [], rare: ['re_u'],
    refs: ['CABI_COMP', 'VAAS_PPRI', 'TCVN2017'],
    check: 'Lá cải non thủng lỗ tròn li ti như rây bột; khua tay thấy bọ đen bóng cánh có 2 sọc vàng cong bật nhảy tanh tách.',
    desc: 'Gây hại kép cả trên lá (trưởng thành) lẫn dưới rễ (ấu trùng).',
    advice: [
      'Sau thu hoạch cày lật phơi ải 7–10 ngày hoặc ngâm ngập nước ruộng 2–3 ngày diệt toàn bộ trứng và nhộng.',
      'Che vòm lưới chắn côn trùng (mắt lưới 0,8–1 mm) ngay sau gieo hạt – hiệu quả > 95% không tốn thuốc.',
      'Kết hợp bẫy dính vàng đặt thấp cách mặt luống 15–20 cm và nấm xanh Metarhizium anisopliae.',
    ] },

  { id: 'bo_rua_28_cham', short: 'Bọ rùa 28 chấm', name: 'Bọ rùa ăn lá họ Cà (28 chấm)', cause: 'Henosepilachna vigintioctopunctata (Epilachna)',
    crops: ['cagaileo', 'cachua', 'ot', 'dualeo'], stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_giao_mua', 'kh_mua_nong_am'], subClimates: ['kh_nang_gat_kho'], forbidClimates: ['kh_lanh_suong'],
    soils: [], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_khong_che_chan_bay', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_luu_goc_tai_sinh'],
    climateNote: 'Ấm ẩm 24–30°C + vườn Cà gai leo lưu gốc / cỏ dại họ Cà quanh bờ không vệ sinh',
    epiThreshold: 'Đa nhân tố (CABI Compendium; NIMM, 2006): quần thể tích lũy cao trên ruộng Cà gai leo lưu gốc nhiều lứa và cỏ lu lu đực (Solanum nigrum) quanh bờ ở 25–29°C.',
    core: ['an_bieu_bi_mang'], common: [], rare: [],
    refs: ['CABI_COMP', 'NIMM2006', 'WHO2003'],
    check: 'Lá chỉ còn trơ lớp biểu bì trắng mỏng như màng lưới; vỏ bọ màu nâu cam mờ có 12–28 chấm đen và ấu trùng vàng có gai.',
    desc: 'Sâu hại phổ biến nhất trên vùng trồng dược liệu Cà gai leo và cà tím, cà chua.',
    advice: [
      'Theo quy trình GACP Cà gai leo: ngắt bỏ ổ trứng vàng mặt dưới lá và bắt trưởng thành lúc sáng sớm.',
      'Dọn sạch cỏ dại họ Cà quanh bờ ruộng.',
      'Phun vi khuẩn Bacillus thuringiensis (Bt) phối hợp nấm trắng Beauveria bassiana hoặc Azadirachtin.',
    ] },

  { id: 'sau_an_la', short: 'Sâu ăn lá', name: 'Sâu tơ, Sâu khoang, Sâu xanh ăn lá', cause: 'Plutella xylostella, Spodoptera litura, Helicoverpa armigera',
    crops: ['raucai', 'raula', 'ngaicuu', 'cagaileo', 'dinhlang', 'hungchanh', 'daudo', 'cachua', 'ot'],
    stages: ['gd_cay_con', 'gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_giao_mua', 'kh_nang_gat_kho'], subClimates: [], forbidClimates: ['kh_mua_nong_am'],
    soils: [], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: ['ipm_lam_dung_hoa_hoc', 'ipm_khong_che_chan_bay'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Ấm khô (22–30°C) + lá non xanh mướt thừa Đạm & phun hóa học diệt ong ký sinh Cotesia',
    epiThreshold: 'Đa nhân tố (Furlong et al., 2013): sâu tơ Plutella kháng hầu hết nhóm thuốc tổng hợp; khi lạm dụng hóa học làm tuyệt diệt ong ký sinh Cotesia/Diadegma trên ruộng rau bón thừa đạm không bẫy Pheromone, mật độ sâu tăng bùng nổ.',
    core: ['la_thung'], common: [], rare: [],
    refs: ['FURLONG2013', 'VAAS_PPRI', 'WHO2003'],
    check: 'Lá thủng lỗ lớn hoặc khuyết rìa kèm các viên phân sâu xanh đen ẩm; ổ trứng sâu khoang phủ lông vàng nâu mặt dưới lá.',
    desc: 'Ăn trụi diện tích lá nhanh vào ban đêm, giảm mạnh năng suất sinh khối rau và dược liệu.',
    advice: [
      'Ngắt bỏ lá mang ổ trứng sâu khoang; đặt bẫy Pheromone giới tính (3–5 bẫy/1.000 m²).',
      'Bảo tồn ong ký sinh Cotesia plutellae và Diadegma semiclausum.',
      'Phun chế phẩm vi sinh đặc hiệu Bt (Bacillus thuringiensis), virus NPV hoặc Spinosad vào chiều mát.',
    ] },

  { id: 'sau_duc_ong_than', short: 'Sâu đục ống/thân', name: 'Sâu xanh da láng đục cọng hành / Giòi đục thân đậu', cause: 'Spodoptera exigua (hành) / Ophiomyia phaseoli (đậu)',
    crops: ['hanhla', 'daudo', 'cachua'], stages: ['gd_cay_con', 'gd_than_la'],
    climates: ['kh_nang_gat_kho'], subClimates: ['kh_giao_mua'], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_cat_kho_kiem'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_lam_dung_hoa_hoc', 'ipm_khong_che_chan_bay', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som'],
    climateNote: 'Nắng nóng khô hạn 28–35°C + chuyên canh hành/đậu kháng thuốc & không đặt bẫy ngài đêm',
    epiThreshold: 'Đa nhân tố (CABI Compendium): mùa khô nóng 28–34°C rút thời gian ủ trứng S. exigua còn 2 ngày; sâu tuổi 2 chui tọt vào lòng ống hành tránh thuốc tiếp xúc nên phun hóa học truyền thống thất bại hoàn toàn.',
    core: ['sau_duc_ong_than'], common: [], rare: ['la_thung'],
    refs: ['CABI_COMP', 'VAAS_PPRI'],
    check: 'Bóc ống hành bị trắng gãy thấy sâu non xanh nhẵn bóng nằm bên trong cùng phân; trên đậu con gốc thân phình nứt nâu chứa nhộng giòi.',
    desc: 'Đối tượng kháng thuốc và khó phòng trị bậc nhất trên hành lá mùa nắng.',
    advice: [
      'Ngắt tiêu hủy ngay các chóp lá hành mang ổ trứng bọc lông trắng và các cọng chớm có sâu chui trong ống.',
      'Đặt bẫy Pheromone S. exigua và bẫy bả chua ngọt bắt ngài đêm.',
      'Phun virus đặc hiệu SeNPV hoặc Bt + chất bám dính sinh học lúc chiều tối khi sâu tuổi 1 mới nở.',
    ] },

  { id: 'sau_duc_qua_ruoi', short: 'Sâu/Ruồi đục quả', name: 'Sâu đục quả đậu / Ruồi vàng đục trái bầu bí', cause: 'Maruca vitrata (đậu) / Bactrocera cucurbitae & B. dorsalis',
    crops: ['dualeo', 'daudo', 'cachua', 'ot'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_mua_nong_am', 'kh_giao_mua'], subClimates: ['kh_nang_mua_dot_ngot'], forbidClimates: ['kh_lanh_suong'],
    soils: ['dat_toi_xop_chuan', 'dat_ung'], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_khong_che_chan_bay', 'ipm_doc_canh_tan_du'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_cua_so_thu_hoach', 'th_mang_tai_nuoi_qua'],
    climateNote: 'Ấm ẩm 25–32°C + kỳ quả non–thu hoạch không bao trái, không bẫy Protein & bỏ trái rụng',
    epiThreshold: 'Đa nhân tố (CABI Compendium; APS, 2017): giàn bầu bí/dưa không bao trái, không treo bả Protein và để trái thối rụng trên mặt đất ẩm mềm cho dòi chui xuống hóa nhộng làm mật độ ruồi vàng tăng vọt ngay cửa sổ thu hoạch.',
    core: ['qua_bi_duc_lo'], common: [], rare: [],
    refs: ['CABI_COMP', 'APS_CUCURBIT', 'VAAS_PPRI'],
    check: 'Trái mướp/khổ qua/dưa leo có chấm chích rỉ nhựa vàng, bổ ra có dòi trắng; trên đậu sâu non kết tơ dính hoa héo vào trái non đục lỗ.',
    desc: 'Gây thối rụng trái hàng loạt ngay trong giai đoạn thu hoạch rộ (khi không được phép phun thuốc hóa học).',
    advice: [
      'Gom toàn bộ trái rụng/bị chích vào túi nilon buộc kín phơi nắng 5–7 ngày diệt dòi, cắt nguồn nhộng dưới đất.',
      'Bao trái bằng túi lưới/túi giấy ngay sau khi thụ phấn 2–3 ngày + treo bả Protein thủy phân ở hàng rào quanh vườn.',
      'Với sâu đục quả đậu Maruca: phun Bt hoặc Spinosad đúng lúc cây nhú nụ hoa.',
    ] },

  { id: 'sau_ve_bua', short: 'Sâu vẽ bùa', name: 'Dòi đục lá (Leafminer)', cause: 'Liriomyza sativae / Liriomyza trifolii',
    crops: ['cachua', 'dualeo', 'daudo', 'raucai', 'raula', 'hungchanh', 'ot'], stages: ['gd_cay_con', 'gd_than_la'],
    climates: ['kh_nang_gat_kho', 'kh_giao_mua'], subClimates: [], forbidClimates: ['kh_lanh_suong'],
    soils: [], forbidSoils: [],
    nutritions: ['dd_thua_dam_ure'], forbidNutritions: [],
    ipms: ['ipm_lam_dung_hoa_hoc', 'ipm_khong_che_chan_bay'], forbidIpms: ['ipm_sinh_hoc_luan_canh'],
    harvestStates: ['th_kien_thiet_som'],
    climateNote: 'Ấm khô 25–32°C + phun thuốc phổ rộng diệt mất ong ký sinh Diglyphus isaea',
    epiThreshold: 'Đa nhân tố (CABI Compendium): ngoài tự nhiên ong ký sinh Diglyphus kiểm soát > 80% dòi đục lá; dịch vẽ bùa bùng phát chủ yếu khi nhà vườn phun thuốc hóa học phổ rộng giết chết ong ký sinh mà không diệt được dòi nằm giữa hai biểu bì.',
    core: ['duong_ngoan'], common: [], rare: [],
    refs: ['CABI_COMP', 'VAAS_PPRI'],
    check: 'Đường hầm ngoằn ngoèo trắng bạc to dần trên mặt lá, soi ngược sáng thấy dòi nhỏ màu vàng cam ở cuối đường đục.',
    desc: 'Hại mạnh tầng lá dưới giai đoạn cây con – vươn thân.',
    advice: [
      'Ngắt bỏ lá gốc bị đục nặng; treo bẫy dính màu vàng bắt ruồi trưởng thành.',
      'Phun tinh dầu Neem (Azadirachtin) làm ức chế lột xác dòi mà vẫn bảo vệ ong ký sinh Diglyphus.',
    ] },

  { id: 'thieu_dam', short: 'Thiếu Đạm (N)', name: 'Thiếu hụt Đạm (Nitơ) dinh dưỡng', cause: 'Thiếu N dễ tiêu do mưa lớn rửa trôi NO₃⁻ hoặc đất nghèo hữu cơ / úng nghẹt rễ',
    crops: ALL_CROPS, stages: ['gd_cay_con', 'gd_than_la'],
    climates: ['kh_mua_nong_am', 'kh_lanh_suong'], subClimates: ['kh_giao_mua'], forbidClimates: [],
    soils: ['dat_ung', 'dat_cat_kho_kiem'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_kali_nuoi_qua'], forbidNutritions: ['dd_thua_dam_ure', 'dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_kien_thiet_som', 'th_luu_goc_tai_sinh'],
    climateNote: 'Sau đợt mưa dầm rửa trôi Nitrat (NO₃⁻) trên đất cát/úng hoặc quên bón thúc tái sinh',
    epiThreshold: 'Đa nhân tố (Marschner, 2012): mưa lớn trên đất cát pha rửa trôi nhanh ion NO₃⁻ khỏi tầng 0–20 cm; đất lạnh/úng thiếu oxy hoặc cây lưu gốc sau cắt không bón thúc hữu cơ làm N huy động ngược từ lá già lên đọt non.',
    core: ['vang_la_gia'], common: [], rare: [],
    refs: ['MARSCHNER2012', 'TCVN2017'],
    check: 'Lá già dưới gốc chuyển xanh nhạt rồi vàng đều cả phiến lẫn gân lá, góc lá dựng hẹp, thân mảnh còi cọc.',
    desc: 'Làm giảm diện tích lá và sinh khối ở giai đoạn cây vươn thân đẻ nhánh hoặc tái sinh lứa mới.',
    advice: [
      'Xới nhẹ kiểm tra độ thoáng khí và pH đất trước khi bón thúc.',
      'Tưới thúc phân hữu cơ dịch trùn quế, đạm cá/đậu tương ủ hoai pha loãng; ngừng đạm vô cơ ≥ 7–10 ngày trước thu rau ăn lá.',
    ] },

  { id: 'thieu_kali_chay_bia', short: 'Thiếu Kali / Cháy bìa', name: 'Thiếu Kali (K) – Cháy tía chóp & rìa mép lá', cause: 'Thiếu K⁺ giai đoạn nuôi củ/quả, đối kháng do thừa Đạm hoặc khô hạn cản khuếch tán K⁺',
    crops: ['hanhla', 'cachua', 'ot', 'gungnghe', 'dualeo', 'sa'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_nang_gat_kho', 'kh_nang_mua_dot_ngot'], subClimates: [], forbidClimates: [],
    soils: ['dat_cat_kho_kiem', 'tuoi_khong_deu'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_kali_nuoi_qua', 'dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Kỳ mang tải quả/phình củ + thiếu K₂SO₄ hoặc thừa Đạm đối kháng K⁺ trong tiết khô hạn',
    epiThreshold: 'Đa nhân tố (Marschner, 2012; FAO-56): > 75% K⁺ tới rễ nhờ khuếch tán qua màng ẩm; khi cây mang tải nuôi củ/quả nặng trên đất cát khô hạn mà thiếu bón K₂SO₄ (hoặc dư NH₄⁺ đối kháng K⁺) sẽ gây cháy tía chóp và rìa lá già.',
    core: ['chay_dau_la'], common: [], rare: [],
    refs: ['MARSCHNER2012', 'FAO56', 'APS_TOMATO'],
    check: 'Chóp mũi lá (tía cháy đầu lá hành) hoặc rìa mép các lá già chuyển vàng cam rồi cháy khô nâu xém vào trong, gân giữa vẫn xanh.',
    desc: 'Làm cây yếu dễ nhiễm nấm bệnh, quả chín không đều màu, củ gừng/nghệ nhỏ.',
    advice: [
      'Bổ sung Kali sunfat (K₂SO₄ 0,5–1%) hoặc tro thảo mộc ủ hữu cơ vào giai đoạn đứng cái – nuôi quả/củ.',
      'Duy trì ẩm độ đất đều đặn giúp ion K⁺ khuếch tán tốt tới bề mặt rễ.',
    ] },

  { id: 'thoi_day_qua', short: 'Thối đáy quả (Ca)', name: 'Thối đáy quả sinh lý (Blossom-end rot – Thiếu Canxi)', cause: 'Thiếu hụt Canxi (Ca²⁺) cục bộ ở chóp quả do VPD cao + tưới thất thường + đối kháng Đạm',
    crops: ['cachua', 'ot', 'dualeo'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_nang_gat_kho', 'kh_nang_mua_dot_ngot'], subClimates: [], forbidClimates: ['kh_lanh_suong'],
    soils: ['tuoi_khong_deu', 'dat_chua_ngheo_voi'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_canxi_bo_mg', 'dd_thua_dam_ure'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_mang_tai_nuoi_qua'],
    climateNote: 'Nắng gắt VPD cao + tưới khô–ướt thất thường + đất chua thiếu vôi / thừa đạm Urê',
    epiThreshold: 'Hội tụ 4 nhân tố (Taylor & Locascio, 2004; FAO-56; Marschner, 2012): (1) Nắng gắt VPD cao kéo 95% dòng mạch gỗ chứa Ca²⁺ ra lá + (2) Đất chua thiếu vôi + (3) Tưới thất thường + (4) Bón dư Đạm NH₄⁺ cạnh tranh khóa hút Ca²⁺ làm hoại tử đáy quả non.',
    core: ['day_qua_tham'], common: [], rare: [],
    refs: ['TAYLOR2004', 'FAO56', 'MARSCHNER2012'],
    check: 'Đáy (đít) trái lõm phẳng màu nâu đen khô dai như da thuộc, ranh giới rõ với thịt lành; không phải bệnh nấm.',
    desc: 'Rất phổ biến ở chùm quả thứ 1–2 trên cà chua và ớt sừng trong mùa nắng nóng.',
    advice: [
      'Tưới đều hàng ngày vào sáng sớm giữ ẩm đất 70–75%, tủ rơm dày giảm bốc hơi đất; giảm đạm Amôn/Urê.',
      'Phun trực tiếp dung dịch Canxi-Bo hoặc CaCl₂ 0,3–0,4% trúng vào chùm quả non lúc 7–15 ngày sau đậu trái.',
    ] },

  { id: 'thieu_mg', short: 'Thiếu Magie / Vi lượng', name: 'Thiếu Magie (Mg) hoặc Vi lượng (Fe, Zn)', cause: 'Đất chua rửa trôi Mg²⁺ thiếu Dolomite, hoặc đất kiềm vôi pH > 7,2 khóa chặt Fe/Zn',
    crops: ALL_CROPS, stages: ['gd_than_la', 'gd_hoa_qua'],
    climates: ['kh_mua_nong_am', 'kh_giao_mua'], subClimates: [], forbidClimates: [],
    soils: ['dat_chua_ngheo_voi', 'dat_cat_kho_kiem'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_mang_tai_nuoi_qua'],
    climateNote: 'Mưa lớn rửa trôi Mg²⁺ trên đất chua nghèo Dolomite, hoặc đất kiềm pH > 7,2 cố định Fe/Zn',
    epiThreshold: 'Đa nhân tố Đất – Dinh dưỡng (Marschner, 2012): đất chua pH < 5,5 không bón vôi Dolomite bị mưa rửa trôi hết Mg²⁺ (vàng gân xanh ở lá già); đất kiềm pH > 7,2 kết tủa Fe/Zn thành dạng không tan (vàng gân xanh ở đọt non).',
    core: ['vang_giua_gan'], common: [], rare: ['vang_la_gia'],
    refs: ['MARSCHNER2012'],
    check: 'Lá hiện vân xương cá rõ (gân xanh đậm, thịt lá vàng): bị ở tầng lá già dưới gốc là thiếu Magie; bị ở búp non là thiếu Sắt/Kẽm.',
    desc: 'Làm suy giảm cường độ quang hợp và tích lũy hoạt chất.',
    advice: [
      'Phun qua lá MgSO₄ 0,5–1% (nếu vàng lá già) hoặc vi lượng Chelate Fe-Zn-Mn (nếu vàng lá ngọn) 2 lần cách nhau 7 ngày.',
      'Bón vôi Dolomite CaMg(CO₃)₂ đầu vụ trên đất chua, hoặc bổ sung mùn hữu cơ điều hòa pH trên đất kiềm.',
    ] },

  { id: 'thieu_bo_nut_qua', short: 'Thiếu Bo / Nứt quả', name: 'Rụng hoa, Nứt trái sinh lý (Thiếu Bo / Sốc nhiệt – ẩm)', cause: 'Thiếu Boron (B) & Canxi khi khô hạn, tiếp nối mưa rào/tưới đẫm đột ngột làm trương nứt vỏ quả',
    crops: ['cachua', 'ot', 'dualeo', 'daudo'], stages: ['gd_hoa_qua', 'gd_thu_hoach'],
    climates: ['kh_nang_mua_dot_ngot'], subClimates: ['kh_nang_gat_kho'], forbidClimates: ['kh_lanh_suong'],
    soils: ['tuoi_khong_deu', 'dat_cat_kho_kiem'], forbidSoils: ['dat_toi_xop_chuan'],
    nutritions: ['dd_thieu_canxi_bo_mg'], forbidNutritions: ['dd_can_doi_huu_co'],
    ipms: [], forbidIpms: [],
    harvestStates: ['th_mang_tai_nuoi_qua', 'th_cua_so_thu_hoach'],
    climateNote: 'Nắng hạn xen mưa rào đột ngột + tưới thất thường + thiếu phun Canxi–Bo kỳ hoa & quả chín',
    epiThreshold: 'Đa nhân tố (Marschner, 2012; FAO-56): thiếu Bo–Canxi làm vách tế bào vỏ quả giòn kém đàn hồi; khi quả bước vào cửa sổ thu hoạch gặp mưa lớn hoặc tưới đẫm sau nắng hạn, áp suất trương nước tăng vọt làm nứt toác vỏ quả.',
    core: ['rung_hoa_nut_qua'], common: [], rare: [],
    refs: ['MARSCHNER2012', 'FAO56', 'APS_TOMATO'],
    check: 'Cuống hoa vàng rời rụng hàng loạt, hoặc quả gần chín nứt toác vòng đồng tâm / nứt dọc ngay sau cơn mưa rào.',
    desc: 'Gây mất năng suất giai đoạn ra hoa và nứt hỏng thương phẩm ngay trong cửa sổ thu hoạch.',
    advice: [
      'Phun bổ sung Canxi-Bo (0,1–0,2%) trước nở hoa rộ 5–7 ngày và sau đậu quả non giúp vỏ quả dẻo dai.',
      'Thu hái ngay các trái đã chín sinh lý trước khi mưa dông kéo tới, tủ rơm giữ ẩm ổn định và khơi rãnh thoát nước nhanh.',
    ] },
];

const P_CORE = 0.92, P_COMMON = 0.55, P_RARE = 0.24, P_NOISE = 0.015;
const CASE_REPEAT = 22;
let N_IN = 0, N_OUT = 0, CROP_INDEX = {}, SYMPTOM_INDEX = {}, CLASS_INDEX = {};
let FACTOR_GROUPS = [];

function rebuildCatalogIndices() {
  N_IN = CROPS.length + SYMPTOMS.length;
  N_OUT = CLASSES.length;
  CROP_INDEX = Object.fromEntries(CROPS.map((c, i) => [c.id, i]));
  SYMPTOM_INDEX = Object.fromEntries(SYMPTOMS.map((s, i) => [s.id, i]));
  CLASS_INDEX = Object.fromEntries(CLASSES.map((c, i) => [c.id, i]));

  const symIndicesByGroup = grp => SYMPTOMS
    .map((s, i) => (s.group === grp ? CROPS.length + i : -1))
    .filter(idx => idx >= 0);
  const plantSymIndices = SYMPTOMS
    .map((s, i) => (!CONTEXT_FACTOR_GROUPS.has(s.group) ? CROPS.length + i : -1))
    .filter(idx => idx >= 0);

  FACTOR_GROUPS = [
    { key: 'crop',      name: '① Cây trồng & Thời vụ',          indices: CROPS.map((_, i) => i) },
    { key: 'stage',     name: '② Giai đoạn sinh trưởng',         indices: symIndicesByGroup('Giai đoạn sinh trưởng') },
    { key: 'weather',   name: '③ Hình thế khí hậu (WMO/IMHEN)',  indices: symIndicesByGroup('Hình thế khí hậu') },
    { key: 'soil',      name: '④ Đất – Giá thể & Nước tưới',     indices: symIndicesByGroup('Đất & Nước tưới') },
    { key: 'nutrition', name: '⑤ Dinh dưỡng & Phân bón',         indices: symIndicesByGroup('Dinh dưỡng & Phân bón') },
    { key: 'ipm',       name: '⑥ Canh tác & Phòng hộ IPM',       indices: symIndicesByGroup('Canh tác & IPM') },
    { key: 'harvest',   name: '⑦ Lịch thu hoạch & Lưu gốc',      indices: symIndicesByGroup('Lịch thu hoạch & Cách ly') },
    { key: 'symptom',   name: '⑧ Triệu chứng thực địa trên cây', indices: plantSymIndices },
  ];
}
rebuildCatalogIndices();

function computeCropTimeline(crop, plantedDateStr, nowDate = new Date()) {
  if (!plantedDateStr) return null;
  const [y, m, d] = plantedDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const planted = new Date(y, m - 1, d);
  const today = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const days = Math.floor((today - planted) / 86400000);
  const addDays = k => {
    const dt = new Date(planted);
    dt.setDate(dt.getDate() + k);
    return dt.toLocaleDateString('vi-VN');
  };
  const [dCon, dThan, dHoa] = crop.stageDays || [15, 35, 55];
  let stageId = 'gd_cay_con';
  if (days > dHoa) stageId = 'gd_thu_hoach';
  else if (days > dThan) stageId = 'gd_hoa_qua';
  else if (days > dCon) stageId = 'gd_than_la';

  const daysToHarvest = crop.harvestStart - days;
  const inHarvestWindow = days >= crop.harvestStart && days <= crop.harvestEnd;
  const nearHarvest = days >= crop.harvestStart - 10 && days < crop.harvestStart;
  const pastFirstWindow = days > crop.harvestEnd;

  let harvestStateId = 'th_kien_thiet_som';
  if (pastFirstWindow) harvestStateId = 'th_luu_goc_tai_sinh';
  else if (inHarvestWindow || nearHarvest || stageId === 'gd_thu_hoach') harvestStateId = 'th_cua_so_thu_hoach';
  else if (stageId === 'gd_hoa_qua') harvestStateId = 'th_mang_tai_nuoi_qua';

  return {
    days, stageId, harvestStateId,
    stageObj: STAGE_LIST.find(s => s.id === stageId),
    harvestObj: HARVEST_LIST.find(h => h.id === harvestStateId),
    harvestFromDate: addDays(crop.harvestStart),
    harvestToDate: addDays(crop.harvestEnd),
    daysToHarvest, inHarvestWindow, nearHarvest, pastFirstWindow,
  };
}

function splitCsvLine(line) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function escCsv(val) {
  const s = String(val ?? '');
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function applyCatalogFromCsv(cropsTxt, symsTxt) {
  if (cropsTxt) {
    const ls = cropsTxt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    const oldMap = Object.fromEntries(CROPS.map(c => [c.id, c]));
    const parsed = ls.slice(1).map(splitCsvLine).filter(c => c[0] && c[1])
      .map(c => {
        const prev = oldMap[c[0]] || {
          sciName: '', cycleGroup: 'trung_ngay', cycleText: c[4] || '60 – 90 ngày',
          climateGroup: 'am_nang', climateText: c[5] || 'Ưa ấm nắng, thoát nước tốt',
          stageDays: [18, 40, 60], harvestStart: 60, harvestEnd: 90,
          harvestText: c[6] || 'Thu hoạch khi cây đạt độ chín thương phẩm.',
          bioactive: '', guide: '', refs: ['TCVN2017'],
        };
        return {
          ...prev,
          id: c[0], name: c[1], short: c[2] || c[1],
          medicinal: c[3] === '1' || c[3]?.toLowerCase() === 'true',
          cycleText: c[4] || prev.cycleText,
          climateText: c[5] || prev.climateText,
          harvestText: c[6] || prev.harvestText,
        };
      });
    if (parsed.length) {
      CROPS.splice(0, CROPS.length, ...parsed);
      const ids = CROPS.map(c => c.id);
      for (const cls of CLASSES) {
        if (['khoe', 'rep_bo_phan', 'thieu_dam', 'thieu_mg', 'ngo_doc_phan_man_phen'].includes(cls.id)) cls.crops = ids;
      }
    }
  }
  if (symsTxt) {
    const ls = symsTxt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    const parsed = ls.slice(1).map(splitCsvLine).filter(c => c[0] && c[2])
      .map(c => ({ id: c[0], group: c[1] || 'Khác', short: c[2], name: c[3] || c[2] }));
    if (parsed.length) SYMPTOMS.splice(0, SYMPTOMS.length, ...parsed);
  }
  rebuildCatalogIndices();
}

function normalizeSymToken(raw) {
  const s = raw.trim();
  return LEGACY_SYM_MAP[s] || s;
}

function parseCsvRows(txt){
 const rows=[];let row=[],value='',quoted=false;
 const s=String(txt||'').replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const ch=s[i];if(quoted){if(ch==='"'&&s[i+1]==='"'){value+='"';i++;}else if(ch==='"')quoted=false;else value+=ch;}
 else if(ch==='"'&&!value)quoted=true;else if(ch===','){row.push(value);value='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&s[i+1]==='\n')i++;row.push(value);if(row.some(x=>x.trim()))rows.push(row);row=[];value='';}else value+=ch;}
 if(quoted)throw Error('CSV chưa đóng dấu ngoặc kép');if(value||row.length){row.push(value);if(row.some(x=>x.trim()))rows.push(row);}return rows;
}
function parseCasesCsv(txt,strict=false){
 const rows=parseCsvRows(txt);if(!rows.length)return [];
 const headers=rows.shift().map(x=>x.trim().toLowerCase());
 if(new Set(headers).size!==headers.length)throw Error('Tên cột CSV bị trùng');
 const required=['ma_cay','cac_trieu_chung','ma_benh'];if(required.some(k=>!headers.includes(k)))throw Error('Thiếu cột CSV bắt buộc');
 const out=[];
 for(const [i,row] of rows.entries()){
   if(strict&&row.length>headers.length)throw Error('Dòng '+(i+2)+' thừa cột');
   const get=k=>row[headers.indexOf(k)]??'';
   const cropId=get('ma_cay').trim(),label=get('ma_benh').trim(),note=get('ghi_chu'),srcFile=get('tep_nguon');
   const codes=get('cac_trieu_chung').split(/[;|]/).map(normalizeSymToken).filter(Boolean);
   const invalid=codes.filter(x=>!Object.hasOwn(SYMPTOM_INDEX,x));
   if(!Object.hasOwn(CROP_INDEX,cropId)||!Object.hasOwn(CLASS_INDEX,label)||(strict&&invalid.length)){if(strict){
     const issues = [...invalid];
     if(!Object.hasOwn(CROP_INDEX,cropId))issues.push('cây '+cropId);
     if(!Object.hasOwn(CLASS_INDEX,label))issues.push('nhãn '+label);
     throw Error('Dòng '+(i+2)+' có mã ngoài danh mục: '+issues.join('; '));
   }continue;}
   const symptomIds=codes.filter(x=>Object.hasOwn(SYMPTOM_INDEX,x));out.push({cropId,symptomIds,label,note,srcFile});
 }
 return out;
}

function serializeCasesCsv(cases) {
  const rows = ['ma_cay,cac_trieu_chung,ma_benh,ghi_chu'];
  for (const c of cases) {
    rows.push([escCsv(c.cropId), `"${(c.symptomIds || []).join(';')}"`, escCsv(c.label), escCsv(c.note || '')].join(','));
  }
  return rows.join('\r\n');
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function encodeCase(cropId, symptomIds) {
  const x = new Float64Array(N_IN);
  if (cropId in CROP_INDEX) x[CROP_INDEX[cropId]] = 1;
  for (const raw of symptomIds) {
    const s = normalizeSymToken(raw);
    if (s in SYMPTOM_INDEX) x[CROPS.length + SYMPTOM_INDEX[s]] = 1;
  }
  return x;
}

function symptomProb(cls, s) {
  if (cls.core.includes(s.id)) return P_CORE;
  if (cls.common.includes(s.id)) return P_COMMON;
  if (cls.rare.includes(s.id)) return P_RARE;
  return P_NOISE;
}

/* Chọn nhân tố tuân thủ chặt chẽ ngưỡng kích phát (primary/sub) và vùng kỵ sinh thái (forbid = 0%) */
function sampleFactorChoice(primaryList, subList, allIds, forbidList, rng, primaryRate = 0.86) {
  const forbid = forbidList || [];
  const primary = (primaryList || []).filter(id => id in SYMPTOM_INDEX && !forbid.includes(id));
  const sub = (subList || []).filter(id => id in SYMPTOM_INDEX && !forbid.includes(id));
  const allowed = allIds.filter(id => id in SYMPTOM_INDEX && !forbid.includes(id));
  const r = rng();
  if (primary.length && r < primaryRate) return primary[Math.floor(rng() * primary.length)];
  if (sub.length && r < 0.96) return sub[Math.floor(rng() * sub.length)];
  if (allowed.length) return allowed[Math.floor(rng() * allowed.length)];
  return null;
}

/* Sinh dữ liệu huấn luyện Đa Nhân Tố (4 chế độ rèn luyện: Toàn diện · Chỉ triệu chứng · Phân giải giao thoa · Dự báo sớm trước triệu chứng) */
function generateDataset(n, seed, cases = []) {
  const rng = mulberry32(seed);
  const X = [], Y = [];
  const plantSyms = SYMPTOMS.filter(s => !CONTEXT_FACTOR_GROUPS.has(s.group));
  const nonHealthySoils = SOIL_IDS.filter(id => id !== 'dat_toi_xop_chuan');
  const nonHealthyNutris = NUTRITION_IDS.filter(id => id !== 'dd_can_doi_huu_co');
  const nonHealthyIpms = IPM_IDS.filter(id => id !== 'ipm_sinh_hoc_luan_canh');

  for (let k = 0; k < n; k++) {
    const ci = k % CLASSES.length;
    const cls = CLASSES[ci];
    const cropId = cls.crops[Math.floor(rng() * cls.crops.length)];
    const sy = [];

    if (ci === 0) {
      // Lớp "Cây khỏe": 25% mẫu chỉ có cây/giai đoạn trống, 75% mẫu mang các nhân tố canh tác chuẩn lành mạnh
      const bareMode = rng() < 0.25;
      if (rng() < 0.80) sy.push(STAGE_IDS[Math.floor(rng() * STAGE_IDS.length)]);
      if (!bareMode) {
        if (rng() < 0.75) {
          const wId = sampleFactorChoice(cls.climates, cls.subClimates, WEATHER_IDS, cls.forbidClimates, rng, 0.45);
          if (wId) sy.push(wId);
        }
        if (rng() < 0.85 && 'dat_toi_xop_chuan' in SYMPTOM_INDEX) sy.push('dat_toi_xop_chuan');
        if (rng() < 0.85 && 'dd_can_doi_huu_co' in SYMPTOM_INDEX) sy.push('dd_can_doi_huu_co');
        if (rng() < 0.85 && 'ipm_sinh_hoc_luan_canh' in SYMPTOM_INDEX) sy.push('ipm_sinh_hoc_luan_canh');
        if (rng() < 0.70) sy.push(HARVEST_IDS[Math.floor(rng() * HARVEST_IDS.length)]);
      }
      // Nhiễu triệu chứng cực thấp cho cây khỏe
      for (const s of plantSyms) if (rng() < 0.004) sy.push(s.id);
    } else {
      const modeRoll = rng();
      // 4 chế độ học:
      // [0.00..0.55): Full Multi-Factor + Symptoms (55%)
      // [0.55..0.73): Symptom-Only / Minimal Context (18% – đảm bảo không chọn nhân tố phụ vẫn đoán trúng bệnh)
      // [0.73..0.88): Multi-Factor Disambiguation Drill (15% – triệu chứng mờ nhạt, ép mạng phân giải bằng 7 nhân tố nền)
      // [0.88..1.00): Pre-Symptom Early Warning Drill (12% – 0 triệu chứng lá, dự báo nguy cơ thuần từ tổ hợp nhân tố)
      const symptomOnly = modeRoll >= 0.55 && modeRoll < 0.73;
      const factorDrill = modeRoll >= 0.73 && modeRoll < 0.88;
      const forecastDrill = modeRoll >= 0.88;

      if (!forecastDrill) {
        for (const s of plantSyms) {
          let p = symptomProb(cls, s);
          if (symptomOnly && cls.core.includes(s.id)) p = 0.96;
          if (factorDrill && cls.core.includes(s.id)) p = 0.48;
          if (rng() < p) sy.push(s.id);
        }
      }

      const ctxProb = (factorDrill || forecastDrill) ? 1.0 : (symptomOnly ? 0.14 : 0.82);

      // ② Giai đoạn sinh trưởng
      if (rng() < ctxProb) {
        const pool = (cls.stages?.length && rng() < 0.92) ? cls.stages : STAGE_IDS;
        sy.push(pool[Math.floor(rng() * pool.length)]);
      }
      // ③ Hình thế khí hậu
      if (rng() < ctxProb) {
        const wId = sampleFactorChoice(cls.climates, cls.subClimates, WEATHER_IDS, cls.forbidClimates, rng, 0.88);
        if (wId) sy.push(wId);
      }
      // ④ Đất & Nước tưới
      if (rng() < (cls.soils?.length ? ctxProb : ctxProb * 0.35)) {
        const sId = sampleFactorChoice(cls.soils, [], nonHealthySoils, cls.forbidSoils, rng, 0.90);
        if (sId) sy.push(sId);
      }
      // ⑤ Dinh dưỡng & Phân bón
      if (rng() < (cls.nutritions?.length ? ctxProb : ctxProb * 0.35)) {
        const nId = sampleFactorChoice(cls.nutritions, [], nonHealthyNutris, cls.forbidNutritions, rng, 0.90);
        if (nId) sy.push(nId);
      }
      // ⑥ Canh tác & IPM
      if (rng() < (cls.ipms?.length ? ctxProb : ctxProb * 0.35)) {
        const iId = sampleFactorChoice(cls.ipms, [], nonHealthyIpms, cls.forbidIpms, rng, 0.90);
        if (iId) sy.push(iId);
      }
      // ⑦ Lịch thu hoạch & Lưu gốc
      if (rng() < ctxProb * 0.88) {
        const hPool = (cls.harvestStates?.length && rng() < 0.90) ? cls.harvestStates : HARVEST_IDS;
        sy.push(hPool[Math.floor(rng() * hPool.length)]);
      }
    }

    X.push(encodeCase(cropId, sy));
    Y.push(ci);
  }

  for (const c of cases) {
    if (!(c.label in CLASS_INDEX)) continue;
    for (let r = 0; r < CASE_REPEAT; r++) {
      X.push(encodeCase(c.cropId, c.symptomIds));
      Y.push(CLASS_INDEX[c.label]);
    }
  }
  const idx = shuffleInPlace([...X.keys()], rng);
  return { X: idx.map(i => X[i]), Y: idx.map(i => Y[i]) };
}
