function chanQuanHe(tt,run,n,pupil=false){
  const p=run?.nhanVat;
  if(!p||!n?.song)return 'NPC không khả dụng.';
  if(!pupil&&(!['nam','nu'].includes(p.gioiTinh)||!['nam','nu'].includes(n.gioiTinh)))return 'Chưa xác định giới tính.';
  if(!pupil&&p.gioiTinh===n.gioiTinh)return 'Chỉ áp dụng với NPC khác giới.';
  if(![p.tuoi,run.nam,n.namSinh].every(Number.isFinite))return 'Chưa xác định đủ tuổi.';
  let age=run.nam-n.namSinh;
  try{
    const fn=tt.core?.['character/npc']?.tuoiNpc||tt.core?.index?.tuoiNpc;
    if(fn)age=Math.min(age,fn({run},n));
  }catch(_){return 'Không đọc được tuổi NPC.';}
  if(!Number.isFinite(age)||age<18||p.tuoi<18)return 'Cả hai phải đủ 18 tuổi.';
  return '';
}
function suaNPC(tt,id,get,kind,root){
  const api=tt.core?.index||{};
  function check(run){
    const n=get(run);
    if(!n)throw Error('NPC đã thay đổi. Hãy mở lại thẻ.');
    if(kind!=='root'){
      const reason=chanQuanHe(tt,run,n,kind==='de_tu');if(reason)throw Error(reason);
    }
    return n;
  }
  check(tt.state().run);
  let result='';
  tt.game.dev(ctx=>{
    const n=check(ctx.run);
    if(kind==='root'){
      if(!root?.he?.length)throw Error('Chọn linh căn.');
      const lc=fullRoot478({pham:root.pham,he:[...root.he]});
      const pham=lc.pham===LC4?"thien_kieu":api.temperFromRoot?.(lc,n.constitution)||({thien:'thien_tai',bien_di:'thien_tai',ngu_hanh:'kha',song:'kha',tap:'pham'})[lc.pham];
      const bac=['vo','kem','pham','kha','thien_tai','thien_kieu'];
      n.spiritRoot=lc;n.rootProbed=true;
      if(bac.indexOf(pham)>bac.indexOf(n.phamChat))n.phamChat=pham;
      result=camOn(tt,ctx,id,'khai mở '+root.ten);return;
    }
    const pupil=kind==='de_tu';
    if(!pupil&&kind!=='dao_lu')throw Error('Danh phận không hợp lệ.');
    if(n.danhPhan===kind&&(!pupil||n.master==='player')){result='Đã có danh phận này.';return;}
    // Dùng các lệnh game trên bản sao để giữ nguyên dữ liệu nếu bị từ chối.
    const tmp={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{}),content:tt.content};
    const x=tmp.run.npc[id];
    if(pupil){
      if(api.datDanhPhan)api.datDanhPhan(tmp,id,kind);
      x.master='player';delete x.exPupil;
    }else{
      const prev=Object.entries(tmp.run.npc).filter(([k,v])=>k!==id&&laBan(v)).map(([k,v])=>[k,saoMach(v)]);
      if(api.setBond&&!prev.length)api.setBond(tmp,id,kind);
      else api.datDanhPhan?.(tmp,id,kind);
      for(const [k,v] of prev)tmp.run.npc[k]=v;
      delete x.master;delete x.homePinned;
    }
    x.danhPhan=kind;x.namDanhPhan=tmp.run.nam;x.chuaGap=false;
    api.ensureStash?.(tmp,id);
    const changes=[];
    for(const [to,from] of [[ctx.run,tmp.run],[ctx.meta,tmp.meta]])if(to){
      for(const k of Object.keys(from))if(JSON.stringify(to[k])!==JSON.stringify(from[k]))changes.push([to,k,from[k]]);
    }
    check(ctx.run);
    for(const [obj,k,v] of changes)obj[k]=v;
    result=n.ten+' · '+(pupil?'Đã thu làm đồ đệ':'Đã kết đạo lữ');
  });
  if(!result)throw Error('Game chưa cho phép thay đổi.');
  return result;
}
function themTheNPC(box,tt,id,get){
  const el=t=>document.createElement(t);
  const pick=el('select'),hint=el('small'),row=el('div');
  row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;flex-basis:100%;align-items:center';
  pick.style.cssText='padding:6px;max-width:100%';pick.title='Phẩm linh căn và hệ';
  hint.style.cssText='flex-basis:100%';
  const he={kim:'Kim',moc:'Mộc',thuy:'Thủy',hoa:'Hỏa',tho:'Thổ',loi:'Lôi',bang:'Băng',phong:'Phong',am:'Ám'};
  const roots=[],base=Object.keys(he).slice(0,5);
  function add(ph,ten,keys){
    const o=el('option');o.value=String(roots.length);
    o.textContent=ten+' · '+keys.map(k=>he[k]).join(' + ');
    roots.push({pham:ph,he:keys,ten:o.textContent});pick.append(o);
  }
  for(const k of base)add('thien','Thiên linh căn',[k]);
  for(const k of ['loi','bang','phong','am'])add('bien_di','Dị linh căn',[k]);
  add('ngu_hanh','Ngũ hành',base);
  for(let mask=1;mask<31;mask++){
    const keys=base.filter((_,j)=>mask&(1<<j));
    if(keys.length>=2)add(keys.length===2?'song':'tap',keys.length===2?'Song linh căn':'Tạp linh căn',keys);
  }
  add(LC4,'Hồng Mông Đạo Căn',HE4);
  pick.value='0';
  const button=(text,kind)=>tt.ui.kit.button({text,onClick:()=>{
    try{tt.ui.toast(suaNPC(tt,id,get,kind,roots[Number(pick.value)]));}
    catch(e){tt.ui.toast(e.message||String(e));}
    update();
  }});
  const root=button('Khai mở linh căn','root'),pupil=button('Cưỡng ép thu đồ','de_tu'),consort=button('Cưỡng ép kết đạo lữ','dao_lu');
  function update(){
    const run=tt.state()?.run,n=get(run),why=chanQuanHe(tt,run,n);
    root.disabled=pick.disabled=!n;
    pupil.disabled=!!chanQuanHe(tt,run,n,true)||(n?.danhPhan==='de_tu'&&n.master==='player');
    consort.disabled=!!why||n?.danhPhan==='dao_lu';
    const desc=n?.spiritRoot?.he?.map(k=>he[k]||k).join(' + ');
    hint.textContent=(desc?'Linh căn hiện tại · '+desc+'. ':'')+(chanQuanHe(tt,run,n,true)||(why?'Đạo lữ · '+why:'')||'Danh phận mới thay danh phận hiện tại.');
  }
  row.append(pick,root,pupil,consort,hint);box.append(row);update();return update;
}

const nhieuMon=it=>['dan_duoc','linh_duoc','yeu_tai','nguyen_lieu'].includes(it?.loai);
function trangBiDu(tt,ctx,capMoi=false,dao=null){
  const n=ctx.run.nhanVat,c=tt.content,api=tt.core?.index||{},bag=tt.core?.['character/tui_do']||api;
  const slots={tru_vat:'Trữ vật',luyen_dan:'Luyện đan',che_phu:'Chế phù',luyen_bao:'Luyện bảo',tran_phap:'Trận pháp',di_lai:'Phương tiện',di_hoa:'Dị hỏa'};
  const nhom={};n.trangBi??={};n.tuiDo??={};
  for(const [id,it] of c.items){
    if(!it||dao?.progress460&&!dao.allow(it)||(!capMoi&&!hang44.has(id)&&!(n.tuiDo[id]>0)&&!Object.values(n.trangBi).includes(id)&&n.fire?.id!==id))continue;
    const slot=it.loai==='dung_cu'?it.dung_cu:({tru_vat:'tru_vat',phuong_tien:'di_lai',di_hoa:'di_hoa'})[it.loai];
    if(!Object.hasOwn(slots,slot))continue;
    (nhom[slot]??=[]).push({id,it});
  }
  const missing=[];let changes=0;
  for(const [slot,title] of Object.entries(slots)){
    const before=n.trangBi[slot],fire=slot==='di_hoa';
    const score=({id,it})=>Number(it.pham_cap||0)*1e6+(batDiet44(it)?500000:0)+Number(it.tru_vat||it.di_lai||0)*100+(it.vuot_bien?10:0)+(id===before?1:0);
    const pool=(nhom[slot]||[]).sort((a,b)=>dao?.progress460?(rankMon(tt,b.it.pham_cap)-rankMon(tt,a.it.pham_cap)||Number(hang44.has(b.id))-Number(hang44.has(a.id))||soSanhMon460(tt,dao,a.it,b.it)):score(b)-score(a));
    for(const {id,it} of pool){
      if(fire&&n.fire?.id&&n.fire.id!==id)continue;
      if(id===before)break;
      if(capMoi||hang44.has(id))n.tuiDo[id]=Math.max(1,n.tuiDo[id]||0);
      if(!(n.tuiDo[id]>0))continue;
      if(bag.deoTrangBi){
        if(bag.oTrangBiCua && bag.oTrangBiCua(c,id)!==slot)continue;
        const err=bag.deoTrangBi(ctx,id);
        if(err||n.trangBi[slot]!==id)continue;
      }else n.trangBi[slot]=id;
      changes++;break;
    }
    if(!n.trangBi[slot])missing.push(title);
  }
  let natalMsg='';
  if(api.natalCandidates&&api.setNatalItem){
    if(dao?.progress460)natalMsg=doiBanMenh470(tt,ctx,dao);
    else if(!n.natal?.item){
      const school=phai41(tt,n.path==='ta').find(x=>x.id===(n.k455Build460?.school||n.k455Phai));
      const d=dao460(tt,n,n.path==='ta',school,'combat');
      d.ids=new Set([...d.ids].filter(id=>capMoi||n.tuiDo[id]>0));
      natalMsg=doiBanMenh470(tt,ctx,d);
    }
  }
  if(!n.natal?.item)missing.push('Bản mệnh');
  return 'Đã đổi '+changes+' ô trang bị. '+(missing.length?'Còn thiếu '+missing.join(', '):'Đã đủ hàng dưới.')+(natalMsg?' · '+natalMsg:'');
}

function tuyChinhDao(tt,ta){
  const row=document.createElement('div');row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center';
  const ten=ta?'ma niệm':'đạo tâm',k=ta?'tam_ma':'dao_tam';
  const nhan=document.createElement('strong');nhan.textContent=ta?'Ma Đạo':'Chính Đạo';row.append(nhan);
  const nut=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
    if(!tt.state()?.run?.nhanVat)return tt.ui.toast('Chưa có kiếp đang chơi.');
    try{fn();}catch(e){tt.ui.toast(String(e));}
  }});
  for(const delta of [1000000,-1000000]){
    row.append(nut((delta>0?'Tăng':'Giảm')+' 1.000.000 '+ten,()=>{
      let value;tt.game.dev(ctx=>{
        const n=ctx.run.nhanVat;n.chiSo??={};
        value=n.chiSo[k]=Math.max(0,(n.chiSo[k]||0)+delta);
        if(ta)n.karmaDemon=Math.min(value,n.karmaDemon||0);
      });
      tt.ui.toast(ten+' · '+value.toLocaleString('vi-VN'));
    }));
  }
  row.append(nut(ta?'Nhận Vạn Ma Châu':'Nhận Độ Lượng Châu',()=>{
    const id=ta?ITEM_ID:DO_ID;
    if(!tt.content.items.has(id))return tt.ui.toast('Chưa tạo được châu.');
    tt.game.dev(ctx=>{const n=ctx.run.nhanVat;n.tuiDo??={};n.tuiDo[id]=(n.tuiDo[id]||0)+1;});
    tt.ui.toast('Đã nhận thêm một viên '+tt.content.items.get(id).ten);
  }));
  return row;
}

const THO_GOC = [70, 120, 280, 550, 1100, 2200];
const THO_CON_LAI = 10000;
const boDau = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
// --- Vạn Ma Châu ---
const ITEM_ID = 'item.van_nang_chau';
const GIAP_ID = 'item.van_ma_giap_y';
const TEN_CHIEU = 'Vạn Ma Trảm';
const nhatKySatThuong = [];
// Tóm tắt nông để dữ liệu gọn, không lỗi vì vòng lặp.
const gon = (v, sau = 2) => {
  if (typeof v === 'function') return 'fn';
  if (!v || typeof v !== 'object') return v;
  if (sau === 0) return Array.isArray(v) ? `[${v.length}]` : Object.keys(v).slice(0, 15).join(',');
  return Object.fromEntries(Object.entries(v).slice(0, 25).map(([k, x]) => [k, gon(x, sau - 1)]));
};
let nguCanhSatThuong = null; // ghi lại để chỉnh nếu móc sát thương không khớp

const tim = (tt, ten) => [...tt.content.items.values()]
  .find((it) => it?.ten?.normalize('NFC') === ten.normalize('NFC'));

function taoMon(tt) {
 const goc=tim(tt,'Tam Sinh Thạch')||[...tt.content.items.values()].find(t=>t.loai==='phap_khi'&&Array.isArray(t.hinh)&&t.hinh.join('').replace(/\./g,'').length===1);
 if(!goc)return 'Không tìm thấy mẫu bảo châu.';
 const mon={id:ITEM_ID,ten:'Vạn Ma Châu',loai:'phap_khi',pham_cap:8,theo_kiep:true,canh_gioi:0,hinh:['X'],he:['vo_sac'],tag:['ma'],linh_luc:7,gia:9999,bi_dong:{},chieu:{id:'chieu.van_ma_tram',dang:'cong',ten:TEN_CHIEU,uy:1,phi:0,hoi:0,scope:'all'},mo_ta:'Bất Diệt · Nghịch Thiên. Mỗi điểm ma niệm gốc tăng 1% chỉ số có lợi khi lắp. Mỗi châu cộng dồn tuyến tính; không tự tăng ma niệm/đạo tâm.'};
 tt.content.items.set(ITEM_ID,mon);return null;
}

let loiChau = null;
let loiCong = null;

const layMaNiem = (nv) => {
  const m = nv?.chiSo?.tam_ma;
  return m > 0 ? m : 0;
};

// Cộng thẳng ma niệm vào khí huyết, hộ thể và pháp lực khi Vạn Ma Châu đang lắp trên kinh mạch.
let baoCuoi = '';
const DO_ID = 'item.do_luong_chau';
const daoTam = nv => {
  const n = Number(nv?.chiSo?.dao_tam);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
let loiDo = '';
function taoDo(tt){
 const mau=tt.content.items.get(ITEM_ID);if(!mau)throw Error('Thiếu mẫu Vạn Ma Châu');
 const ngoc=saoMach(mau);Object.assign(ngoc,{id:DO_ID,ten:'Độ Lượng Châu',tag:[],mo_ta:'Bất Diệt · Nghịch Thiên. Mỗi điểm đạo tâm gốc tăng 1% chỉ số có lợi khi lắp. Mỗi châu cộng dồn tuyến tính; không tự tăng đạo tâm/ma niệm.'});
 ngoc.chieu.id='chieu.do_luong_tram';ngoc.chieu.ten='Độ Lượng Trảm';tt.content.items.set(DO_ID,ngoc);
}
const HO_PHU='item.k455_bao_menh_phu';
const baoVat = [
'Vân Tịnh Triều Châu|dinh_hai_chau|thuy',
'Thiên Hà Dẫn Lộ Đăng|luu_ly_tien_dang|hoa',
'Bạch Hạc Vọng Nguyệt Trâm|thanh_loan_tram|kim',
'Thanh Minh Hoán Vũ Phiến|hoi_lan_phien|thuy',
'Bất Động Kim Liên Đài|cuu_pham_lien_dai|moc',
'Vô Trần Hồi Xuân Bình|ngoc_tinh_binh|moc',
'Sương Thiên Trảm Hải Kiếm|tram_hai_doan_kiem|bang',
'Ngọc Tiêu Bôn Lôi Chùy|oanh_thien_loi_chuy|loi',
'Phù Vân Trấn Giới Tháp|linh_lung_tran_nhac_thap|tho',
'Triều Dương Phá Chướng Ấn|thien_phat_loi_an|loi',
'Huyền Sơn Hộ Mệnh Giáp|phu_son_quy_giap|tho',
'Thiên Phong Lưu Ảnh Ngoa|loi_quang_ngoa|phong',
'Vạn Tượng Quy Nguyên Đồ|cuu_cung_tran_do|vo_sac',
'Nhật Diệu Phần Tà Cung|thien_bang_cung|hoa',
'Tịnh Hải Lưu Ly Thuẫn|tinh_dau_thuan|thuy',
'Vô Lượng Thiền Tâm Mộc Ngư|vien_tam_moc_ngu|moc',
'Cửu Tiêu Tàng Phong Dực|phong_loi_si|phong',
'Thái Sơ Khai Sơn Thương|thanh_moc_than_thuong|moc',
'Bạch Lộ Phục Sinh Chi|kien_moc_chi|moc',
'Kim Ô Xuyên Vân Bào|hoa_loan_vu_y|hoa',
'Huyết Nguyệt Tỏa Hồn Ấn|am_ti_an|am',
'Dạ Hành Đoạn Mộng Đao|doan_hon_dao|kim',
'Tàn Dương Phệ Cốt Phiến|tich_minh_phien|hoa',
'Hoàng Tuyền Vấn Tội Đăng|dan_hon_dang|am',
'U Minh Đoạt Phách Trâm|bi_ngan_tram|am',
'Vĩnh Dạ Phong Thi Quan|han_nguc_bang_quan|bang',
'Táng Nhật Hàn Tinh Luân|thai_am_bang_luan|bang',
'Vạn Kiếp Huyết Ngục Tỏa|viem_nguc_toa|hoa',
'Xích Uyên Luyện Hồn Đỉnh|tu_viem_dinh|hoa',
'Thiên Đố Diệt Sinh Kỳ|dan_kiep_loi_ky|loi',
'Đoạn Mạch Tử Hà Châm|tu_sa_doc_cham|moc',
'Ma La Hấp Tủy Bát|am_huyet_ma_bat|am',
'Bách Quỷ Khốc Thiên Địch|van_linh_cot_dich|am',
'Huyết Long Đồ Thần Thương|long_huyet_thuong|kim',
'Lục Đạo Phệ Linh Hồ|van_doc_ho_lo|moc',
'Tu La Toái Tâm Cổ|quy_loi_co|loi',
'Âm Phong Tróc Ảnh Câu|lang_nguyet_cau|phong',
'Vô Gian Sát Nghiệp Kính|hung_tam_kinh|am',
'Hắc Triều Liệt Hải Thích|phan_thuy_thich|thuy',
'Thôn Tinh Ma Diệm Lô|toan_nghe_lu|hoa'
].map((v,i)=>{const [ten,icon,he]=v.split('|');return {id:'item.k455_bao_'+(i+1),ten,he,icon:'item.'+icon,ta:i>=20};});
const tuThong=new Set([ITEM_ID,DO_ID]);
const rankMon=(tt,v)=>tt.core?.['character/pham']?.gradeRank?.(v)??Number(v);
function capCao(tt){
 const g=tt.core?.['character/pham'];
 const arr=new Set([...(g?.gradeIds?.()||[]),...[...tt.content.items.values()].map(t=>t?.pham_cap)]);
 return [...arr].filter(x=>typeof x==='number'&&Number.isFinite(x)).sort((a,b)=>rankMon(tt,b)-rankMon(tt,a))[0]||8;
}
function taoBao(tt){
 const items=tt.content.items,top=capCao(tt);
 const setIcon=(id,src)=>{try{const url=tt.assets?.get('item',src);if(url)tt.assets.set('item',id,url);}catch(e){console.warn('icon',id,e);}};
 items.set(HO_PHU,{id:HO_PHU,ten:'Bảo Mệnh Phù',loai:'phu_luc',pham_cap:top,canh_gioi:0,gia:1000,he:['vo_sac'],
   mo_ta:'Tặng trong thẻ NPC. Mỗi lần cứu nguy tiêu hao một lá và đưa người được cứu về chỗ ngươi.'});
 setIcon(HO_PHU,'item.phong_quan_phu');
 for(const id of [ITEM_ID,DO_ID]){
   const it=items.get(id);if(it){it.pham_cap=8;it.theo_kiep=true;it.hinh=['X'];it.he=['vo_sac'];}
 }
 setIcon(ITEM_ID,'item.than_lau_chau');setIcon(DO_ID,'item.hon_nguyen_chau');
}
// V4.4: two independent native fields: grade 8 and theo_kiep.
const moi44=new Set(),hang44=new Set();
const heTen44={kim:'Kim',moc:'Mộc',thuy:'Thủy',hoa:'Hỏa',tho:'Thổ',loi:'Lôi',bang:'Băng',phong:'Phong',am:'Ám',vo_sac:'Vô Tướng'};
const batDiet44=t=>!!t?.theo_kiep&&Number(t.pham_cap)===8;
const baoCu44=id=>tuThong.has(id)&&!moi44.has(id)&&!daoMon470.has(id);
function tao44(tt){
 const c=tt.content,items=c.items,base=[...items.values()],names=new Set(base.map(t=>boDau(t.ten)));
 const prefix=['Thái Sơ','Huyền Cực','Tinh Hải','Vô Cực','Thiên Khuyết','Cửu Tiêu','Hạo Nguyên','Vạn Tượng','Vĩnh Tịch','Hồng Mông'];
 const ends=['Kiếm','Ấn','Châu','Luân','Giáp','Kỳ','Kính','Đỉnh','Linh','Tháp'];
 const tags=['kiem','tran','phu','the','the','dan','am','khi','ngu_thu','phat'];
 const dark=['ma','thi','quy','doc','ma'];
 function add(id,t,src,set){
   set.add(id);
   if(!items.has(id)){
     let name=t.ten;while(names.has(boDau(name)))name='Thượng Cổ '+name;
     names.add(boDau(name));items.set(id,{...t,id,ten:name,pham_cap:8,theo_kiep:true,canh_gioi:0});
   }
   try{const url=tt.assets?.get('item',src);if(url)tt.assets.set('item',id,url);}catch(_){}
 }
 const slot=t=>t.loai==='dung_cu'?t.dung_cu:({tru_vat:'tru_vat',phuong_tien:'di_lai',di_hoa:'di_hoa'})[t.loai];
 const label={tru_vat:'Vĩnh Giới Càn Khôn Hoàn',luyen_dan:'Hồng Mông Dược Thiên Đỉnh',che_phu:'Thái Sơ Vạn Tượng Bút',luyen_bao:'Thiên Công Bất Hoại Lô',tran_phap:'Vô Cực Diễn Thiên Bút',di_lai:'Tinh Hải Vượt Giới Chu',di_hoa:'Thái Sơ Vĩnh Sinh Hỏa'};
 for(const [s,title] of Object.entries(label)){
   const pool=base.filter(t=>slot(t)===s).sort((a,b)=>rankMon(tt,b.pham_cap)-rankMon(tt,a.pham_cap));
   if(!pool.length)continue;
   const source=pool[0],copy=saoMach(source);
   delete copy._file;delete copy.goi_y;delete copy.tag; for(const k of Object.keys(copy))if(/^(yeu_cau|req)/i.test(k))delete copy[k];
   Object.assign(copy,{ten:title,mo_ta:'Bất Diệt · Nghịch Thiên. '+({tru_vat:'Thêm 150 ô so với mẫu; giá mua −20%, bán +20%.',luyen_dan:'Thêm 3 viên/mẻ thành công; giảm nguyên liệu và tỷ lệ hỏng.',che_phu:'Thêm 2 phù/mẻ thành công; giảm nguyên liệu và tăng hạng mẻ.',luyen_bao:'Giảm nguyên liệu và nguy cơ hỏng nặng.',tran_phap:'Giảm nguyên liệu và tăng hạng mẻ.',di_lai:'Tầm gấp đôi mẫu; tốc độ cao và giảm phục kích.',di_hoa:'Thêm 36 điểm luyện chế so với mẫu; giảm hỏa độc, tăng uy chiêu hợp hệ.'}[s]||'')+' Phàm Nhân cũng sử dụng được.'});
   // Preserve each equipment category's known schema. Upgrade only supported fields.
   if(s==='tru_vat')copy.tru_vat=Math.max(150,Number(source.tru_vat||0)+150);
   if(s==='di_lai'){
     copy.di_lai=Math.max(60,Number(source.di_lai||0)*4);copy.tam=Math.max(600,Number(source.tam||0)*2);copy.vuot_bien=true;copy.phuc_kich=Number(source.phuc_kich??1)*.5;
   }
   if(s==='luyen_dan')copy.noi_tai={...copy.noi_tai,luyen_dan_them:Math.max(3,Number(copy.noi_tai?.luyen_dan_them||0))};
   if(s==='di_hoa')copy.di_hoa=Math.max(36,Number(source.di_hoa||0)+36);
   add('item.k455_bd_slot_'+s,copy,source.id,hang44);
 }
}
function suc44(t){
 if(!t?.thong)return 0;
 const it=t.item||{},positive=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
 const raw=positive(it.chieu?.uy),power=raw>0?Math.min(raw,100)* (it.chieu?.scope==='all'?1.4:1)/(1+.18*positive(it.chieu?.hoi)):0;
 const passive=x=>typeof x==='number'?positive(x):x&&typeof x==='object'?Object.values(x).reduce((s,v)=>s+passive(v),0):0;
 const base=power*8+Math.min(30,passive(it.bi_dong)*6)+Math.min(30,positive(it.linh_luc)*.8)+2+Number(it.pham_cap||0);
 // The game's heSo already includes kinhLo; fit includes mastery and grade scaling.
 return base*(positive(t.heSo)||1)*(positive(t.fit)||1);
}
function uy44(r){
 // Compare native calculated skill power with cooldown and target scope.
 const f=v=>Math.max(0,Number.isFinite(Number(v))?Number(v):0);
 const ch=(r.chieu||[]).filter(c=>!c.natal).reduce((a,c)=>a+Math.log1p(f(c.uy))*8*(c.scope==='all'?1.35:1)/(1+.15*f(c.hoi)),0);
 const bd=Object.values(r.biDong||{}).reduce((a,x)=>a+(typeof x==='number'?Math.log1p(f(x)):0),0);
 return ch+bd*3+Math.log1p(f(r.linhLuc))*3;
}
function native44weight(r){return uy44(r)*4;}
function cham44(r,k,n,a){
 const ts=r.manh.filter(Boolean),occupied=new Set(ts.flatMap(t=>t.o||[])),open=k.vung.filter((v,i)=>v>=0&&i!==k.danDien&&n.kinhMach.trangThai[i]==='thong').length;
 const nghich=Number(r.diemNghich)||0,tac=ts.filter(t=>!t.thong).length;
 const natural=ts.filter(t=>t.thong&&t.nguon?.manh>=0).length;
 const cp=ts.filter(t=>t.thong&&t.item?.loai==='cong_phap').length;
 return {value:-1e9*(nghich+tac)-1e6*(open-occupied.size)+ts.reduce((s,t)=>s+suc44(t)+Number(t.item?.pham_cap||0)*5+(batDiet44(t.item)?8:0),0)+native44weight(r)+natural*2+Math.min(cp,8)*5,nghich,tac,full:occupied.size===open};
}

function thongBaoMach(tt,mod){
 let link=null,wideRun=false,active=false;
 const lib='core/character/kinh_mach';
 // 0.3.6d: gearOutput gets the same piece results before calculating final stats.
 // Remove negative modifiers before the native combat aggregation, keep all positive ones.
 const live=tt.core['character/meridians']||tt.core['character/kinh_mach'];
 if(typeof live?.gearOutput==='function')patch431(tt,mod,lib,'gearOutput',orig=>function(pieces,options){
   if(active&&Array.isArray(pieces))for(const t of pieces){
     if(!t?.item||!wideRun&&!tuThong.has(t.item.id))continue;
     let scale=1;
     if(t.mau>0&&t.mau<1){scale/=t.mau;t.mau=1;}
     if(t.sinhKhac>0&&t.restrainers>0&&!dsDao(t.item.tag).includes('nghich')){
       const benef=t.sinhKhac<=.400001?1+.15*Math.max(0,t.generators-t.weakGenerators):Math.max(1,t.sinhKhac+.15*t.restrainers);
       scale*=benef/t.sinhKhac;t.sinhKhac=benef;t.restrainers=0;
     }
     if(Number.isFinite(t.heSo))t.heSo*=scale;
   }
   return orig.apply(this,arguments);
 });
 patch431(tt,mod,lib,'kiemTraDat',orig=>function(n,c,m,ignore=-1){
   const err=orig.apply(this,arguments);
   if(!err||!tuThong.has(m.item))return err;
   const it=c?.items?.get?.(m.item);if(it?.hinh?.join('').replace(/\./g,'').length>1)return err;
   const ms=n.kinhMach.manh;
   const same=ms.filter((v,i)=>i!==ignore&&v.item===m.item);
   if(!same.length||same.some(v=>v.x===m.x&&v.y===m.y)||(n.tuiDo?.[m.item]||0)<=same.length)return err;
   const copy={...n,kinhMach:{...n.kinhMach,manh:ms.filter((v,i)=>i!==ignore&&v.item!==m.item)}};
   return orig.call(this,copy,c,m,-1);
 });
 patch431(tt,mod,lib,'hangXom',orig=>function(k,i){
   const out=orig.apply(this,arguments);
   if(!link||k.danDien!==link.d||k.rong!==link.w)return out;
   if(i===link.d)return [...new Set([...out,...link.pos])];
   if(link.pos.has(i)&&!out.includes(link.d))return [...out,link.d];
   return out;
 });
 patch431(tt,mod,lib,'tinhKinhMach',orig=>function(n,c){
   const wide=n?.theChat===VH||n?.constitution===VH,ms=n?.kinhMach?.manh||[];
   if(!ms.length)return orig.apply(this,arguments);
   if(!wide&&!ms.some(m=>tuThong.has(m?.item)))return orig.apply(this,arguments);
   const prev=active,wasWide=wideRun;
   function calc(content, fresh=false){
     active=true;wideRun=wide;
     try{return orig.call(this,fresh?{...n,kinhMach:{...n.kinhMach,manh:ms.slice()}}:n,content);}
     finally{active=prev;wideRun=wasWide;}
   }
   const first=calc(c);
   const lib431=tt.core['character/meridians']||tt.core['character/kinh_mach'];
   const k=(lib431?.templateOf||lib431?.khuonCua)?.(c,n),old=link;
   if(!k?.vung||!k.rong||!n.kinhMach.trangThai)return first;
   const can=t=>t?.item&&(wide||tuThong.has(t.item.id))&&!(dsDao(t.item.tag).includes('nghich')&&!t.thong&&t.broken?.includes('no_clash'));
   const missing=first.manh.filter(t=>can(t)&&!t.thong);
   const pos=new Set(missing.map(t=>t.o?.[0]).filter(Number.isInteger)),relay=new Map(),blocked=new Set(first.manh.filter(v=>v&&!v.thong&&!can(v)).flatMap(v=>v.o||[]));
   // Extend an existing special piece only to physically adjacent blocked items.
   for(const [i,t] of first.manh.entries()){
     if(!can(t))continue;
     for(const cell of t.o||[]){
       const x=cell%k.rong;
       for(const z of [cell-k.rong,cell+k.rong,...(x?[cell-1]:[]),...(x<k.rong-1?[cell+1]:[])]){
         if(k.vung[z]<0||z<0||z>=k.vung.length||n.kinhMach.trangThai[z]!=='thong'||z===k.danDien)continue;
         if(blocked.has(z)){
           pos.add(z);relay.set(z,{manh:i,tu:cell,den:z});
         }
       }
     }
   }
   let r=first;
   if(pos.size){
     link={d:k.danDien,w:k.rong,pos};
     try{r=calc({...c},true);}finally{link=old;}
   }
   r={...r,manh:(r.manh||[]).map(t=>t&&({...t,nguon:t.nguon&&{...t.nguon},discord:[...(t.discord||[])],broken:[...(t.broken||[])]}))};
   for(const [i,t] of r.manh.entries()){
     if(!t||first.manh[i]?.thong||t.nguon?.manh!==-1||can(t))continue;
     if(relay.has(t.nguon.den))t.nguon=relay.get(t.nguon.den);
   }
   const good=new Set();
   for(const [i,t] of (r.manh||[]).entries()){
     if(!can(t)||!t.o?.length)continue;
     good.add(i);t.broken=[];t.discord=[];t.restrainers=0;

     if(!t.thong){t.thong=true;t.nguon={manh:-1,tu:k.danDien,den:t.o[0]};}
     // Retain naturally calculated source and all beneficial multipliers.
     const nat=first.manh[i];
     if(nat?.thong&&nat.nguon){t.nguon=nat.nguon;}
   }
   r.discordPairs=(r.discordPairs||[]).filter(([i,j])=>!good.has(i)&&!good.has(j));
   r.diemNghich=r.discordPairs.length+(r.manh||[]).reduce((sum,t)=>sum+(t?.discord?.length||0),0);
   return r;
 });

}
function* lapOLe(tt,n,k,r,ta,check,hs,dao=null){
 const c=tt.content,a=tt.core['character/kinh_mach'],ms=n.kinhMach.manh;
 const main=ta?ITEM_ID:DO_ID;
 if(!c.items.has(main))return r;
 const dung=new Set(ms.map(m=>m.item));
 const phu=baoVat.filter(t=>t.ta===ta&&c.items.has(t.id)&&!dung.has(t.id)&&hopHe42(a,hs,t)>=0)
   .sort((x,y)=>hopHe42(a,hs,y)-hopHe42(a,hs,x)).map(t=>t.id);
 const moi=[...moi44].filter(id=>{const t=c.items.get(id);return t?.hinh?.[0]==='X'&&!dung.has(id)&&hopHe42(a,hs,t)>=0&&dsDao(t.tag).some(x=>['ma','thi','quy','doc'].includes(x))===ta;})
   .sort((x,y)=>hopHe42(a,hs,c.items.get(y))-hopHe42(a,hs,c.items.get(x)));
 phu.unshift(...moi);
 if(!dung.has(main)&&!moi.length)phu.unshift(main);
 if(dao?.progress460){
   const pool=[...new Set(phu.concat(main,[...daoMon470].filter(id=>c.items.get(id)?.hinh?.join('')==='X'&&!dung.has(id))))].filter(id=>dao.ids.has(id)&&dao.allow(c.items.get(id)));
   pool.sort((a,b)=>diem461(c.items.get(b),dao.goal)-diem461(c.items.get(a),dao.goal));
   phu.splice(0,phu.length,...pool);
 }
 const ban=new Set([k.danDien,...r.manh.flatMap(t=>t?.o||[])]);
 let count=0;
 for(let j=0;j<k.vung.length;j++){
   if(k.vung[j]<0||n.kinhMach.trangThai[j]!=='thong'||ban.has(j))continue;
   yield;
   const id=phu[0]||main;if(dao?.progress460&&(!dao.ids.has(id)||!dao.allow(c.items.get(id))))continue;
   n.tuiDo[id]=Math.max(n.tuiDo[id]||0,1+ms.filter(m=>m.item===id).length);
   const m={item:id,x:j%k.rong,y:Math.floor(j/k.rong),xoay:0};
   if(a.kiemTraDat(n,c,m))continue;
   ms.push(m);
   if(dao?.progress460){
     let next;try{next=check();}catch(_){ms.pop();continue;}
     if(!next.manh?.[ms.length-1]?.thong||next.manh.some((t,i)=>i<ms.length-1&&r.manh[i]?.thong&&!t?.thong)||diemNghich470(next,dao)>diemNghich470(r,dao)){ms.pop();continue;}
     r=next;
   }
   phu.shift();count++;
 }
 return count&&!dao?.progress460?check():r;
}
function capManh(n,m){
 if(!tuThong.has(m.item))return;
 n.tuiDo[m.item]=Math.max(n.tuiDo[m.item]||0,1+n.kinhMach.manh.filter(x=>x.item===m.item).length);
}

const capGoc=new Map(),nhomDao='kiep455_chi_so';
const laDe=n=>n?.master==='player'||n?.danhPhan==='de_tu';
const laBan=n=>n?.danhPhan==='dao_lu';
const duocHoc=(n,r,id)=>!!n?.song&&nguoiNha(r,id,n);
const duocPhu=n=>!!n?.song&&(duocHoc(n)||n.generation===1||['con','con_cai'].includes(n.danhPhan));
function soDaoKy(run,write=false){
 const old=run?.modData?.[nhomDao]?.so;
 if(old&&typeof old==='object'){
   if(Array.isArray(old.ke)&&Array.isArray(old.tin)&&old.phu)return old;
   const fixed={...old,ke:Array.isArray(old.ke)?old.ke:[],tin:Array.isArray(old.tin)?old.tin:[],phu:old.phu||{}};
   if(write)run.modData[nhomDao].so=fixed;
   return fixed;
 }
 const so={phu:{},ke:[],tin:[]};
 if(write){run.modData??={};run.modData[nhomDao]??={};run.modData[nhomDao].so=so;}
 return so;
}
function ghiTinDao(run,text){
 const so=soDaoKy(run,true);
 so.tin.unshift('Năm '+run.nam+' · '+text);so.tin.length=Math.min(50,so.tin.length);
}
function camOn(tt,ctx,id,hanhDong){
 const n=ctx.run.npc[id];
 const max=tt.core?.['balance/social']?.AFFINITY_MAX??100;
 n.haoCam=Math.min(max,(n.haoCam||0)+5);
 const loi=laDe(n)?'Đa tạ sư tôn '+hanhDong+'! Đệ tử xin khắc ghi lời dạy.':
 laBan(n)?'Cảm ơn người đã '+hanhDong+' cho ta. Từ nay cùng nhau tiến bước!':
 n.generation===1?'Đa tạ '+(ctx.run.nhanVat.gioiTinh==='nu'?'mẫu thân':'phụ thân')+' đã '+hanhDong+' cho con!':
 'Đa tạ đạo hữu đã '+hanhDong+'! Ân này ta xin ghi nhớ.';
 const text=n.ten+' · “'+loi+'” · Hảo cảm '+n.haoCam;
 ghiTinDao(ctx.run,text);return text;
}
function diemThe(tc,hs){
 const key=boDau([tc?.id,tc?.ten,tc?.mo_ta,JSON.stringify(tc?.dac_tinh||{}),JSON.stringify(tc?.ti_le_he||{})].join(' ')).split(/[^a-z_]+|_/);
 return hs.reduce((s,h,i)=>s+(key.includes(h)?(i?6:12):0),0)+Math.min(4,Math.log2(1+Number(tc.gia_chon||0)));
}
function moThe(tt,ctx,id,chosen){
 const n=ctx.run.npc[id],tcs=tt.content.theChat;
 if(!tcs?.size)throw Error('Thiếu danh mục thể chất.');
 const hs=n.spiritRoot?.he||[];
 const tc=chosen?tcs.get(chosen):[...tcs.values()].filter(x=>!x.challenge_only&&!x.huyet_mach)
  .sort((a,b)=>diemThe(b,hs)-diemThe(a,hs))[0];
 if(!tc)throw Error('Không tìm thấy thể chất.');
 if(n.constitution===tc.id)return n.ten+' đã có '+tc.ten;
 n.constitution=tc.id;n.rootProbed=true;
 const ph=n.spiritRoot?.pham===LC4?"thien_kieu":n.spiritRoot&&tt.core.index.temperFromRoot?.(n.spiritRoot,tc.id);
 const grades=['vo','kem','pham','kha','thien_tai','thien_kieu'];
 if(grades.indexOf(ph)>grades.indexOf(n.phamChat))n.phamChat=ph;
 return camOn(tt,ctx,id,'khai mở '+tc.ten);
}
function truyenThu(tt,ctx,id){
 const n=ctx.run.npc[id],api=tt.core.index,c=tt.content,km=tt.core['character/kinh_mach']||{};
 if(!duocHoc(n,ctx.run,id))throw Error('Chỉ truyền cho người nhà hoặc môn đồ.');
 if(!n.spiritRoot)api.ensureNpcRoot?.(ctx,id);
 const hs=n.spiritRoot?.he||[],tc=c.theChat?.get(n.constitution);
 const evil=tt.core['combat/evilGear'],can=api.carriableGear||tt.core['character/npc_items']?.carriableGear;
 const list=[];
 for(const t of c.items.values()){
   if(!['cong_phap','phap_khi'].includes(t.loai)||baoCu44(t.id)||t.id===GIAP_ID)continue;
   const r=capGoc.get(t.id)??t.canh_gioi??0;
   if(!moi44.has(t.id)&&(r>n.canhGioi||(can?!can({...t,canh_gioi:r},n.canhGioi):t.pham_cap>=8)))continue;
   const el=dsDao(t.he),match=el.some(h=>hs.includes(h)),bad=el.some(h=>hs.some(v=>km.khac?.(h,v)||km.khac?.(v,h)));
   const tg=dsDao(t.tag),spec=tc?diemThe(tc,[...el,...tg,...dsDao(t.vu_khi)]):0;
   if(moi44.has(t.id)&&dsDao(t.tag).some(x=>['ma','thi','quy','doc'].includes(x))!==(n.kieu==='ma'||n.path==='ta'))continue;
   const side=evil?.isEvilGear?.(t)?(n.kieu==='ma'||n.path==='ta'?10:-12):0;
   const fit=(batDiet44(t)?40:0)+(match?52:bad?-42:el.some(h=>hs.some(v=>km.sinh?.(v,h)))?12:0)+spec+side+12*(t.pham_cap||0);
   list.push({t,fit});
 }
 list.sort((a,b)=>b.fit-a.fit);
 const skill=api.isSkillItem||tt.core['character/stash']?.isSkillItem||(v=>!!v.chieu);
 const chosen=[],types=new Set();
 for(const {t} of list){
   const key=t.loai+(skill(t)?'_cong':'_ho');
   if(!types.has(key)){types.add(key);chosen.push(t);}
 }
 if(!chosen.length)return n.ten+' · Chưa có món dùng được ở cảnh giới này.';
 if(!n.stash)api.ensureStash?.(ctx,id);
 n.stash??=[];
 const beforeCarry=(n.carry||[]).join('|');const names=[],lim=tt.core['balance/nurture']?.STASH_MAX??20;
 for(const t of chosen){
   const role=v=>v?.loai===t.loai&&skill(v)===skill(t);
   const same=n.stash.map(x=>c.items.get(x.id)).filter(role);
   const rank=v=>rankMon(tt,v.pham_cap)*2+Number(batDiet44(v));
   if(same.some(x=>rank(x)>rank(t)))continue;
   const old=n.stash,remove=old.filter(x=>{const v=c.items.get(x.id);return role(v)&&rank(v)<rank(t);});
   // Return lower grade items to player inventory when upgrading.
   const have=old.some(x=>x.id===t.id);
   if(have||old.length-remove.length>=lim)continue;
   n.stash=old.filter(x=>!remove.includes(x));
   try{
     if(!have){
       if(api.stashAdd)api.stashAdd(ctx,n,t.id,'teach','Truyền thụ');
       else n.stash.push({id:t.id,src:'teach',year:ctx.run.nam});
     }
     if(!n.stash.some(x=>x.id===t.id)&&moi44.has(t.id))n.stash.push({id:t.id,src:'teach',year:ctx.run.nam});
     if(!n.stash.some(x=>x.id===t.id)){n.stash=old;continue;}
   }catch(err){n.stash=old;throw err;}
   const bag=ctx.run.nhanVat.tuiDo??={};
   for(const x of remove)bag[x.id]=(bag[x.id]||0)+1;
   if(n.stash.some(x=>x.id===t.id))names.push(t.ten);
 }
 const slots=(api.kinSlots||tt.core['character/stash']?.kinSlots)?.(n.canhGioi);
 if(slots){
   const held=new Set(n.stash.map(x=>x.id)),all=list.filter(x=>held.has(x.t.id));

   const best=all.filter(({t})=>!all.some(o=>o.t.loai===t.loai&&skill(o.t)===skill(t)&&rankMon(tt,o.t.pham_cap)>rankMon(tt,t.pham_cap)));
   const pick=(b,size)=>{
     const order=best.filter(x=>skill(x.t)===b).map(x=>x.t.id);
     const back=all.filter(x=>skill(x.t)===b).map(x=>x.t.id);
     return [...new Set([...order,...back])].slice(0,size);
   };
   const next=[...pick(true,slots.skill),...pick(false,slots.passive)];
   if(next.length){n.carry=next;if(beforeCarry!==next.join('|')&&!names.length)names.push('Đã cập nhật bộ mang ra trận');}
 }
 if(!names.length)return n.ten+' · '+(n.stash.length>=lim?'Kho đã đầy.':'Đã có bộ phù hợp hoặc không thể nhận thêm.');
 const reply=camOn(tt,ctx,id,'truyền thụ');
 return reply+'\n'+names.join(' · ');
}
function themGiaDinh(box,tt,id,get){
 const row=document.createElement('div'),sel=document.createElement('select'),note=document.createElement('small');
 row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;width:100%';note.style.cssText='width:100%;white-space:pre-line';
 sel.style.cssText='max-width:100%;padding:6px';
 for(const t of [{id:'',ten:'Tự chọn thể chất theo linh căn'},...[...(tt.content.theChat?.values()||[])].sort((a,b)=>a.ten.localeCompare(b.ten,'vi'))]){
   const o=document.createElement('option');o.value=t.id;o.textContent=t.ten;sel.append(o);
 }
 const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
   try{
     let msg;tt.game.dev(ctx=>{const n=get(ctx.run);if(!n)throw Error('NPC đã thay đổi.');msg=fn(ctx,n);});
     if(msg){note.textContent=msg;tt.ui.toast(msg);}
   }catch(e){note.textContent=String(e);}
   draw();
 }});
 const root=btn('Khai mở thể chất',ctx=>moThe(tt,ctx,id,sel.value));
 const learn=btn('Tự động truyền thụ',ctx=>truyenThu(tt,ctx,id));
 const gift=btn('Tặng Bảo Mệnh Phù',(ctx,n)=>{
   if(!duocPhu(n))throw Error('Chỉ tặng cho đạo lữ, đệ tử hoặc con.');
   const bag=ctx.run.nhanVat.tuiDo;
   if(!(bag[HO_PHU]>0))return 'Hết phù. Bấm Nhận Bảo Mệnh Phù trong bảng mod.';
   const data=soDaoKy(ctx.run,true);
   if(!--bag[HO_PHU])delete bag[HO_PHU];
   data.phu[id]=(data.phu[id]||0)+1;
   return n.ten+' đã nhận phù. Đang giữ '+data.phu[id]+' lá.';
 });
 function draw(){
   const run=tt.state()?.run,n=get(run);
   root.disabled=sel.disabled=!n;learn.disabled=!duocHoc(n,run,id);gift.disabled=!duocPhu(n);
   const pool=n?.k455DuBi||[],signature=pool.map(v=>v.id).join('|');
   if(signature!==lastPool){
     lastPool=signature;reserve.textContent='';
     for(const v of pool)if(n.familiars?.some(t=>t.kind===v.kind)){
       const o=document.createElement('option');o.value=v.id;o.textContent=(v.kind==='linh_thu'?'Linh thú · ':'Cổ trùng · ')+(v.name||tt.content.enemies?.get(v.template)?.ten||v.template);reserve.append(o);
     }
   }
   reserve.hidden=swap.hidden=!pool.length||!duocHoc(n,run,id);
   ban.disabled=!duocHoc(n,run,id);
   ban.textContent='Ban toàn bộ ngự linh · Đang dắt '+(n?.familiars?.length||0)+' · Dự bị '+(n?.k455DuBi?.length||0);
   gift.textContent='Tặng Bảo Mệnh Phù · Đang giữ '+(soDaoKy(run).phu[id]||0);
 }
 row.append(sel,root,learn,gift,note);
 const ban=btn('Ban toàn bộ linh thú và cổ trùng',ctx=>tangNha42(tt,ctx,id));
 const reserve=document.createElement('select');reserve.style.cssText='max-width:100%;padding:5px';let lastPool;
 const swap=btn('Đổi với con đầu cùng loại',(ctx,n)=>{
   if(!duocHoc(n,ctx.run,id))throw Error('Chỉ áp dụng cho người nhà.');
   return doiDuBi42(n,reserve.value);
 });
 row.append(ban,reserve,swap);
 DAN.forEach((key,j)=>row.append(btn(j?'Tặng Bất Tử Đan':'Tặng Thọ Duyên Đan',(ctx,n)=>{
 if(!nguoiNha(ctx.run,id,n))throw Error('Chỉ tặng cho người nhà và môn đồ.');
 return uong4(tt,ctx,id,j)?n.ten+' đã uống và cảm ơn.':'Đã có hiệu lực.';
 })));box.append(row);draw();return draw;
}

const loiBaoHo=[];
const ten431={
 khuonCua:'templateOf',theChatCua:'constitutionOf',kiemTraDat:'placementProblem',
 hangXom:'neighbors',tinhKinhMach:'computeMeridianEffects',npcChet:'npcDies',
 xongTran:'endCombat',thoNguyenToiDa:'maxLifespan',batDauTran:'beginCombat',
 giaoChien:'engage',hanhDong:'performAction',kiemTraKetThuc:'checkCombatEnd',
 hanhDongTran:'combatAction',ketQuaTran:'combatResult',taoBenTa:'createPlayerSide'
};
function canhBao431(k,e){
 const msg=k+' · '+String(e?.message||e).slice(0,180);
 if(loiBaoHo.includes(msg)||loiBaoHo.length>=40)return;
 loiBaoHo.push(msg);console.warn('[NTCM 4.9.0]',msg);
}
function thu431(k,f){try{return f()}catch(e){canhBao431(k,e)}}
function patch431(tt,mod,path,key,wrap){
 const p=path.replace('/kinh_mach','/meridians'),k=ten431[key]||key;
 if(tt.names&&(p!==path||k!==key)){
   try{return mod.patch(p,k,wrap)}catch(e){
     if(!/unknown|missing|not found|không (tìm|có)|no such/i.test(String(e)))throw e;
   }
 }
 return mod.patch(path,key,wrap);
}
function theoDoi431(tt,key,b,draw,delay=0){
 let timer;
 const render=()=>{
   timer=null;
   if(b.isConnected===false)return;
   try{draw()}catch(e){b.hidden=true;canhBao431(key,e)}
 };
 b.hidden=true;
 const refresh=()=>{if(!delay)render();else timer??=setTimeout(render,delay)};
 tt.subscribe?.(refresh);render();
}

function viTriNguoi(tt,ctx,n){
 if(!n||!ctx)return;
 const locate=tt.core['character/npc_place']?.npcLocation||tt.core.index?.npcLocation;
 try{return locate?.(ctx,n);}catch(_){return;}
}
function tenNoiDao(tt,ctx,slot){
 if(!slot)return 'Chưa rõ vị trí';
 try{return tt.core.index.tenNoi?.(ctx,ctx.run,slot)||slot;}catch(_){return slot;}
}
function cuuMang(tt,ctx,id,cause,killer,year){
 const run=ctx?.run,n=run?.npc?.[id],so=soDaoKy(run);
 if(n&&dangXu43.has(n))return false;
 if(n&&(cause==='het_tho'&&n.k455Dan&1||['npc','tu_nan',undefined].includes(cause)&&n.k455Dan&2)){
   n.song=true;delete n.namMat;delete n.deathCause;delete n.killedBy;delete n.injuredUntil;
   if(killer&&run.npc[killer])run.npc[killer].harmedKin=id;
   return true;
 }
 if(!n?.song||!(so.phu[id]>0)||!run.viTri||cause==='het_tho')return false;
 const enemy=killer&&killer!==id?run.npc[killer]:null;
 const place=tenNoiDao(tt,ctx,viTriNguoi(tt,ctx,n)||n.trip?.to||n.home||n.que);
 const lydo=enemy?'Bị '+enemy.ten+' tấn công':({tu_nan:'Gặp tai nạn',npc:'Bị tấn công, chưa rõ hung thủ',dot_pha:'Đột phá thất bại'})[cause]||'Nguy hiểm chưa rõ nguyên nhân';
 const nam=Number.isFinite(year)?year:run.nam;
 so.phu[id]--;
 n.trip={to:run.viTri,kind:'tham',arrive:run.nam,until:run.nam+1};
 delete n.injuredUntil;delete n.killedBy;delete n.deathCause;delete n.namMat;
 n.song=true;
 if(enemy){
   let e=so.ke.find(q=>q.id===killer);
   if(!e){e={id:killer,name:enemy.ten,lan:0};so.ke.unshift(e);}
   Object.assign(e,{victim:n.ten,place,nam,lan:e.lan+1,done:false});
   enemy.harmedKin=id;
   if(so.ke.length>150)so.ke.length=150;
 }
 const info='Bảo Mệnh Phù đã kích hoạt · '+n.ten+' · '+lydo+' tại '+place+'. Đã về '+tenNoiDao(tt,ctx,run.viTri)+'. Còn '+so.phu[id]+' lá.';
 ghiTinDao(run,info);
 try{tt.ui.toast(info);}catch(_){}
 return true;
}
function baoHo(tt,mod){
 const hook=(lib,key,wrap)=>{try{patch431(tt,mod,'core/character/'+lib,key,wrap);}catch(_){loiBaoHo.push(key);}};
 hook('npc_life','killByNpc',orig=>function(ctx,id,killer,year){
   if(cuuMang(tt,ctx,id,'npc',killer,year))return;
   return orig.apply(this,arguments);
 });
 for(const [lib,key] of [['npc_life','dieAt'],['npc','npcChet']]){
   hook(lib,key,orig=>function(ctx,id,cause,year){
     const n=ctx?.run?.npc?.[id];
     if(cuuMang(tt,ctx,id,cause,cause==='npc'?n?.killedBy:null,year))return;
     return orig.apply(this,arguments);
   });
 }
 hook('npc_life','attemptBreak',orig=>function(ctx,id,n,year){
   if(!(soDaoKy(ctx?.run).phu[id]>0))return orig.apply(this,arguments);
   const before=soDaoKy(ctx.run).phu[id],prev=saoMach(n);
   const result=orig.apply(this,arguments);
   if(result!=='dead')return result;
   if(before===soDaoKy(ctx.run).phu[id]){
     Object.assign(n,prev);cuuMang(tt,ctx,id,'dot_pha',null,year);
   }
   return 'fail';
 });
}
function truyTung(tt,ctx,id){
 const run=ctx.run,n=run.npc[id];
 if(!ke4(tt,run).some(q=>q.id===id)||!n?.song)throw Error('Không còn mục tiêu còn sống.');
 return denNoi41(tt,ctx,n);
}
function denNoi41(tt,ctx,n){
 const run=ctx.run;
 if(run.tran||run.active||run.realmTrip||run.tamMa)throw Error('Kết thúc trận đấu, sự kiện hoặc bí cảnh trước khi dịch chuyển.');
 const slot=viTriNguoi(tt,ctx,n);
 if(!slot||ctx.world?.hasSlot?.(slot)===false)throw Error('Chưa tìm được vị trí hiện tại.');
 if(run.viTri!==slot)tt.core.index.teleport(ctx,slot);
 if(run.viTri!==slot)throw Error('Không thể tới vị trí này.');
 return 'Đã tới '+tenNoiDao(tt,ctx,slot)+' · Mở Người ở đây để tìm '+n.ten+'.';
}
function bangThu(el,tt,open=false,resources=null){
 const make=t=>document.createElement(t),sec=make('section'),box=make('details'),title=make('summary'),content=make('div'),out=make('div');
 title.textContent='Bảng thù hận · Nhật ký Bảo Mệnh Phù';
 box.style.cssText='margin:10px 0;border:1px solid #a27057;padding:10px;border-radius:8px';
 content.style.cssText='max-height:400px;overflow:auto;white-space:pre-line';out.style.cssText='max-height:180px;overflow:auto;white-space:pre-line';
 const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
   try{fn();}catch(e){out.textContent=String(e);tt.ui.toast(String(e));}
 }});
 function act(fn){
   if(!tt.state()?.run?.nhanVat)throw Error('Chưa có kiếp đang chơi.');
   let msg;tt.game.dev(ctx=>{msg=fn(ctx);});out.textContent=msg||'';
   if(box.open)draw();
 }
 function draw(){
   content.textContent='';
   const ctx=tt.game.readCtx?.(),run=ctx?.run||tt.state()?.run,so=soDaoKy(run);
   if(!run){content.textContent='Chưa vào kiếp.';return;}
   if(loiBaoHo.length)content.append('Không hỗ trợ: '+loiBaoHo.join(', ')+'\n');
   const enemies=ke4(tt,run);if(!enemies.length)content.append('Chưa ghi nhận hung thủ.\n');
   for(const e of enemies){
     const n=run.npc[e.id],line=make('div');
     const realm=n?tt.core.index.tenCanhGioi?.(n.canhGioi,n.tieuCanhGioi)||'':'';
     const status=e.done?'Đã báo thù':!n?'Mất dấu':n.song?'Còn sống':'Đã chết';
     const faction=n?.theLuc?tenNoiDao(tt,ctx,n.theLuc):n?.school||'Chưa rõ tông môn';
     line.style.cssText='padding:8px 0;border-bottom:1px solid #96794e66';
     line.textContent=(n?.ten||e.name)+' · '+realm+' · '+status+'\n'+faction+' · '+(n?.song?tenNoiDao(tt,ctx,viTriNguoi(tt,ctx,n)):'—')+'\n'+e.ly.join('\n')+'\n';
     const target=fn=>act(live=>{
       if(live.run.seed!==run.seed||live.run.kiep!==run.kiep)throw Error('Kiếp hiện tại vừa thay đổi. Bấm lại thao tác.');
       const so=soDaoKy(live.run,true),list=so.ke,idx=list.findIndex(q=>q.id===e.id);
       if(!ke4(tt,live.run).some(q=>q.id===e.id))throw Error('Mục đã thay đổi.');
       return fn(live,list,idx,so);
     });
     const jump=btn('Truy tung',()=>target(live=>truyTung(tt,live,e.id)));
     jump.disabled=!n?.song;
     const fight=btn('Báo thù',()=>target(live=>baoThu4(tt,live,e.id)));fight.disabled=!n?.song;
     line.append(jump,fight,btn(e.done?'Hủy đánh dấu':'Đã báo thù',()=>target((_,l,j,so)=>{
       if(j>=0)l[j].done=!e.done;
       so.xong??={};if(e.done)delete so.xong[e.id];else so.xong[e.id]=e.hash;
     })),btn('Xóa thù hận',()=>target((live,l,j,so)=>{
       if(j>=0)l.splice(j,1);
       const left=ke4(tt,live.run).find(x=>x.id===e.id);if(left)(so.an??={})[e.id]=left.hash;
     })));
     content.append(line);
   }
   const history=make('div');history.style.cssText='padding-top:8px;line-height:1.55';
   history.textContent=so.tin.join('\n');content.append(history);
 }
 box.ontoggle=()=>{if(box.open)draw();};
 box.append(title,btn('Làm mới',draw),content);
 const warn=make('small');warn.textContent='Thắng sẽ kết liễu mục tiêu. Báo thù tất cả chỉ đấu một đại diện rồi kết liễu toàn bộ người còn sống trong bảng, kể cả người đã đánh dấu.';warn.style.cssText='display:block;margin:7px 0';
 box.append(warn,btn('Báo thù tất cả',()=>act(ctx=>baoThu4(tt,ctx))));
 if(open){box.open=true;draw();el.append(box,out);return;}
 if(resources){
   resources.append(btn('Nhận 10 Bảo Mệnh Phù',()=>act(ctx=>{
     const bag=ctx.run.nhanVat.tuiDo;bag[HO_PHU]=(bag[HO_PHU]||0)+10;tt.ui.toast('Trong túi có '+bag[HO_PHU]+' lá phù.');
   })));
 }
 sec.append(btn('Truyền thụ toàn bộ',()=>act(ctx=>{
   const lines=[];for(const [id,n] of Object.entries(ctx.run.npc||{}))if(duocHoc(n,ctx.run,id)){
     try{lines.push(truyenThu(tt,ctx,id));}catch(e){lines.push(n.ten+' · '+String(e));}
   }
   return lines.join('\n')||'Chưa có người nhà hoặc môn đồ.';
 })),out,box);el.append(sec);
}

function safeMul490(v,f){if(!Number.isFinite(v)||!Number.isFinite(f))return v;return Math.max(-Number.MAX_SAFE_INTEGER,Math.min(Number.MAX_SAFE_INTEGER,v*f));}
let gemDepth490=0;
function gemFactor490(n){
 if(gemDepth490)return 1;
 let ma=0,dao=0;for(const m of n?.kinhMach?.manh||[]){if(m.item===ITEM_ID)ma++;else if(m.item===DO_ID)dao++;}
 const raw=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
 return Math.min(1e9,1+(ma*raw(n?.chiSo?.tam_ma)+dao*raw(n?.chiSo?.dao_tam))/100);
}
function guard490(v,f,tt){const max=Number(tt.core?.['balance/combat']?.BODY_GUARD_MAX??.99);return Math.min(Math.max(v,Math.min(.999999,max)),safeMul490(v,f));}
function sheetChau490(sheet,n,tt){
 const f=gemFactor490(n);if(!sheet||f===1)return sheet;const out={...sheet};
 for(const k of ['maxHp','hpOnEntry','spellPower','bodyPower','spiritPerTurn','spiritMax','speed','sense','healFactor'])if(Number.isFinite(out[k]))out[k]=safeMul490(out[k],f);
 if(Number.isFinite(out.guard))out.guard=guard490(out.guard,f,tt);return out;
}
function congChau(u,nv,tt){
 if(!u)return u;const f=gemFactor490(nv);if(f===1)return u;
 // Raw combat results are only scaled here, never written into the persistent base attributes.
 for(const k of ['khiHuyet','khiHuyetToiDa','spellPower','linhLuc','linhLucToiDa','linhLucMoiLuot','toc','thanThuc','bodyPower','healFactor'])if(Number.isFinite(u[k]))u[k]=safeMul490(u[k],f);if(Number.isFinite(u.hoThe))u.hoThe=guard490(u.hoThe,f,tt);
 return u;
}

// API 0.3.6a. Chỉ dùng các hàm tra cứu khi lập phương án.
function machCore(tt) {
  const a=tt.core?.['character/kinh_mach'];
  for (const fn of ['khuonCua','laManh','tinhKinhMach','validPlacements','oCuaManh','hangXom','kiemTraDat','datManh','goHetManh'])
    if(typeof a?.[fn]!=='function') throw Error('Bản game thiếu API '+fn);
  return a;
}
const saoMach=x=>{try{return structuredClone(x);}catch(_){return JSON.parse(JSON.stringify(x));}};
const dauMach=nv=>JSON.stringify([nv.ten,nv.tuoi,nv.canhGioi,nv.theChat,nv.kinhMach,nv.tuiDo]);
function chayHet474(step){let v;do{v=step.next();}while(!v.done);return v.value;}
const clock474=()=>typeof performance!=='undefined'?performance.now():Date.now(),capBusy474=new WeakSet();
async function chayLat474(step,check=()=>true,progress){
 let start=clock474(),last=start,v;
 if(!check())throw Error('Nhân vật đã thay đổi hoặc thao tác bị hủy. Chưa cấp đồ.');
 for(;;){
   v=step.next();if(v.done)return v.value;
   if(clock474()-last>250){progress?.(v.value);last=clock474();}
   if(clock474()-start>=10){await new Promise(r=>setTimeout(r,0));if(!check())throw Error('Nhân vật đã thay đổi hoặc thao tác bị hủy. Chưa cấp đồ.');start=clock474();}
 }
}
function lapKeHoach(tt,goc,giu,dao=null){return chayHet474(lapKeHoachSteps474(tt,goc,giu,dao));}
const preset490=new WeakMap();
const PRESET_STORAGE490='ntcm:presets:490';
function hash490(s){let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b^s.charCodeAt(i),2246822519);}return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)+'-'+s.length;}
function loadPresets490(tt){try{const data=JSON.parse(localStorage.getItem(PRESET_STORAGE490)||'{}');if(data.game===tt.gameVersion&&Array.isArray(data.entries))return new Map(data.entries.slice(-40).filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&Array.isArray(e[1])&&e[1].length<=200));}catch(_){}return new Map();}
function savePresets490(tt,cache){try{localStorage.setItem(PRESET_STORAGE490,JSON.stringify({game:tt.gameVersion,entries:[...cache].slice(-40)}));}catch(_){}}

function presetKey490(tt,n,dao){
 const k=machCore(tt).khuonCua(tt.content,n),m=n.kinhMach;
 return hash490(JSON.stringify([tt.gameVersion,n.canhGioi,n.theChat,n.k455Khuon,n.path,dao.ta,dao.school?.id,dao.goal,n.linhCan?.pham,n.linhCan?.he,k.rong,k.danDien,k.vung,m.trangThai,m.mau,m.huyetGoc,m.huyetThem,n.chosenIntent,n.mainIntent,[...dao.ids].sort()]));
}
function readPreset490(tt,goc,dao,entry){
 const a=machCore(tt),c=tt.content,n=saoMach(goc),k=a.khuonCua(c,n);n.kinhMach.manh=[];n.tuiDo??={};
 for(const p of entry){const it=c.items.get(p.item);if(!it||!dao.ids.has(p.item)||!dao.allow(it))return null;
  const m={...p};n.tuiDo[m.item]=Math.max(n.tuiDo[m.item]||0,1+n.kinhMach.manh.filter(x=>x.item===m.item).length);
  if(a.kiemTraDat(n,c,m))return null;n.kinhMach.manh.push(m);
 }
 const ket=a.tinhKinhMach(n,c);if(ket.manh.length!==entry.length||ket.manh.some(t=>!t?.thong)||diemNghich470(ket,dao)>0)return null;
 return {giu:false,them:n.kinhMach.manh,cu:goc.kinhMach.manh.slice(),ket,k,dau:0,dauVao:dauMach(goc),rebuild:false,retained:[]};
}
function* lapKeHoachSteps474(tt,goc,giu,dao=null){
 let cache,key;
 if(dao?.progress460&&!giu){cache=preset490.get(tt.content);if(!cache){cache=loadPresets490(tt);preset490.set(tt.content,cache);}key=presetKey490(tt,goc,dao);
   const entry=cache.get(key);if(entry){try{const p=readPreset490(tt,goc,dao,entry);if(p)return p;}catch(_){}cache.delete(key);}
 }

 let best,score=-Infinity,last;
 const modes=dao?.progress460&&!giu?[0]:giu?[0]:[0,1,2];
 for(const mode of modes){
   try{
     const p=yield* lapKeHoach44(tt,goc,giu,dao,mode);
     const rating=dao?.progress460?cham461(p.ket,p.k,goc,dao):cham44(p.ket,p.k,goc,machCore(tt)).value;
     if(rating>score){best=p;score=rating;}
     // Prefer one good, connected complete layout. Retry an alternate search only if needed.
     if(dao?.progress460&&p.ket.manh.every(t=>t?.thong)){
       const open=p.k.vung.filter((v,i)=>v>=0&&i!==p.k.danDien&&goc.kinhMach.trangThai[i]==='thong').length;
       const filled=new Set(p.ket.manh.flatMap(t=>t?.o||[])).size;
       if(filled>=open)break;
     }
   }catch(e){last=e;}
   yield 'Đang so sánh phương án…';
 }
 if(!best)throw last||Error('Không tìm được phương án.');
 if(cache&&best.ket.manh.every(t=>t?.thong)&&diemNghich470(best.ket,dao)===0){if(cache.size>=120)cache.delete(cache.keys().next().value);cache.set(key,saoMach(best.them));savePresets490(tt,cache);}
 return best;
}
function* lapKeHoach44(tt,goc,giu,dao=null,mode=0){
  const a=machCore(tt), c=tt.content, nv=saoMach(goc), km=nv.kinhMach;
  if(!Array.isArray(km?.manh)) throw Error('Nhân vật chưa có kinh mạch.');
  if(!dao&&nv.k455Phai){
    const ta=nv.path==='ta',school=phai41(tt,ta).find(x=>x.id===nv.k455Phai);
    if(school)dao=phanDao(tt,ta,nv,school);
  }
  const cu=km.manh.slice(), daLap=new Set(cu.map(m=>m.item));
  const hs=he42(nv,dao?.school);
  const ma=dao?dao.ta:nv.path==='ta';
  const valid=t=>!!t&&(dao?.progress460?dao.allow(t):than42(tt,t))&&(dao?.progress460?dao.ids.has(t.id)&&dao.heFit(t)>=0:hopHe42(a,hs,t)>=0)&&(!moi44.has(t.id)||dsDao(t.tag).some(x=>['ma','thi','quy','doc'].includes(x))===ma);
  nv.tuiDo??={};
  for(const id of moi44){const it=c.items.get(id);if(valid(it)&&(!dao||dao.ids.has(id)))nv.tuiDo[id]=Math.max(1,nv.tuiDo[id]||0);}
  const rebuild=giu&&cu.some(m=>!valid(c.items.get(m.item)));
  km.manh=giu?cu.filter(m=>valid(c.items.get(m.item))):[];
  const dau=km.manh.length, k=a.khuonCua(c,nv);
  const ke=k.vung.map((v,i)=>v<0?[]:a.hangXom(k,i));
  const sat=new Set(ke[k.danDien]);
  const coBao=c.items.has(DO_ID)&&c.items.has(ITEM_ID);
  const kho=Object.entries(nv.tuiDo||{}).filter(([id,n])=>n>0&&valid(c.items.get(id))&&!baoCu44(id)&&id!==GIAP_ID&&(!dao||dao.ids.has(id))&&a.laManh(c.items.get(id)))
    .map(([id])=>{
      const it=c.items.get(id), cp=it.loai==='cong_phap';
      const cp8=cp&&Number(it.pham_cap)===8;
      return {id,it,cp,uu:dao?.progress460?(rankMon(tt,it.pham_cap??2)*220+dao.score(it)*18+(diem461(it,dao.goal)+(dao.monDiem?.(it)||0))*dao.fit(it)+dao.heFit(it)*5+(batDiet44(it)?8:0)+(dao.goal==='combat'&&it.loai==='cong_phap'&&!it.chieu?Math.min(90,diemMon460(it)+Object.values(it.bi_dong?.vu_khi_uy||{}).reduce((s,v)=>s+180*num461(v),0)+(it.bi_dong_phai?.length||0)*12):0)):((cp8?90:0)+(batDiet44(it)?40:0)+hopHe42(a,hs,it)*14+(dao?dao.hop(it)*0.3:0)+(Number(it.pham_cap)||0)*20+(daLap.has(id)?9:0)+
        ([DO_ID,ITEM_ID].includes(id)?75:0)+(cp && it.linh_luc>0?3:0))};
    }).sort((x,y)=>(dao?.progress460?rankMon(tt,y.it.pham_cap)-rankMon(tt,x.it.pham_cap):0)||y.uu-x.uu || (mode===2?String(y.id).localeCompare(String(x.id)):String(x.id).localeCompare(String(y.id))));
  const dung=new Set(km.manh.map(m=>m.item));
  const geom=new Map(),shapeOf=it=>JSON.stringify(it.hinh||[]),geo=(id,it)=>{
    const key=shapeOf(it);if(geom.has(key))return geom.get(key);
    const all=[],seen=new Set();
    for(let xoay=0;xoay<4;xoay++)for(let j=0;j<k.vung.length;j++){
      if(k.vung[j]<0)continue;
      const m={item:id,x:j%k.rong,y:Math.floor(j/k.rong),xoay},o=a.oCuaManh(k,m,it);
      if(!o?.length||o.some(i=>i===k.danDien||k.vung[i]<0||km.trangThai[i]!=='thong'))continue;
      // Keep rotations distinct when per-cell elemental assignments differ.
      const kk=o.join(',')+'|'+xoay;
      if(seen.has(kk))continue;seen.add(kk);all.push({x:m.x,y:m.y,xoay,o});
    }
    // Geometry shared only by matching shapes. Rotation order remains available below.
    geom.set(key,all);return all;
  };
  let stepGeom=new Map();
  const candidates=(id,it,occupied)=>{
    const key=shapeOf(it);let arr=stepGeom.get(key);
    if(!arr){arr=geo(id,it).filter(p=>p.o.every(i=>!occupied.has(i)));stepGeom.set(key,arr);}
    return arr;
  };
  const tinh=()=>a.tinhKinhMach({...nv,kinhMach:{...km,manh:km.manh.slice()}},c);
  let ket=tinh();
  const xem=function*(cp,gan,nguon,kin,oTrong){
    const lua=[];
    let count=0;
    for(const {id,it,cp:dan,uu} of kho) {
      if(dung.has(id)||dan!==cp) continue;
      const opts=[],heRot=new Map();
      const positions=candidates(id,it,kin);
      if(!positions.length){yield;continue;}
      for(const {x,y,xoay,o} of positions) {
        const m={item:id,x,y,xoay};
        if(!o?.length||!tuThong.has(id)&&nv.theChat!==VH&&!o.some(i=>nguon.has(i))) continue;
        const cham=o.filter(i=>sat.has(i)).length;
        if(gan && !cham) continue;
        const mo=new Set();
        let hop=0,huyet=0;
        if(!heRot.has(m.xoay))heRot.set(m.xoay,a.heTungO?.(it,m.xoay)||[]);
        const he=heRot.get(m.xoay);
        for(let j=0;j<o.length;j++){
          const i=o[j];
          if(a.isAcupoint?.(k,km,i)) huyet++;
          if(he[j])hop+=a.doHop?.(he[j],km.mau?.[i],nv.linhCan)??Number(he[j]===km.mau?.[i]);
          if(cp) for(const z of ke[i]) if(oTrong.has(z)&&!nguon.has(z)&&!o.includes(z)) mo.add(z);
        }
        let adj=0;
        if(dao?.progress460)for(const t of ket.manh||[]){
          if(!t?.thong||!t.o?.some(z=>o.some(i=>ke[i].includes(z))))continue;
          const x=dsDao(it.he),y=dsDao(t.item.he);
          const clash=x.some(h=>y.some(g=>a.khac?.(h,g)||a.khac?.(g,h)));
          const good=x.some(h=>y.some(g=>a.sinh?.(h,g)||a.sinh?.(g,h)));
          adj+=good?12:0;
          if(clash)adj+=dao.ta&&(dsDao(it.tag).includes('nghich')||dsDao(t.item.tag).includes('nghich'))?25:-18;
        }
        const diem=uu+adj+(dao?.progress460?(mode===2?uu*.42:uu*.18)/o.length:0)+hop*12/o.length+(huyet?30+huyet*5:0)+(cp?mo.size*(mode===1?10:5)-5*Math.max(0,cham-1):0)+(o.some(i=>nguon.has(i))?15:0)-(mode===2?-3:2)*o.length;
        if(opts.length<2||diem>opts[opts.length-1].diem){opts.push({m,diem});opts.sort((a,b)=>b.diem-a.diem);if(opts.length>2)opts.pop();}
      }
      if(opts.length) {
        lua.push(...opts);
        if(++count>=3) break;
      }
      yield;
    }
    lua.sort((x,y)=>y.diem-x.diem);
    let best,ok=0,tried=0;const baseScore=dao?.progress460?mucDiem461(ket,dao):0;
    for(const p of lua){
      yield;
      if(a.kiemTraDat(nv,c,p.m)) continue;
      if(++tried>4)break;
      km.manh.push(p.m);
      let r;
      try {r=tinh();} finally {km.manh.pop();}
      const them=r.manh[km.manh.length];
      if(!them?.thong||ket.manh.some((v,i)=>v?.thong&&!r.manh[i]?.thong)) continue;
      if((dao?.progress460?diemNghich470(r,dao):r.diemNghich||0)>(dao?.progress460?diemNghich470(ket,dao):ket.diemNghich||0))continue;
      const delta=dao?.progress460?mucDiem461(r,dao)-baseScore:r.manh.reduce((s,t)=>s+suc44(t),0)-ket.manh.reduce((s,t)=>s+suc44(t),0)+2*(uy44(r)-uy44(ket));
      const diem=p.diem+delta*(mode===1?1.5:3)+(them.nguon?.manh>=0?10:0);
      if(!best||best.diem<diem) best={m:p.m,r,diem};
      if(++ok>=2) break;
    }
    return best;
  };
  // Tà công đôi khi cần mảnh tương khắc trước khi tự dẫn khí.
  function* capTa(){
    let attempts=0,scans=0;
    const ds=kho.filter(v=>v.cp);
    const coThe=ds.filter(t=>!dung.has(t.id));
    const secondPool=dao?.progress460?kho.filter(t=>!dung.has(t.id)):coThe;
    for(const first of (dao?.progress460?coThe.filter(x=>dsDao(x.it.tag).includes('nghich')).slice(0,8):coThe.slice(0,10))){
      yield;const opts=a.validPlacements(nv,c,first.id,[0,1,2,3]).filter(m=>a.oCuaManh(k,m,first.it)?.some(z=>sat.has(z)));
      for(const m of opts.slice(0,3)){
        if(a.kiemTraDat(nv,c,m))continue;
        km.manh.push(m);
        const o=a.oCuaManh(k,m,first.it);
        const vung=new Set(o.flatMap(z=>ke[z]));
        let result;
        try{
          for(const second of secondPool.filter(x=>!dao?.progress460||dsDao(first.it.he).some(h=>dsDao(x.it.he).some(g=>a.khac?.(h,g)||a.khac?.(g,h)))).slice(0,32)){
            if(first.id===second.id)continue;
            yield;if(++scans>24)return;
            const next=a.validPlacements(nv,c,second.id,[0,1,2,3]).filter(x=>a.oCuaManh(k,x,second.it)?.some(z=>vung.has(z)));
            for(const x of next.slice(0,3)){
              if(a.kiemTraDat(nv,c,x))continue;
              yield;if(++attempts>32)return;
              km.manh.push(x);
              let r;try {r=tinh();}finally{km.manh.pop();}
              if(r.manh.every(t=>t?.thong)&&(!dao?.progress460||diemNghich470(r,dao)===0)){result={m,x,r};break;}
            }
            if(result)break;
          }
        }finally{km.manh.pop();}
        if(result)return result;
      }
    }
  }

  for(let v=0;v<k.vung.length;v++){
    const kin=new Set([k.danDien]), nguon=new Set(sat);
    let soCP=0;
    for(const t of ket.manh){
      if(!t)continue;
      for(const i of t.o)kin.add(i);
      if(t.thong && (t.item.loai==='cong_phap'||tuThong.has(t.item.id))){
        if(t.item.loai==='cong_phap')soCP+=t.o.length;
        for(const i of t.o)for(const j of ke[i])nguon.add(j);
      }
    }
    const trong=new Set(k.vung.map((_,i)=>i).filter(i=>!kin.has(i)&&km.trangThai[i]==='thong'&&k.vung[i]>=0));
    if(!trong.size)break;stepGeom=new Map();
    const chon=(cp,gan=false)=>xem(cp,gan,nguon,kin,trong);
    const gan=[...sat].some(i=>trong.has(i));
    const muonCP=dao?.progress460?soCP<({cultivation:[.8,.92,.68],breakthrough:[.5,.8,.25],combat:[.30,.4,.18]}[dao.goal][mode])*(trong.size+kin.size-1):soCP<(mode===1?.55:mode===2?.27:dao?.ta ? .5 : .4)*(trong.size+kin.size-1);
    let b=gan&&(!dao?.progress460||soCP===0)?(yield* chon(true,true)):null;
    if(dao?.ta && km.manh.length===0&&(!b||dao.progress460&&mode===1)){
      const pair=yield* capTa();
      if(pair&&(!b||!dao?.progress460||mucDiem461(pair.r,dao)>mucDiem461(b.r,dao)*1.15)){
        km.manh.push(pair.m,pair.x);dung.add(pair.m.item);dung.add(pair.x.item);ket=pair.r;continue;
      }
    }
    if(!b&&dao?.progress460&&dao.goal!=='cultivation'){
      const p=yield* chon(true),q=yield* chon(false);b=!p?q:!q?p:p.diem>=q.diem?p:q;
    }
    if(!b&&(!dao?.progress460||dao.goal==='cultivation'))b=(yield* chon(muonCP))||(yield* chon(!muonCP));
    if(!b)break;
    km.manh.push(b.m); dung.add(b.m.item); ket=b.r;yield 'Đã tìm '+new Set(ket.manh.flatMap(t=>t?.o||[])).size+' ô…';
  }
  // Một lần lập bộ có giới hạn; không chạy vòng thay thế toàn lưới.
  if(coBao&&(!dao?.progress460||dao.allow(c.items.get(ma?ITEM_ID:DO_ID))))ket=yield* lapOLe(tt,nv,k,ket,ma,tinh,hs,dao);
  const them=km.manh.slice(dau);
  if(!them.length&&!giu)throw Error('Không tìm được món mới có thể thông mạch. Kiểm tra ô đã mở và đồ trong túi.');
  return {giu,them,cu,ket,k,dau,dauVao:dauMach(goc),rebuild,retained:km.manh.slice(0,dau)};
}

function apMach(tt,p) {
  const a=machCore(tt);
  let xong=false,loi='';
  tt.game.dev(ctx=>{
    const nv=ctx.run.nhanVat;
    if(dauMach(nv)!==p.dauVao){loi='Nhân vật đã thay đổi. Hãy tính lại.';return;}
    // Thử lắp bằng lệnh của game trên bản sao, chỉ ghi khi mọi mảnh đều đạt.
    const tmp={...ctx,content:ctx.content||tt.content,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{})};
    const n=tmp.run.nhanVat;
    ensureBag474(tt,n,p.them.map(m=>m.item),20);
    if(a.banViec && (loi=a.banViec(tmp)))return;
    if((!p.giu||p.rebuild) && p.cu.length) {
      loi=a.goHetManh(tmp); if(loi)return;
    }
    for(const m of p.rebuild?p.retained.concat(p.them):p.them) {
      capManh(n,m);
      loi=a.kiemTraDat(n,tt.content,m)||a.datManh(tmp,{...m});
      if(loi){loi=(tt.content.items.get(m.item)?.ten||m.item)+' · '+loi;return;}
    }
    const r=a.tinhKinhMach(n,tt.content);
    if(r.manh.length!==p.dau+p.them.length || (r.diemNghich||0)>(p.ket.diemNghich||0) || p.ket.manh.some((t,i)=>t?.thong&&!r.manh[i]?.thong)){
      loi='Game không xác nhận thông mạch. Đã giữ nguyên lưới.';return;
    }
    const cfg=n.k455Build460||{},school=phai41(tt,n.path==='ta').find(x=>x.id===(cfg.school||n.k455Phai));
    p.hangDuoi=trangBiDu(tt,tmp,true,dao460(tt,n,n.path==='ta',school,cfg.goal||'combat'));
    // Không thay đối tượng run/meta của game hay các phần không liên quan.
    const changes=[];
    for(const [to,from] of [[ctx.run,tmp.run],[ctx.meta,tmp.meta]]) {
      if(!to)continue;
      for(const key of Object.keys(from)) if(JSON.stringify(to[key])!==JSON.stringify(from[key]))changes.push([to,key,from[key]]);
    }
    for(const [obj,key,value] of changes)obj[key]=value;
    xong=true;
  });
  if(!xong)throw Error(loi||'Game không cho phép lắp đồ lúc này.');
}
function bangMach(el,tt){
  const box=document.createElement('section'), title=document.createElement('strong'), note=document.createElement('p'), out=document.createElement('div');
  title.textContent='Tự động trang bị kinh mạch';
  note.textContent='Thử nhiều bố cục theo đạo và mục tiêu đã chọn, xét combo, huyệt, kinh lộ, tương sinh/khắc và hiệu lực thực tế của game. Ô trống dùng pháp bảo Bất Diệt Nghịch Thiên. Đồng thời điền hàng dưới. Lấp ô trống giữ vị trí đồ hợp lệ, tháo đồ thấp cấp hoặc khắc hệ về túi. Xem trước rồi mới áp dụng. Áp dụng dùng chế độ Dev của game.';
  box.style.cssText='padding:12px;border:1px solid #98845a88;border-radius:8px;margin-bottom:14px;line-height:1.5';
  out.style.cssText='margin:8px 0;max-height:340px;overflow:auto';
  let plan;
  const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
    try{fn();}catch(e){plan=null;ap.disabled=true;out.textContent=e.message||String(e);}
  }});
  const ap=btn('Áp dụng tự trang bị',()=>{
    if(!plan)return;
    apMach(tt,plan);
    out.textContent='Đã lắp '+plan.them.length+' món. '+plan.hangDuoi;
    tt.ui.toast(out.textContent);plan=null;ap.disabled=true;
  });
  ap.disabled=true;
  function thu(giu){
    ap.disabled=true; plan=null;
    const nv=tt.state()?.run?.nhanVat;
    if(!nv)throw Error('Chưa có kiếp đang chơi.');
    const cfg=nv.k455Build460||{},school=phai41(tt,nv.path==='ta').find(s=>s.id===(cfg.school||nv.k455Phai));
    const dao=dao460(tt,nv,nv.path==='ta',school,cfg.goal||'combat');
    dao.ids=new Set([...dao.ids].filter(id=>nv.tuiDo?.[id]>0||nv.kinhMach.manh.some(m=>m.item===id)||tuThong.has(id)));
    const p=lapKeHoach(tt,nv,giu,dao), {ket,k}=p;
    const ids=new Set(ket.manh.map(t=>t?.item.id));
    const bo=giu&&!p.rebuild?[]:p.cu.filter(m=>!ids.has(m.item)).map(m=>tt.content.items.get(m.item)?.ten||m.item);
    out.textContent=(giu?'Lấp ô trống':'Xếp lại')+' · Thông mạch '+ket.manh.filter(t=>t?.thong).length+'/'+ket.manh.length+' · Điểm nghịch '+ket.diemNghich+' · Linh lực '+Number(ket.linhLuc||0).toFixed(1)+' · Ô đã lấp '+new Set(ket.manh.flatMap(t=>t?.o||[])).size+'/'+k.vung.filter((v,i)=>v>=0&&i!==k.danDien&&nv.kinhMach.trangThai[i]==='thong').length;
    const map=document.createElement('div'), ds=document.createElement('div');
    map.style.cssText='display:grid;gap:2px;margin:8px 0;max-width:360px;grid-template-columns:repeat('+k.rong+',1fr)';
    const cells=k.vung.map((v,i)=>{
      const d=document.createElement('div');
      d.style.cssText='font-size:11px;text-align:center;border-radius:3px;line-height:21px;color:white';
      if(i===k.danDien){d.textContent='Đ';d.style.background='#9c6322';}
      else if(v>=0){d.textContent=nv.kinhMach.trangThai[i]==='thong'?(machCore(tt).isAcupoint?.(k,nv.kinhMach,i)?'✦':'·'):'×';d.style.background='#59616b';}
      map.append(d);return d;
    });
    ket.manh.forEach((t,i)=>{
      if(!t)return;
      const cp=t.item.loai==='cong_phap', row=document.createElement('div');
      row.textContent=(i+1)+'. '+t.item.ten+' · '+(!t.thong?'Tắc':cp?'Công pháp':'Trang bị')+' · Hệ số ×'+Number(t.heSo||1).toFixed(2)+' · Kinh lộ ×'+Number(t.kinhLo||1).toFixed(2)+(batDiet44(t.item)?' · Bất Diệt':'');
      ds.append(row);
      for(const j of t.o){cells[j].textContent=String(i+1)+(machCore(tt).isAcupoint?.(k,nv.kinhMach,j)?'✦':'');cells[j].title=t.item.ten;cells[j].style.background=!t.thong?'#9c3737':cp?'#137366':'#425d99';}
    });
    out.append(map,'Đ = đan điền · Xanh lá = công pháp · Xanh dương = trang bị · Đỏ = tắc',ds);
    if(bo.length)out.append('Trả về túi: '+bo.join(', '));
    plan=p;ap.disabled=false;
  }
  const hang=btn('Tự trang bị hàng dưới',()=>{
    if(!tt.state()?.run?.nhanVat)throw Error('Chưa có kiếp đang chơi.');
    let msg;
    tt.game.dev(ctx=>{msg=trangBiDu(tt,ctx,true);});
    out.textContent=msg||'Chưa thay đổi trang bị.';ap.disabled=true;plan=null;
  });
  box.append(title,note,btn('Xem trước xếp lại',()=>thu(false)),btn('Xem trước lấp ô trống',()=>thu(true)),out,ap,hang);
  el.append(box);
}

// Hai đường tu, dùng dữ liệu của kiếp đang chơi. Mọi thay đổi được thử trên bản sao.
const dsDao=x=>Array.isArray(x)?x:x==null?[]:String(x).split('|');
const soDao=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
const diemTran=Number.MAX_SAFE_INTEGER;
function tayTam(n){
  n.chiSo??={};n.chiSo.tam_ma=0;n.karmaDemon=0;n.erodeFrac=0;
}
function phanDao(tt,ta,n,school=null) {
  const c=tt.content,g=tt.core['combat/evilGear'],i=tt.core.index;
  if(!g?.isEvilGear || !i?.natalCandidates)throw Error('Cần API combat/evilGear và index của game.');
  const he=n.linhCan?.he||[],tc=c.theChat?.get(n.theChat), chi=n.chiSo||{};
  const phai=school?.id.split('.').pop(),score=t=>hop41(t,school);
  const tu=boDau([tc?.ten,n.theChat,tc?.mo_ta,JSON.stringify(tc?.dac_tinh||{}),n.mainIntent,n.kieuTuSi].join(' ')).replace(/_/g,' ');
  const bo=new Set(tu.split(/[^a-z]+/));
  const thienThe=soDao(chi.can_cot)>soDao(chi.than_thuc);
  function hop(it){
    const hs=dsDao(it.he), loai=dsDao(it.tag).concat(dsDao(it.vu_khi));
    let s=hs.includes(he[0])?36:hs.some(x=>he.includes(x))?22:hs.includes('vo_sac')?5:0;
    if(loai.some(x=>bo.has(x)&&['kiem','dao','the','trong','quyen','thu','am','thien','doc','loi','hoa','bang'].includes(x)))s+=20;
    if(loai.includes(n.chosenIntent)||loai.includes(n.mainIntent))s+=10;
    if(thienThe && loai.some(x=>['the','trong','quyen'].includes(x)))s+=9;
    if(!thienThe && it.chieu?.uy)s+=4;
    if(it.bi_dong?.chi_so?.can_cot && thienThe)s+=5;
    if(ta && dsDao(it.tag).includes('ma'))s+=6;
    if(ta&&school&&g.isEvilGear(it))s+=35;
    if(!ta && g.isRighteousGear?.(it))s+=6;
    return s+score(it)*260+Math.min(8,Math.log2(1+Math.max(0,soDao(it.chieu?.uy))));
  }
  const match=it=>ta?!g.isRighteousGear?.(it)&&(g.isEvilGear(it)||(['am_sat','am_phap'].includes(phai)&&score(it)>0)):!g.isEvilGear(it);
  const all=[...c.items.values()].filter(it=>['cong_phap','phap_khi'].includes(it.loai)&&!baoCu44(it.id)&&it.id!==GIAP_ID&&match(it));
  const ids=new Set(all.map(it=>it.id));ids.add(ta?ITEM_ID:DO_ID);for(const t of baoVat)if(t.ta===ta&&c.items.has(t.id))ids.add(t.id);
  const natal=natalList470(tt,n,{school,ids,ta,goal:'combat'});
  // Some doctrines have no native legal natal weapon; the rest of the build can still proceed.
  const lua=[...c.items.values()].filter(it=>it.loai==='di_hoa')
    .sort((a,b)=>b.pham_cap-a.pham_cap||hop(b)-hop(a))[0];
  if(!lua)throw Error('Thiếu danh mục dị hỏa.');
  const pet={};
  for(const kind of ['linh_thu','trung']){
    const pool=i.findFamiliarTemplates(c,kind,'',c.enemies.size+1);
    const diem=e=>{
      const heSo=e.he_so_suc||{};
      const sat=dsDao(e.chieu).map(id=>c.chieuDich?.get(id)).filter(Boolean).map(ch=>
        soDao(ch.uy)*(ch.scope==='all'?1.5:1)/(1+0.15*soDao(ch.hoi))+20*soDao(ch.controlChance)).sort((x,y)=>y-x).slice(0,4);
      return soDao(e.canh_gioi)*16+soDao(e.tieu_canh_gioi)*2+(e.muc==='boss'?18:e.muc==='elite'?8:0)+
        10*(soDao(heSo.sat_thuong,1)+soDao(heSo.khi_huyet,1))+hop(e)*0.45+8*soDao(e.ngu_linh?.do_kho)+
        dsDao(e.dac_tinh).length*2+sat.reduce((s,v)=>s+Math.log2(1+Math.max(0,v))*2,0)+
        (ta&&dsDao(e.he).includes('am')?8:0)+(e.ky_trung?6:0);
    };
    const seen=new Set();
    const scored=new Map(pool.map(e=>[e,diem(e)]));
    pet[kind]=pool.slice().sort((a,b)=>scored.get(b)-scored.get(a)).filter(e=>{
      const line=kind==='trung'?(tt.core['familiar/index']?.swarmLineKey?.(c,{template:e.id})||e.dong||e.id):e.id;
      if(seen.has(line))return false;seen.add(line);return true;
    }).slice(0,kind==='trung'?Math.max(1,soDao(tt.core['balance/familiar']?.FAMILIAR_FIELD_MAX,6)-1):1);
    if(!pet[kind].length)throw Error('Không có khuôn '+kind);
  }
  return {school,phai,score,ta,ids,all,natal,lua,pet,hop,cp:all.filter(it=>it.loai==='cong_phap').length};
}

function banMenhDao(tt,ctx,p,log){
  const n=ctx.run.nhanVat, i=tt.core.index, b=tt.core['balance/natal']||{},a=tt.core['character/natal']||{};
  const old=n.natal?.item;
  let it;
  for(const m of p.natal){
    if(n.natal?.item===m.id || (!i.setNatalItem(ctx,m.id)&&n.natal?.item===m.id)){it=m;break;}
  }
  if(!it||!n.natal){log.push('Không có bản mệnh đúng đạo được game cho phép; giữ bản mệnh cũ.');it=old?tt.content.items.get(old):undefined;}
  if(it&&n.natal)log.push('Bản mệnh '+it.ten+' · nâng tế luyện riêng.');
  log.push(doiLua473(tt,ctx,p.school,p.ta,true));
  return it;
}

function nguLinhDao(tt,ctx,p,log,only=false){
  const n=ctx.run.nhanVat,i=tt.core.index,b=tt.core['balance/familiar']||{}, s=tt.core['familiar/slots'],a=tt.core['familiar/index']||{};
  n.familiars??=[]; n.familiarBagLevel=Math.max(n.familiarBagLevel||0,b.FAMILIAR_BAG_UPGRADES?.length||0);
  n.ritualLevel=Math.max(n.ritualLevel||0,b.RITUAL_UPGRADES?.length||0);
  if(!only)i.setOpenSlots(ctx,true);
  const pool=only?kho42(tt):kho473(tt),fam=phaiHoSo471[p.phai]?.fam;
  if(!only&&fam&&fam!=='trung')try{
    const extra=i.findFamiliarTemplates(tt.content,fam,'',tt.content.enemies.size+1).map(e=>({kind:fam,e}));
    for(const t of extra)if(!pool.some(x=>x.kind===t.kind&&x.e.id===t.e.id))pool.push(t);
  }catch(e){log.push('Chưa có danh mục ngự linh đúng đạo: '+fam);}
  const ranked=doiThu42(tt,n,pool),field=Math.max(1,Number(b.FAMILIAR_FIELD_MAX)||6);
  const seenLines=new Set(),chosen=[];
  if(!only){
    const take=t=>{if(!t||chosen.includes(t)||chosen.length>=field)return;
      if(t.kind==='linh_thu'&&chosen.some(q=>q.kind==='linh_thu'))return;
      if(t.kind==='trung'){const line=a.swarmLineKey?.(tt.content,{template:t.e.id,kind:t.kind})||t.e.dong||t.e.id;if(seenLines.has(line))return;seenLines.add(line);}
      chosen.push(t);
    };
    take(ranked.find(t=>t.kind==='linh_thu'));
    if(field>1)take(ranked.find(t=>t.kind==='trung'));
    if(fam&&fam!=='linh_thu'&&fam!=='trung')for(const t of ranked.filter(t=>t.kind===fam))take(t);
    for(const t of ranked.filter(t=>t.kind==='trung'))take(t);
    for(const t of ranked)take(t);
  }
  const targets=only?ranked:chosen,priorIds=new Set(n.familiars.map(f=>f.id));
  if(!pool.some(t=>t.kind==='trung')||!pool.some(t=>t.kind==='linh_thu'))throw Error('Thiếu danh mục ngự linh.');
  n.k455Bag=Math.max(n.k455Bag||0,n.familiars.length+targets.filter(t=>!n.familiars.some(f=>f.template===t.e.id&&f.kind===t.kind)).length+10);
  const apt=b.APTITUDE_MAX||6;
  const doi=[], skip=[];
  for(const {kind,e} of targets){
    let f=n.familiars.find(q=>q.kind===kind&&q.template===e.id);
    if(!f){
      const create=tt.core['familiar/familiar']?.createFamiliar||i.createDevFamiliar;
      try{f=create(ctx,{template:e.id,kind,realm:n.canhGioi,stage:3,aptitude:apt,uncapped:true,equip:false});}catch(e1){skip.push(e.ten+' ('+String(e1.message||e1)+')');continue;}
      f=n.familiars.find(v=>v.template===e.id&&v.kind===kind);
      if(!f){skip.push(e.ten+' (game từ chối tạo)');continue;}
    }
    doi.push(f);
  }
  const plan=famPlan476(tt,n,p.school);
  for(const f of (only?n.familiars:doi))if(FAM473.includes(f.kind)&&tt.content.enemies.has(f.template))maxFam473(tt,ctx,f,p.ta,plan);
  if(only)return;
  log.push('Đã nâng tối đa '+doi.length+' ngự linh thuộc '+new Set(doi.map(f=>f.kind)).size+' loại.');
  if(!doi.some(f=>f.kind==='linh_thu')||!doi.some(f=>f.kind==='trung'))throw Error('Túi ngự linh thiếu chỗ. Hãy dọn ô rồi thử lại.');
  n.petSlot=null;n.familiarSlots=[];
  const ok=[];
  const max=b.FAMILIAR_FIELD_MAX||6;
  const pet=doi.filter(f=>f.kind==='linh_thu'),bugs=doi.filter(f=>f.kind==='trung');
  const favorite=fam?doi.filter(f=>f.kind===fam&&f.kind!=='linh_thu'):[];
  for(const f of [...new Set([...pet,...favorite,...bugs,...doi])]){
    if(f.kind==='linh_thu'&&n.petSlot)continue;
    if(ok.length>=max)break;
    const err=s.equipFamiliar(ctx,f);
    if(!err)ok.push(tt.content.enemies.get(f.template).ten);
    else skip.push(tt.content.enemies.get(f.template).ten+' ('+err+')');
  }
  if(!ok.length)throw Error('Không thể xếp đội ngự linh. '+skip.join(', '));
  const deployed=new Set([n.petSlot,...(n.familiarSlots||[])].filter(Boolean));
  n.familiars=n.familiars.filter(f=>priorIds.has(f.id)||deployed.has(f.id));
  log.push('Ra trận: '+(ok.join(', ')||'Chưa có con phù hợp'));
  if(skip.length)log.push('Chưa xếp được: '+skip.join(', '));
}

const PILL_Q480=99;
function pillIds480(tt){return [...tt.content.items.values()].filter(t=>t?.loai==='dan_duoc'&&rankMon(tt,t.pham_cap)>=rankMon(tt,7)).map(t=>t.id);}
function mastery480(n,ids,years){
 const km=n.kinhMach;km.mastery??={};km.wornYears??={};const known=new Set(km.daLinhNgo||[]);
 for(const id of ids){known.add(id);km.mastery[id]=1;km.wornYears[id]=Math.max(km.wornYears[id]||0,years);}
 km.daLinhNgo=[...known];
}
function onlyWorn480(n,old,pills){
 const keep=new Set([...demDo473(n).keys(),n.natal?.item,...pills]);
 for(const id of Object.keys(n.tuiDo||{}))if(!keep.has(id)&&n.tuiDo[id]>(old.tuiDo?.[id]||0)){
   if(old.tuiDo?.[id]>0)n.tuiDo[id]=old.tuiDo[id];else delete n.tuiDo[id];
 }
 if(Array.isArray(n.xepTui))n.xepTui=n.xepTui.map(id=>id&&!n.tuiDo[id]&&!keep.has(id)?null:id);
}
// 4.9.0: explicit removal of existing unused equipment, in one transaction.
// Definitions from older builds do not carry ownership provenance: never silently
// delete spare equipment; require an explicit confirmation in the UI.
const LOAI_DU481=new Set(['cong_phap','phap_khi','dung_cu','tru_vat','phuong_tien','di_hoa']);
function protectedGear481(ctx){
 const n=ctx.run.nhanVat;
 return new Set([
   ...demDo473(n).keys(),n.natal?.item,n.fire?.id,...Object.values(n.trangBi||{}),
   ...(n.lockedItems||[]),...(ctx.meta?.vatTheoKiep||[]),...(n.k455KeThua473||[]),
   ...(n.kinhMach?.loadouts||[]).flatMap(l=>(l.pieces||[]).map(m=>m.item)),
   ...(n.familiars||[]).flatMap(f=>f.studied||[]),
   ...Object.keys(n.choCat||{}).filter(id=>n.choCat[id]>0)
 ].filter(Boolean));
}
function spareGear481(tt,ctx){
 const n=ctx?.run?.nhanVat;if(!n?.kinhMach)throw Error('Chưa có nhân vật.');
 const keep=protectedGear481(ctx),a=[];
 for(const [id,count] of Object.entries(n.tuiDo||{})){
   const it=tt.content.items.get(id);
   if(keep.has(id)||!Number.isSafeInteger(count)||count<=0||!LOAI_DU481.has(it?.loai))continue;
   a.push({id,count});
 }
 return a.sort((x,y)=>x.id.localeCompare(y.id));
}
function sweepGear481(tt,ctx){
 const n=ctx.run.nhanVat,c=tt.content;
 if(ctx.run.tran||ctx.run.active||ctx.run.realmTrip||ctx.run.ketThuc)throw Error('Kết thúc trận, sự kiện hoặc bí cảnh trước khi dọn.');
 const candidates=spareGear481(tt,ctx),ids=new Set(candidates.map(x=>x.id));
 // Register eligible relics before removing the inventory copy. Never discard
 // objects referenced by current/alternate builds, lock or carry selection.
 for(const id of ids)ghiBao473(tt,ctx,id);
 for(const id of ids)delete n.tuiDo[id];
 if(Array.isArray(n.xepTui))n.xepTui=[...new Set(n.xepTui.filter(id=>id&&n.tuiDo[id]>0&&!ids.has(id)))];
 let compact='';try{compact=compactBag474(tt,ctx);}catch(e){compact='Giữ sức chứa cũ: '+(e.message||String(e));}
 const count=candidates.reduce((sum,x)=>sum+x.count,0);
 return 'Dọn '+candidates.length+' loại ('+count+' món) không dùng · '+compact;
}
function confirmSweep481(){
 return window.confirm('Dọn sau khi lắp bộ mới: XÓA mọi công pháp/pháp khí, dụng cụ, trữ vật, phương tiện và dị hỏa không dùng, kể cả đồ tự kiếm. Giữ đồ đang lắp, đã khóa, đã chọn kế thừa và bộ lưu khác; không đụng đan/vật liệu. Không hoàn tác được; hãy sao lưu. OK để dọn, Hủy để giữ đồ dư.');
}
function sweepNow481(tt){
 if(capBusy474.has(tt))throw Error('Đang tính bộ trang bị. Chờ xong rồi dọn.');
 const state=tt.state(),r=state?.run;
 if(!state?.meta)throw Error('Chưa đọc được dữ liệu kế thừa; không dọn để tránh mất đồ.');
 if(!r?.nhanVat||r.tran||r.active||r.realmTrip||r.ketThuc)throw Error('Kết thúc trận, sự kiện hoặc bí cảnh trước khi dọn.');
 const before=spareGear481(tt,{run:r,meta:state.meta||{}}),count=before.reduce((sum,x)=>sum+x.count,0);
 const stamp=stamp474(r);
 if(!window.confirm('Xóa '+before.length+' loại trang bị dư ('+count+' món), kể cả đồ tự kiếm chưa khóa. Giữ đồ đang lắp, đồ khóa, kế thừa, bộ lưu khác và toàn bộ đan/vật liệu. Đồng thời thu gọn ô túi trống. Không hoàn tác được; sao lưu trước. Tiếp tục?'))return 'Đã hủy dọn túi.';
 let msg,err,done=false;
 tt.game.dev(ctx=>{try{
   if(stamp474(ctx.run)!==stamp||JSON.stringify(spareGear481(tt,ctx))!==JSON.stringify(before))throw Error('Túi hoặc đồ được bảo vệ vừa thay đổi; chưa dọn.');
   msg=giaoDich473(tt,ctx,tmp=>sweepGear481(tt,tmp));done=true;
 }catch(e){err=e;}});
 if(!done)throw err||Error('Game chưa thực hiện dọn túi.');
 const after=tt.state()?.run?.nhanVat;
 if(!after||before.some(x=>(after.tuiDo?.[x.id]||0)>0))throw Error('Game chưa xác nhận dọn xong; kiểm tra lại túi.');
 return msg;
}
function taoDao(tt,ctx,p,log){return chayHet474(taoDaoSteps480(tt,ctx,p,log));}
function* taoDaoSteps480(tt,ctx,p,log){
  const c=tt.content, i=tt.core.index, a=machCore(tt), n=ctx.run.nhanVat, ta=p.ta;
  if(!n?.kinhMach?.manh)throw Error('Chưa có nhân vật.');
  const err=a.banViec?.(ctx);if(err)throw Error(err);
  const R=tt.core['balance/combat']?.REALM_MAX||5;
  const cap=tt.core['kernel/realms']?.tuViCan?.(R,3)??i.tuViCan(R,3);
  if(!Number.isFinite(cap)||cap<=0)throw Error('Game chưa cung cấp trần tu vi.');
  ensureBag474(tt,n,[],24);
  const oldGear473=saoMach(n);
  if(n.kinhMach.manh.length){const why=a.goHetManh(ctx);if(why)throw Error(why);}
  const repaired=khoiPhuc45(n),from=tienDo45(n);
  i.setRealm(ctx,R,3);
  n.phamChat??={};for(let r=2;r<=R;r++)n.phamChat[r]='hoan_my';
  i.setGrade(ctx,'hoan_my');
  Object.assign(n,{canhGioi:R,tieuCanhGioi:3,peakCleared:true,peakStage:3,tuVi:cap,binhCanh:0,
    path:ta?'ta':'chinh',pathShift:0,thuongThe:0,lichLuyen:1});
  delete n.obstacle;
  // Resource and lifespan bonuses remain separate from realm progression.
  n.chiSo??={};tayTam(n);
  tangCanh45(n,from);
  if(repaired)log.push('Đã khôi phục '+repaired+' chỉ số lỗi từ mod cũ.');
  const km=n.kinhMach;
  a.syncGridShape?.(n,c);
  const k=a.khuonCua(c,n);
  km.trangThai=k.vung.map((v,j)=>v>=0&&v<=R?'thong':(km.trangThai[j]||'an'));
  if(coThe45(n))capMach45(tt,n,R);
  n.tuiDo??={};n.trangBi??={};
  // Progression and professions are native; do not add the item catalogue.
  log.push(max4(tt,ctx,false));
  const bm=banMenhDao(tt,ctx,p,log);
  yield 'Đang chọn bộ trang bị…';
  n.intentPoints??={};
  const top=Math.max(0,...(tt.core['balance/intent']?.INTENT_TIER_POINTS||[]))||1500;
  n.k455SpecialRealm473=R;n.k455Phai=p.school?.id||'';n.k455Build460={...n.k455Build460,side:ta?'ta':'chinh',school:n.k455Phai,goal:n.k455Build460?.goal||'combat',lastRealm:n.canhGioi};
  const intent=phaiHoSo471[p.phai]?.intent||dsDao(p.school?.loc?.he)[0]||(ta?'sat':'tu_bi');
  for(const key of ['kim','moc','thuy','hoa','tho','phong','loi','am','bang','kiem','the','dao','trong','am_khi','ngu',intent])
    n.intentPoints[key]=Math.max(n.intentPoints[key]||0,top);
  n.mainIntent=n.chosenIntent=intent;
  n.kieuTuSi=({the:'the_tu',phat:'tang',kiem:'kiem',ngu_thu:'ngu_thu',khoi_loi:'khoi_loi',thi:'thi_hon',quy:'thi_hon',nho:'nho'})[p.phai]||(ta?'ma':dsDao(bm?.vu_khi).includes('kiem')?'kiem':'phap');
  if(p.school)log.push(p.school.ten+' · Bản mệnh '+(bm?.ten||'chưa có')+(bm&&!p.score(bm)?' (giữ cũ)':''));
  if(ta)n.chiSo.tam_ma=Math.min(diemTran,Math.max(0,Math.floor(tt.core['character/path'].controlCap(n,c))));
  const d470=dao460(tt,n,ta,p.school,n.k455Build460?.goal||'combat');
  const work470=saoMach(n);for(const id of d470.ids)work470.tuiDo[id]=Math.max(work470.tuiDo[id]||0,1);
  const years=a.PERFECT_MASTERY_YEARS||500;
  // All candidates exist only in the simulation, never in the live inventory.
  mastery480(work470,d470.ids,years);
  const plan=yield* lapKeHoachSteps474(tt,work470,false,d470);
  const pills=pillIds480(tt);
  ensureBag474(tt,n,[...plan.them.map(m=>m.item),...pills],24);
  mastery480(n,plan.them.map(m=>m.item),years);
  for(const m of plan.them){
    n.tuiDo[m.item]=Math.max(n.tuiDo[m.item]||0,1+n.kinhMach.manh.filter(x=>x.item===m.item).length);
    const why=a.kiemTraDat(n,c,m)||a.datManh(ctx,{...m});
    if(why)throw Error((c.items.get(m.item)?.ten||m.item)+' · '+why);
    yield 'Đang lắp trang bị…';
  }
  const r=a.tinhKinhMach(n,c);
  if(!r.manh.length||r.manh.some(t=>!t?.thong))throw Error('Không xác nhận được đường dẫn khí, đã giữ nguyên kiếp.');
  const path=tt.core['character/path'];
  n.path=ta?'ta':'chinh';n.pathShift=0;
  if(ta){
    const max=path.controlCap(n,c,r);
    if(!Number.isFinite(max)||max<=0)throw Error('Không xác định được trần ma niệm.');
    n.chiSo.tam_ma=Math.min(diemTran,Math.floor(max));
  }else tayTam(n);
  if(p.school){
   const matched=r.manh.filter(t=>t&&p.score(t.item)&&!tuThong.has(t.item.id));
   log.push(matched.length?'Món đúng phái · '+matched.map(t=>t.item.ten).join(', '):'Không lắp được món đúng phái từ Thần phẩm. Đã dùng món bổ trợ hợp hệ và pháp bảo một ô.');
  }
  log.push('Thông mạch '+r.manh.length+'/'+r.manh.length+' · Điểm nghịch '+r.diemNghich+' · '+(ta?'Ma niệm ':'Tâm ma ')+n.chiSo.tam_ma.toLocaleString('vi-VN'));
  if(path.gridPathInfo?.(r)?.path && path.gridPathInfo(r).path!==n.path)log.push('Lưới chưa đủ tỷ lệ ô theo đường tu. Kiểm tra lại trước khi bế quan.');
  log.push(trangBiDu(tt,ctx,true,d470));
  for(const id of pills){n.tuiDo[id]=Math.max(n.tuiDo[id]||0,PILL_Q480);ghiBao473(tt,ctx,id);}
  yield 'Đang chọn ngự linh ra trận…';
  try{
    const famDraft={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{})},famLog=[];
    nguLinhDao(tt,famDraft,p,famLog);
    // Preserve the current character reference for the remainder of this transaction.
    const draftNv=famDraft.run.nhanVat;famDraft.run.nhanVat=n;
    commit473(ctx,famDraft);Object.assign(n,draftNv);log.push(...famLog);
  }catch(e){log.push('Giữ ngự linh cũ: '+(e.message||String(e)));}
  onlyWorn480(n,oldGear473,pills);
  log.push('Đã thay '+donDo473(tt,ctx,oldGear473)+' món cũ.');
  if(p.clean481)log.push(sweepGear481(tt,ctx));
  log.push('Chỉ cấp đồ đang đeo và '+pills.length+' loại đan từ Thần phẩm (tới '+PILL_Q480+' mỗi loại). Không nhận cả kho.');
  n.tuVi=cap;
}

async function doiDao(tt,p,progress=()=>{}){
 const log=[],live=tt.state()?.run;
 if(capBusy474.has(tt))throw Error('Đang tính bộ trang bị. Đợi một chút.');
 if(!live?.nhanVat||live.tran||live.active||live.ketThuc)throw Error('Kết thúc trận hoặc sự kiện trước.');
 if(p.key!==dauMach(live.nhanVat)||live.seed!==p.seed||live.kiep!==p.kiep)throw Error('Kiếp đã thay đổi, chọn lại nhánh.');
 capBusy474.add(tt);capMode479.set(tt,'manual');
 try{
   const beforeRun=JSON.stringify(live),beforeMeta=JSON.stringify(tt.state()?.meta),stamp=stamp474(live);
   const guard=()=>{const state=tt.state(),r=state?.run;return !!r&&r.seed===p.seed&&r.kiep===p.kiep&&!r.tran&&!r.active&&!r.ketThuc&&r.nhanVat?.canhGioi===live.nhanVat.canhGioi;};
   const read=tt.game.readCtx?.({live:true});
   let done=false,err;
   if(read?.run?.nhanVat){
     const base={run:saoMach(read.run),meta:saoMach(read.meta||{})};
     const tmp={...read,content:tt.content};
     progress('Đang chuẩn bị Viên Mãn…');await new Promise(r=>setTimeout(r,0));
     // readCtx is a sandboxed snapshot in the game's public API.
     await chayLat474(taoDaoSteps480(tt,tmp,p,log),guard,progress);
     progress('Đang xác nhận và lưu bộ mới…');await new Promise(r=>setTimeout(r,0));
     tt.game.dev(ctx=>{
       try{
         if(!guard()||JSON.stringify(tt.state()?.run)!==beforeRun||JSON.stringify(tt.state()?.meta)!==beforeMeta||stamp474(ctx.run)!==stamp)throw Error('Nhân vật đã thay đổi; chọn lại nhánh.');
         const diff={run:{},meta:{}};
         for(const field of ['run','meta'])for(const key of Object.keys(tmp[field]||{}))if(JSON.stringify(base[field]?.[key])!==JSON.stringify(tmp[field][key]))diff[field][key]=tmp[field][key];
         commit473(ctx,diff);done=true;
       }catch(e){err=e;}
     });
   }else{
     // Older game APIs: still grant a small set, atomically, even without readCtx.
     tt.game.dev(ctx=>{try{
       if(stamp474(ctx.run)!==stamp)throw Error('Nhân vật đã thay đổi; chọn lại nhánh.');
       const tmp={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{}),content:tt.content};
       taoDao(tt,tmp,p,log);commit473(ctx,tmp);done=true;
     }catch(e){err=e;}});
   }
   if(!done)throw err||Error('Game chưa cho phép thay đổi nhân vật.');
   const after=tt.state()?.run?.nhanVat;
   if(after?.canhGioi!==(tt.core['balance/combat']?.REALM_MAX||5)||!after.kinhMach?.manh?.length)throw Error('Game chưa ghi nhận Viên Mãn. Kiểm tra lại.');
   return log;
 }finally{capBusy474.delete(tt);capMode479.delete(tt);}
}

// Mỗi thẻ chỉ giữ id của chính NPC mà game cung cấp, không dò theo tên.
const nguoiTrongKiep=(run,id)=>run?.npc && Object.prototype.hasOwnProperty.call(run.npc,id)?run.npc[id]:undefined;
const khoaNguoi=(run,id)=>{
  const n=nguoiTrongKiep(run,id);
  return n && JSON.stringify([run.seed,run.kiep,id,n.goc,n.namSinh]);
};
function theTruyenCong(el,tt,id){
  const make=t=>document.createElement(t);
  const run=tt.state()?.run, key=khoaNguoi(run,id);
  if(!key || !nguoiTrongKiep(run,id)?.song){
    el.textContent='Chỉ hỗ trợ NPC còn sống trong kiếp hiện tại.';return;
  }
  const api=tt.core?.index||{}, realms=tt.core?.['kernel/realms']||{};
  const max=tt.core?.['balance/social']?.AFFINITY_MAX??100;
  const top=tt.core?.['balance/combat']?.REALM_MAX??5;
  const ten=(r,s)=>(realms.tenCanhGioi||api.tenCanhGioi)?.(r,s)||('Cảnh giới '+r+' · tầng '+s);
  const tuVi=(r,s)=>(realms.tuViCan||api.tuViCan)?.(r,s);
  const box=make('div'), info=make('div'), mode=make('select'), note=make('small');
  box.style.cssText='display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 0;line-height:1.5';
  info.style.cssText=note.style.cssText='flex-basis:100%;overflow-wrap:anywhere';
  mode.style.cssText='max-width:100%;min-width:0;padding:6px;border-radius:5px';
  mode.title='Mức truyền công';
  for(const [value,text] of [['max','Tối đa · '+ten(top,3)],['next','Tăng 1 tiểu cảnh giới'],['fill','Đầy tu vi tầng hiện tại']]){
    const o=make('option');o.value=value;o.textContent=text;mode.append(o);
  }
  mode.value='max';
  let alive=true;
  const get=r=>alive && khoaNguoi(r,id)===key && nguoiTrongKiep(r,id)?.song ? nguoiTrongKiep(r,id):null;
  function target(n){
    let r=n.canhGioi,s=n.tieuCanhGioi;
    if(mode.value==='max'&&r<=top){r=top;s=3;}
    else if(mode.value==='next'&&r<=top){
      if((r===0||s>=3)&&r<top){r++;s=0;}
      else if(r>0&&s<3)s++;
    }
    return {r,s,cap:tuVi(r,s)};
  }
  function draw(){
    if(!alive)return;
    const n=get(tt.state()?.run);
    if(!n){info.textContent='NPC đã thay đổi. Mở lại thẻ nhân vật.';aff.disabled=give.disabled=mode.disabled=true;note.textContent='';return;}
    const {r,s,cap}=target(n);
    info.textContent=n.ten+' · Hảo cảm '+n.haoCam+'/'+max+' · '+ten(n.canhGioi,n.tieuCanhGioi)+' · Tu vi '+Number(n.tuVi||0).toLocaleString('vi-VN');
    aff.disabled=n.haoCam>=max;
    const ok=Number.isFinite(cap)&&cap>0;
    give.disabled=!ok||(r===n.canhGioi&&s===n.tieuCanhGioi&&n.tuVi>=cap);
    note.textContent=ok?'Truyền đến '+ten(r,s)+' · '+cap.toLocaleString('vi-VN')+' tu vi. Không trừ tu vi người chơi. Dùng chế độ Dev.':'Không xác định được trần tu vi của NPC.';
  }
  function act(favor){
    try{
      const n=get(tt.state()?.run);
      if(!n)throw Error('Hãy mở lại thẻ NPC.');
      if(favor&&n.haoCam>=max)return;
      const name=n.ten;
      let done=false,reply='';
      tt.game.dev(ctx=>{
        const x=get(ctx.run);
        if(!x)return;
        if(favor){
          if(typeof api.setAffinity==='function')api.setAffinity(ctx,id,max);
          else x.haoCam=max;
        }else{
          const {r,s,cap}=target(x);
          if(!Number.isFinite(cap)||cap<=0)return;
          const doi=x.canhGioi!==r||x.tieuCanhGioi!==s;
          if(doi){
            if(!api.setNpcRealm)throw Error('Bản game thiếu setNpcRealm.');
            api.setNpcRealm(ctx,id,r,s);
          }
          const npc=get(ctx.run);
          if(!npc||npc.canhGioi!==r||npc.tieuCanhGioi!==s)return;
          npc.tuVi=Math.max(cap,npc.tuVi||0);
          reply=camOn(tt,ctx,id,'truyền công');
        }
        done=true;
      });
      const after=nguoiTrongKiep(tt.state()?.run,id);
      if(!done||!after||(favor?after.haoCam<max:after.tuVi<tuVi(after.canhGioi,after.tieuCanhGioi)))throw Error('Chưa xác nhận thay đổi. Kiểm tra lại thẻ NPC.');
      tt.ui.toast(reply||name+' · '+(favor?'Hảo cảm '+after.haoCam:ten(after.canhGioi,after.tieuCanhGioi)+' · '+after.tuVi.toLocaleString('vi-VN')+' tu vi'));
    }catch(e){tt.ui.toast(e.message||String(e));}
    draw();
  }
  const aff=tt.ui.kit.button({text:'Tối đa hảo cảm',onClick:()=>act(true)});
  const give=tt.ui.kit.button({text:'Truyền công',kind:'primary',onClick:()=>act(false)});
  mode.onchange=draw;
  box.append(info,aff,mode,give,note);el.append(box);draw();
  const update=themTheNPC(box,tt,id,get);
  const gia=themGiaDinh(box,tt,id,get);
  const off=tt.subscribe?.(()=>{draw();update();gia();});
  return ()=>{alive=false;if(typeof off==='function')off();};
}

function timNguoiDao(el,tt){
  const wrap=document.createElement('details'),summary=document.createElement('summary'),q=document.createElement('input'),pick=document.createElement('select'),body=document.createElement('div');
  summary.textContent='NPC · Linh căn, truyền công và quan hệ';
  wrap.style.cssText='padding:10px 0;margin-bottom:8px';
  q.placeholder='Tìm tên NPC còn sống…';q.type='search';
  q.style.cssText=pick.style.cssText='width:100%;box-sizing:border-box;padding:7px;margin-top:6px';
  let stop;
  function select(){
    stop?.();stop=null;body.textContent='';
    if(pick.value)stop=theTruyenCong(body,tt,pick.value);
  }
  function list(){
    const run=tt.state()?.run;pick.textContent='';
    const add=(v,text)=>{const o=document.createElement('option');o.value=v;o.textContent=text;pick.append(o);};
    add('','Chọn NPC còn sống');
    for(const [id,n] of Object.entries(run?.npc||{}).filter(([,n])=>n?.song&&boDau(n.ten).includes(boDau(q.value||''))).sort((a,b)=>a[1].ten.localeCompare(b[1].ten,'vi'))){
      add(id,n.ten+' · '+(n.danhPhan||'Hảo cảm '+n.haoCam)+' · '+id);
    }

  pick.value='';select();
  }
  q.oninput=list;pick.onchange=select;
  wrap.ontoggle=()=>{if(wrap.open)list();else{stop?.();stop=null;}};
  wrap.append(summary,q,pick,body);el.append(wrap);
  return ()=>{stop?.();stop=null;};
}

function bangDao(el,tt,resources=null){
  const make=t=>document.createElement(t),box=make('section'),title=make('strong'),note=make('p'),out=make('div');
  title.textContent='Chọn đường tu · 4.9.0';
  box.style.cssText='border:1px solid #a68b56;border-radius:10px;padding:12px;margin-bottom:14px;line-height:1.55';
  note.textContent='Chọn đường tu và phái. Viên Mãn chỉ cấp đồ được lắp, đan từ Thần phẩm (99 mỗi loại) và đội ngự linh ra trận; không nhận cả kho. Sao lưu trước.';
  out.style.cssText='margin:10px 0;white-space:pre-line;overflow-wrap:anywhere';
  let plan,busy=false;
  const clean=make('input'),cleanLabel=make('label');clean.type='checkbox';clean.checked=true;
  cleanLabel.append(clean,' Dọn trang bị không dùng sau khi lắp (có xác nhận)');
  const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
    if(busy)return;try{fn();}catch(e){plan=null;ap.disabled=true;out.textContent='Chưa áp dụng · '+(e.message||e);}
  }});
  const ap=btn('Áp dụng nhánh đã chọn',()=>{
    if(!plan||busy)return;
    const chosen={...plan,clean481:clean.checked&&confirmSweep481()};busy=true;ap.disabled=true;select.disabled=true;clean.disabled=true;plan=null;
    doiDao(tt,chosen,msg=>{out.textContent=msg||'Đang tối ưu trang bị…';}).then(lines=>{
      out.textContent=(chosen.ta?'Ma Đạo':'Chính Đạo')+' · Đã áp dụng\n'+lines.join('\n');
      tt.ui.toast('Đã áp dụng Viên Mãn.');
    },e=>{out.textContent='Chưa áp dụng · '+(e.message||e);tt.ui.toast(out.textContent);}).finally(()=>{busy=false;select.disabled=false;clean.disabled=false;});
  });
  ap.disabled=true;
  const select=make('select');
  select.style.cssText='display:block;padding:7px;margin:8px 0;width:100%;max-width:360px';
  select.title='Chọn phái tu luyện';select.disabled=true;
  let side,schools=[];
  const chon=ta=>{
    if(ta!==side){
      side=ta;schools=phai41(tt,ta);select.textContent='';
      for(const t of [{id:'',ten:'Tự chọn theo thiên phú'},...schools]){
        const o=make('option');o.value=t.id;o.textContent=t.ten;select.append(o);
      }
      select.disabled=false;select.value='';
    }
    const run=tt.state()?.run,n=run?.nhanVat;
    if(!n)throw Error('Chưa có kiếp đang chơi.');
    const school=schools.find(s=>s.id===select.value);
    const p=phanDao(tt,ta,n,school);
    const focus=p.all.filter(t=>p.score(t)&&than42(tt,t)&&hopHe42(tt.core['character/kinh_mach']||{},he42(n,school),t)>=0).sort((a,b)=>p.score(b)-p.score(a)||b.pham_cap-a.pham_cap||p.hop(b)-p.hop(a));
    p.key=dauMach(n);p.kiep=run.kiep;p.seed=run.seed;
    plan=p;ap.disabled=false;
    out.textContent=[ta?'MA ĐẠO · Ma niệm theo trần khống ma':'CHÍNH ĐẠO · Tâm ma về 0',
      ...(school?[school.ten+' · '+focus.length+' món đúng phái',
        ...['cong_phap','phap_khi'].map((type,j)=>(j?'Pháp bảo':'Công pháp')+' ưu tiên · '+(focus.filter(t=>t.loai===type).slice(0,3).map(t=>t.ten).join(', ')||'Dùng món bổ trợ cùng đường tu')),
        ...(!p.natal[0]?['Không có bản mệnh đúng phái hợp lệ. Giữ bản mệnh cũ hoặc để trống.']:[])]:[]),
      'Danh mục ứng viên: '+p.cp+' công pháp · '+(p.all.length-p.cp)+' pháp khí/bảo vật (chỉ cấp món được chọn)',
      'Bản mệnh dự kiến: '+(p.natal[0]?.ten||'giữ nguyên')+' · '+p.lua.ten,
      'Linh thú: '+p.pet.linh_thu[0].ten,'Cổ trùng: '+p.pet.trung.map(t=>t.ten).join(', '),
      'Bỏ đồ cũ bị thay, giữ món khóa/kế thừa. Chỉ cấp và nâng đội ra trận; nhận toàn bộ ngự linh ở Tài Nguyên. Bản mệnh/dị hỏa nâng riêng.'].join('\n');
  };
  const xoa=btn('Xóa tâm ma về 0',()=>{
    if(!tt.state()?.run?.nhanVat)throw Error('Chưa có kiếp đang chơi.');
    tt.game.dev(ctx=>tayTam(ctx.run.nhanVat));plan=null;ap.disabled=true;
    out.textContent='Tâm ma, ma niệm và phần nghiệp đã về 0. Đạo tâm không đổi.';
  });
  select.onchange=()=>{try{chon(side);}catch(e){plan=null;ap.disabled=true;out.textContent=e.message;}};
  box.append(title,note,btn('Chính Đạo',()=>chon(false)),btn('Ma Đạo',()=>chon(true)),select,cleanLabel,out,ap,btn('Dọn trang bị dư ngay',()=>{out.textContent=sweepNow481(tt);tt.ui.toast(out.textContent);}));
  (resources||box).append(xoa,tuyChinhDao(tt,false),tuyChinhDao(tt,true));
  el.append(box);
}

// Tài nguyên: danh mục lấy trực tiếp từ content, bao gồm các mod khác.
const phamNhan451={1:'Phàm phẩm',2:'Hoàng phẩm',3:'Huyền phẩm',4:'Địa phẩm',5:'Thiên phẩm',6:'Tiên phẩm',7:'Thần phẩm',8:'Nghịch Thiên'};
function phamSo451(it){return String(it?.pham_cap??2);}
function nhanTieuHao451(it){
 return nhieuMon(it)||['phu_luc','tran_van'].includes(it.loai)||it.loai==='khac'&&!!it.dung?.length;
}
function tenPham451(tt,it){
 const id=phamSo451(it),api=tt.core?.['character/pham']||tt.core?.['character/grades'];
 if(phamNhan451[id])return phamNhan451[id];
 try{const g=api?.gradeOfItem?.(it)||api?.gradeAt?.(Number(id))||api?.phamCua?.(it);if(g?.ten||g?.name)return g.ten||g.name;}catch(_){}
 return 'Phẩm '+id;
}
function hangNhan451(tt,it){
 try{const n=rankMon(tt,Number(phamSo451(it)));if(Number.isFinite(n))return n;}catch(_){}
 return Number(phamSo451(it))||0;
}
function dsNhan451(tt,pham='all',query=''){
 const tokens=boDau(query).split(/\s+/).filter(Boolean);
 return [...tt.content.items].filter(([id,it])=>{
  if(!it||typeof id!=='string')return false;
  if(pham==='bat_diet'&&!batDiet44(it))return false;
  if(pham!=='all'&&pham!=='bat_diet'&&phamSo451(it)!==pham)return false;
  if(!tokens.length)return true;
  const hay=boDau((it.ten||'')+' '+id.replace(/[_.-]/g,' ')+' '+(it.loai||'')+' '+tenPham451(tt,it)+(batDiet44(it)?' Bất Diệt':''));
  return tokens.every(q=>hay.includes(q));
 });
}
function nhan451(tt,ids,q){
 if(!Number.isSafeInteger(q)||q<1)throw Error('Nhập số nguyên dương hợp lệ.');
 const items=tt.content.items,valid=[...new Set(ids)].filter(id=>typeof id==='string'&&items.has(id)&&items.get(id));
 if(!valid.length){tt.ui.toast('Không có vật phẩm phù hợp.');return 0;}
 let changes=0;
 tt.game.dev(ctx=>{
   const n=ctx.run.nhanVat;
   if(!n)throw Error('Chưa có kiếp đang chơi.');
   n.tuiDo??={};
   ensureBag474(tt,n,valid,16);
   const known=new Set(n.xepTui||[]);
   const worn=new Set([...Object.values(n.trangBi||{}),n.natal?.item,n.fire?.id,...(n.kinhMach?.manh||[]).map(x=>x.item)]);
   for(const id of valid){
     const it=items.get(id),use=nhanTieuHao451(it);
     if(!use&&(worn.has(id)||n.choCat?.[id]>0)&&!n.tuiDo[id])continue;
     const old=n.tuiDo[id]||0,want=Math.max(use?q:1,old);
     if(want>old){n.tuiDo[id]=want;changes++;}
     if(want>0)ghiBao473(tt,ctx,id);
     if(Array.isArray(n.xepTui)&&!known.has(id)){n.xepTui.push(id);known.add(id);}
   }
 });
 tt.ui.toast('Đã bổ sung '+changes+'/'+valid.length+' loại vật phẩm. Đồ đã đủ hoặc đang trang bị được giữ nguyên.');
 return changes;
}
function bangMoi(el,tt){
 const make=t=>document.createElement(t),qty=make('input'),note=make('div');
 qty.type='number';qty.min='1';qty.step='1';qty.value='99999';qty.title='Số lượng vật phẩm tiêu hao';qty.style.cssText='width:9em;max-width:100%;padding:6px';
 note.textContent='Tiêu hao: bổ sung tới số lượng nhập. Công pháp và trang bị: mỗi món một bản nếu chưa có.';
 const nut=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{
   if(!tt.state()?.run?.nhanVat)return tt.ui.toast('Chưa có kiếp đang chơi.');
   try{fn();}catch(e){tt.ui.toast('Không thực hiện được: '+String(e));}
 }});
 const give=ids=>nhan451(tt,ids,Number(qty.value));
 const tui=nut('Túi đồ vô hạn',()=>{
   let soO;
   tt.game.dev(ctx=>{const n=ctx.run.nhanVat;const ids=new Set([...tt.content.items.keys(),...Object.keys(n.tuiDo||{})]);n.oTuiThem=soO=Math.max(Number(n.oTuiThem)||0,ids.size+100);});
   tt.ui.toast('Túi có '+soO.toLocaleString('vi-VN')+' ô bổ sung. Hãy lưu game.');
 });
 const goiY=make('small');goiY.textContent='Mở đủ ô cho mọi loại vật phẩm và 100 ô dự phòng.';
 goiY.style.cssText='display:block;margin:6px 0 12px;line-height:1.5';
 const pham=make('select'),tim=make('input'),controls=make('div'),row=make('div'),results=make('div'),status=make('div'),pager=make('div');
 controls.style.cssText='display:grid;gap:8px;margin:10px 0;min-width:0';
 row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center';
 pham.style.cssText='width:100%;min-width:0;padding:7px';
 pham.title='Lọc theo phẩm cấp';
 tim.type='search';tim.placeholder='Tìm vật phẩm theo tên…';tim.setAttribute?.('aria-label','Tìm vật phẩm theo tên');tim.style.cssText='width:100%;min-width:0;box-sizing:border-box;padding:8px';
 results.style.cssText='max-height:360px;overflow-y:auto;display:grid;gap:4px;min-width:0;overscroll-behavior:contain';
 status.style.cssText='font-size:13px;line-height:1.5';
 pager.style.cssText='display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap';
 let page=0,optionsKey='',last=[];
 const PAGE=24;
 function capNhatPham(){
   const prev=pham.value||'all',groups=new Map(),list=dsNhan451(tt);
   for(const [,it] of list){const k=phamSo451(it);if(!groups.has(k))groups.set(k,{it,count:0});groups.get(k).count++;}
   const sorted=[...groups].sort((a,b)=>hangNhan451(tt,b[1].it)-hangNhan451(tt,a[1].it));
   const bat=list.filter(([,it])=>batDiet44(it)).length;
   const options=[['all','Tất cả phẩm cấp · '+list.length+' món'],...(bat?[['bat_diet','Bất Diệt · Nghịch Thiên · '+bat+' món']]:[]),...sorted.map(([k,v])=>[k,tenPham451(tt,v.it)+' · '+v.count+' món'])];
   const key=JSON.stringify(options);if(key===optionsKey)return;optionsKey=key;
   pham.textContent='';for(const [k,v] of options){const o=make('option');o.value=k;o.textContent=v;pham.append(o);}
   pham.value=options.some(x=>x[0]===prev)?prev:'all';
 }
 const byGrade=nut('Nhận toàn bộ phẩm đã chọn',()=>{if(pham.value==='all')throw Error('Chọn một phẩm cấp trước.');give(dsNhan451(tt,pham.value).map(([id])=>id));render();});
 const all=nut('Nhận tất cả',()=>{give(dsNhan451(tt).map(([id])=>id));render();});
 const clear=nut('Xóa tìm kiếm',()=>{tim.value='';page=0;render();});
 const prev=nut('‹ Trước',()=>{if(page>0){page--;render();}});
 const next=nut('Sau ›',()=>{if((page+1)*PAGE<last.length){page++;render();}});
 const pageText=make('span');
 function render(){
   capNhatPham();
   byGrade.disabled=pham.value==='all';
   last=dsNhan451(tt,pham.value,tim.value).sort((a,b)=>hangNhan451(tt,b[1])-hangNhan451(tt,a[1])||Number(batDiet44(b[1]))-Number(batDiet44(a[1]))||String(a[1].ten||a[0]).localeCompare(String(b[1].ten||b[0]),'vi')||a[0].localeCompare(b[0]));
   const pages=Math.max(1,Math.ceil(last.length/PAGE));page=Math.max(0,Math.min(page,pages-1));
   results.textContent='';
   status.textContent=last.length?'Tìm thấy '+last.length+' món'+(tim.value.trim()?' · '+tim.value.trim():''):'Không tìm thấy vật phẩm.';
   const stock=tt.state()?.run?.nhanVat?.tuiDo||{};
   for(const [id,it] of last.slice(page*PAGE,(page+1)*PAGE)){
     const line=make('div'),info=make('div'),name=make('div'),sub=make('small');
     line.style.cssText='display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #b9ae9060';
     info.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere';
     name.textContent=it.ten||id;
     const current=stock[id]||0;
     sub.textContent=tenPham451(tt,it)+(batDiet44(it)?' · Bất Diệt':'')+' · '+(nhanTieuHao451(it)?'Tiêu hao':'1 bản')+' · Túi: '+Number(current).toLocaleString('vi-VN');
     sub.style.cssText='display:block;opacity:.8';
     info.append(name,sub);const b=nut('Nhận',()=>{give([id]);render();});if(b.style)b.style.flexShrink='0';
     line.append(info,b);results.append(line);
   }
   prev.disabled=page===0;next.disabled=page+1>=pages;
   pager.hidden=pages<=1;pageText.textContent=(page+1)+' / '+pages;
 }
 pham.onchange=()=>{page=0;render();};
 tim.oninput=()=>{page=0;render();};
 const inputRow=make('div');inputRow.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';const qtyLabel=make('label');qtyLabel.textContent='Số lượng tiêu hao ';qtyLabel.append(qty);inputRow.append(qtyLabel);
 pager.append(prev,pageText,next);row.append(byGrade,all,clear);controls.append(inputRow,pham,row,tim,status,results,pager);
 el.append(tui,nut('Dọn trang bị dư ngay',()=>{tt.ui.toast(sweepNow481(tt));render();}),nut('Thu gọn ô túi dư',()=>{let msg;tt.game.dev(ctx=>{msg=compactBag474(tt,ctx);});tt.ui.toast(msg||'Chưa thay đổi.');}),goiY,note,controls,make('hr'));
 bangTai473(el,tt);
 render();
}

const DAN=['item.k455_tho_duyen','item.k455_bat_tu'],HE4=['kim','moc','thuy','hoa','tho','loi','bang','phong','am'],VH='the_chat.k455_vo_han',LC4='k455_vo_han';
function nguoiNha(r,id,n=r?.npc?.[id]){
 if(!n)return false;
 const b=r?.birth||{},home=r?.clanJoin?.key;
 return r?.family?.members?.includes(id)||Object.entries(r?.admin||{}).some(([k,v])=>v?.kind==='clan'&&(n.theLuc===k||n.clanGuest===k))||laBan(n)||laDe(n)||n.generation>0||['con','con_cai','chau','cha','me','do_ton'].includes(n.danhPhan)||
 !!(id&&([b.father?.id,b.mother?.id,b.grandfather?.id,...(Array.isArray(b.siblings)?b.siblings:[])].includes(id)||home&&n.theLuc===home||b.house&&n.theLuc===b.house||r?.manor?.key&&n.theLuc===r.manor.key));
}
// Tư chất giữ ID cũ cho save, nhưng hiển thị tên mới.
const ROOT45='Hồng Mông Đạo Căn',BODY45='Hỗn Độn Đạo Thể';
const FACT45=[2,3,5,8,12,20],POINT45=[.2,.3,.45,.6,.8,1];
// Keep the persistent IDs and use native condition semantics with explicit
// compatibility aliases. Never replace the actual player's root/body with a vanilla one.
const highRoot478=new Set(['thien','bien_di','ngu_hanh','heavenly','mutant','five_element']);
const bodyAlias478={ancient_body:'hoang_co',iron_bones:'thiet_cot'};
function fullRoot478(root){
 if(root?.pham!==LC4)return root;
 const he=[...new Set([...(Array.isArray(root.he)?root.he:[]).filter(x=>HE4.includes(x)),...HE4])];
 return he.length===root.he?.length&&he.every((x,i)=>root.he[i]===x)?root:{...root,he};
}
function normalizeTalent478(n){
 if(!n)return false;let changed=false;
 for(const k of ['linhCan','spiritRoot']){const v=fullRoot478(n[k]);if(v!==n[k]){n[k]=v;changed=true;}}
 // NPCs have a native aptitude field; the player does not need an invented field.
 if(n.spiritRoot?.pham===LC4&&n.phamChat!=='thien_kieu'){n.phamChat='thien_kieu';changed=true;}
 return changed;
}
function normalizeRunTalent478(run){
 if(!run)return;normalizeTalent478(run.nhanVat);
 for(const n of Object.values(run.npc||{}))if(n?.spiritRoot?.pham===LC4)normalizeTalent478(n);
}
function bodyCompatible478(c,id){
 id=String(id).replace(/^the_chat\./,'');id=bodyAlias478[id]||id;
 if(id===VH.split('.')[1])return true;
 const t=c?.theChat?.get('the_chat.'+id)||c?.theChat?.get(id);
 // Not a racial bloodline, mortal body or challenge-only curse. The Dao body
 // combines beneficial normal constitutions, not their storyline identities.
 return !!t&&t.id!==VH&&!t.challenge_only&&!t.huyet_mach&&!['pham_the','benh_the'].includes(id);
}
function talentCondition478(cond,ctx){
 const n=ctx?.run?.nhanVat,root=coCan45(n),body=coThe45(n),c=ctx?.content;
 if((!root&&!body)||!cond||typeof cond!=='object')return cond;
 function walk(node){
   if(Array.isArray(node)){const arr=node.map(walk);return arr.some((v,i)=>v!==node[i])?arr:node;}
   if(!node||typeof node!=='object')return node;
   let out=node;
   const set=(k,v)=>{if(v!==node[k]){if(out===node)out={...node};out[k]=v;}};
   for(const [key,v] of Object.entries(node)){
     if(['all','any','not','and','or'].includes(key)){set(key,walk(v));continue;}
     const list=Array.isArray(v)?v:typeof v==='string'?v.split('|'):null;
     if(!list||!list.every(x=>typeof x==='string'))continue;
     if(root&&['linh_can','spiritual_root'].includes(key)&&list.some(x=>highRoot478.has(x.replace(/^linh_can\./,'')))){
       if(!list.includes(LC4))set(key,[...list,LC4]);
     }
     if(body&&['the_chat','physique'].includes(key)&&list.some(x=>bodyCompatible478(c,x))){
       const aliases=[VH,VH.split('.')[1]].filter(x=>!list.includes(x));
       if(aliases.length)set(key,[...list,...aliases]);
     }
   }
   return out;
 }
 return walk(cond);
}
function gan478(tt,mod){
 const p=(path,key,wrap)=>{
   // Native export names in 0.3.6; avoid touching unrelated modules or probing content before ready.
   if(typeof tt.core?.[path]?.[key]!=='function')return false;
   try{patch431(tt,mod,'core/'+path,key,wrap);return true;}catch(e){canhBao431('Tư chất '+key,e);return false;}
 };
 for(const k of ['checkCondition','describeCondition'])p('kernel/conditions',k,orig=>function(cond,ctx){return orig.call(this,talentCondition478(cond,ctx),ctx);});
 p('character/family_inherit','temperFromRoot',orig=>function(root,body){if(root?.pham===LC4)return 'thien_kieu';return orig.apply(this,arguments);});
 p('character/family_inherit','rootInfoOf',orig=>function(root){if(root?.pham===LC4)return {step:(tt.core['character/family_inherit']?.SPIRIT_SCALE?.length||4)-1,special:LC4,elements:fullRoot478(root).he};return orig.apply(this,arguments);});
 for(const k of ['inheritSpiritRoot','concubineKidRoot'])p('character/family_inherit',k,orig=>function(){return fullRoot478(orig.apply(this,arguments));});
 const nativeRoot=tt.core?.['character/spirit_root']?'character/spirit_root':'character/linh_can';
 p(nativeRoot,'rollElements',orig=>function(rng,def){if(def?.id==='linh_can.'+LC4)return {pham:LC4,he:[...HE4]};return orig.apply(this,arguments);});
}

function bac45(n){return Math.max(0,Math.min(5,Math.floor(Number(n?.canhGioi)||0)));}
function heSo45(n){return FACT45[bac45(n)];}
function coCan45(n){return (n?.linhCan||n?.spiritRoot)?.pham===LC4;}
function coThe45(n){return (n?.theChat||n?.constitution)===VH;}
const rootStat45=new Set(['than_thuc','ngo_tinh','khi_van','dao_tam']),bodyStat45=new Set(['than_phap','can_cot']);
const baseKeys45=[...rootStat45,...bodyStat45];
function tienDo45(n){const r=Math.max(0,Number(n?.canhGioi)||0),s=Math.max(0,Math.min(3,Number(n?.tieuCanhGioi)||0));return r>0?(r-1)*3+s:0;}
// V4.3/v4.4 replaced all six raw stats with an identical giant sentinel.
// Only correct clearly abnormal old values, never reset normal earned stats.
function khoiPhuc45(n){
 const stats=n.chiSo??={};let count=0;
 const oldSentinel=baseKeys45.filter(k=>Number(stats[k])>=99999999).length>=3;
 for(const k of baseKeys45){
   const v=Number(stats[k]);
   if(!Number.isFinite(v)||v>=9e15||(oldSentinel&&v>=99999999)){
     const old=n.k455BaseStats?.[k];
     stats[k]=Number.isFinite(old)&&old<99999999?old:10+(['can_cot','than_thuc'].includes(k)?tienDo45(n):0);count++;
   }
 }
 // Ma niệm is controlled separately, preserve deliberate changes.
 return count;
}
function tangCanh45(n,before){
 const delta=Math.max(0,tienDo45(n)-before);
 if(delta)for(const k of ['can_cot','than_thuc'])n.chiSo[k]=Number(n.chiSo[k]||0)+delta;
}
const tcCache45=new WeakMap();
function dacTinh45(dt,f){
 const out={};
 for(const [k,v] of Object.entries(dt||{})){
   if(typeof v==='number'){
     if(k==='phan_phe'){out[k]=Math.max(.1,1-(1-v)*(f-1));continue;}
     if(k==='kinh_lo_toi_da'){out[k]=Math.max(5,Math.min(12,Math.round(5+(v-5)*(f-1))));continue;}
     let x=v*(f-1);
     if(k==='ho_the_tran'||k==='ho_the_nguong')x=Math.min(.09,x);
     if(k==='ho_the'||k.startsWith('khang_')||k==='duoc_khang'||k==='doat_sinh')x=Math.min(.9,x);
     if(k==='extra_formations'||k==='doc_tang')x=Math.round(x);
     out[k]=x;
   }else if(v===true)out[k]=f>=3;
   else if(v&&typeof v==='object'&&!Array.isArray(v)){out[k]=dacTinh45(v,f);if(k==='giam_ngu_luc')for(const h in out[k])out[k][h]=Math.min(.3,out[k][h]);}
 }
 return out;
}
function theTheoCap45(base,n,shape){
 if(!base||!coThe45(n))return base;
 let by=tcCache45.get(base);if(!by)tcCache45.set(base,by=new Map());
 const key=bac45(n)+'|'+(shape?.id||n.k455Khuon||'')+'|'+JSON.stringify(shape?.khuon||base.khuon);
 if(by.has(key))return by.get(key);
 const f=heSo45(n),dt=dacTinh45(base.k455Base||{},f);
 // Sức mạnh thể tu và khí huyết là nhóm của đạo thể. Cap the total innate bonus.
 dt.khi_huyet=f-1;dt.the_uy_luc=f-1;
 const net=(base.k455Net||[]).filter((_,i)=>i<Math.max(1,Math.ceil((base.k455Net||[]).length*POINT45[bac45(n)]))).map(x=>{
   const t=saoMach(x);
   for(const z of [t,t.effect])if(z){
     if(typeof z.chance==='number')z.chance=Math.min(1,z.chance*f/10);
     if(typeof z.ratio==='number')z.ratio=Math.min(1,z.ratio*f);
   }
   return t;
 });
 const res={...base,khuon:shape?.khuon||base.khuon,dac_tinh:dt,net};by.set(key,res);return res;
}
function machTang45(n,k,r=bac45(n)){
 if(!coThe45(n)||!k?.vung||!n.kinhMach||n.kinhMach.trangThai?.length!==k.vung.length)return false;
 const km=n.kinhMach,rank=Math.max(0,Math.min(5,r)),allowed=[];
 for(let j=0;j<k.vung.length;j++)if(k.vung[j]>=0&&k.vung[j]<=r&&j!==k.danDien){km.trangThai[j]='thong';allowed.push(j);}
 // Preserve naturally born/acquired acupoints; additive list records only mod points.
 const natural=new Set([...(km.huyetGoc||k.huyet?.flatMap((b,i)=>b?[i]:[])||[]),...(km.huyetThem||[]).filter(i=>!(n.k455Huyet||[]).includes(i))]);
 const target=Math.ceil(allowed.length*POINT45[rank]);
 const generated=new Set((n.k455Huyet||[]).filter(i=>allowed.includes(i)&&!natural.has(i)));
 const count=()=>allowed.filter(i=>natural.has(i)||generated.has(i)).length;
 const order=allowed.slice().sort((a,b)=>k.vung[a]-k.vung[b]||((a*2654435761)>>>0)-((b*2654435761)>>>0)||a-b);
 for(const i of order){if(count()>=target)break;if(!natural.has(i))generated.add(i);}
 n.k455Huyet=[...generated];km.huyetThem=[...new Set([...(km.huyetThem||[]).filter(i=>natural.has(i)),...generated])];
 return true;
}
const ready472=new WeakSet();
function capMach45(tt,n,r=Number(n?.canhGioi)||0,c){
 if(!coThe45(n)||!n?.kinhMach)return false;
 // Native syncGridShape/openZone receives Content even before ready.
 // Only UI calls may fall back to tt.content, and only once ready has occurred.
 if(!c?.theChat||!c?.items){
   if(!ready472.has(tt))return false;
   try{c=tt.content}catch(_){return false;}
 }
 const a=tt.core?.['character/meridians']||tt.core?.['character/kinh_mach'];
 const fn=a?.templateOf||a?.khuonCua;
 if(typeof fn!=='function')return false;
 return machTang45(n,fn.call(a,c,n),r);
}
function syncDaoThe472(tt,orig,that,args,zone=false){
 const [n,c,r]=args;
 normalizeTalent478(n);
 const body=coThe45(n);
 if(body&&c?.theChat&&c?.items)thu431('Đăng ký đạo thể trước đồng bộ',()=>{
   noiDungSom470(tt,c);
   suaKhuon470(tt,{nhanVat:n},c);
 });
 // Native errors must propagate unchanged. Only the optional mod enhancement may fail gracefully.
 const result=orig.apply(that,args);
 if(body&&c?.theChat&&c?.items)thu431('Đạo thể đồng bộ',()=>capMach45(tt,n,zone?Math.max(Number(n.canhGioi)||0,Number(r)||0):Number(n.canhGioi)||0,c));
 return result;
}
function rootOutput45(r,n){
 if(!r||!coCan45(n))return r;
 const f=heSo45(n),out={...r};
 if(Number.isFinite(r.linhLuc))out.linhLuc=r.linhLuc*f;
 if(Number.isFinite(r.linhLucToiDa))out.linhLucToiDa=r.linhLucToiDa*f;
 if(r.biDong)out.biDong={...r.biDong,phap_luc:(1+Number(r.biDong.phap_luc||0))*f-1};
 if(Array.isArray(r.chieu))out.chieu=r.chieu.map(c=>({...c,phi:c.phi>0?Math.max(1,Math.ceil(c.phi/f)):c.phi}));
 return out;
}
function gan45(tt,mod){
 const p=(path,key,wrap)=>thu431('API '+key,()=>patch431(tt,mod,'core/'+path,key,wrap));
 p('character/stats','effectiveStat',orig=>function(n,k,c,r){
   const v=orig.apply(this,arguments);
   const yes=coCan45(n)&&rootStat45.has(k)||coThe45(n)&&bodyStat45.has(k);
   if(!Number.isFinite(v))return v;
   const f=(yes?heSo45(n):1)*(!['dao_tam','tam_ma'].includes(k)?gemFactor490(n):1);
   return safeMul490(v,f);
 });
 p('character/character','rawCultivationSpeed',orig=>function(n){let v;gemDepth490++;try{v=orig.apply(this,arguments);}finally{gemDepth490--;}return Number.isFinite(v)?safeMul490(v,(coCan45(n)?heSo45(n):1)*gemFactor490(n)):v;});
 // Native grid generation and realm synchronization are mutation points.
 p('character/kinh_mach','syncGridShape',orig=>function(n,c){return syncDaoThe472(tt,orig,this,arguments);});
 const gridApi=tt.core?.['character/meridians']||tt.core?.['character/kinh_mach'];
 const zoneKey=typeof gridApi?.openZone==='function'?'openZone':'moVung';
 p('character/kinh_mach',zoneKey,orig=>function(n,c,r){return syncDaoThe472(tt,orig,this,arguments,true);});
 p('character/kinh_mach','tinhKinhMach',orig=>function(n){return rootOutput45(orig.apply(this,arguments),n);});
}

function dangKy4(tt){
 const c=tt.content;
 DAN.forEach((id,j)=>{
  c.items.set(id,{id,ten:'Nghịch Thiên '+(j?'Bất Tử':'Thọ Duyên')+' Đan',loai:'dan_duoc',pham_cap:8,theo_kiep:true,canh_gioi:0,gia:88888,he:['vo_sac'],bo_qua_duoc_khang:true,dung:[{tu_vi:0}],mo_ta:'Bất Diệt · Nghịch Thiên. '+(j?'Hồi sinh mỗi khi trúng đòn chí tử.':'Không chết vì tuổi già.')+' Dùng một lần mỗi kiếp. Có thể chia cho người nhà trong Nghịch Thiên Cải Mệnh.'});
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="a" cx=".34" cy=".28" r=".72"><stop stop-color="white"/><stop offset=".4" stop-color="'+(j?'#ff593d':'#30e8ba')+'"/><stop offset="1" stop-color="'+(j?'#59071c':'#06314d')+'"/></radialGradient></defs><circle cx="32" cy="32" r="28" fill="url(#a)" stroke="#ffd275" stroke-width="3"/><path fill="none" stroke="#fff1ad" stroke-width="3" d="'+(j?'M12 32h12l5-14 7 28 5-14h11':'M32 32C13 5 4 56 26 39L38 25C60 8 51 59 32 32Z')+'"/></svg>';
  try{tt.assets?.set('item',id,'data:image/svg+xml,'+encodeURIComponent(svg));}catch{}
 });
 const roots=c.linhCan,all=[...(roots?.values()||[])].filter(t=>!t.id.endsWith(LC4));
 if(all.length)roots.set('linh_can.'+LC4,{
   id:'linh_can.'+LC4,ten:ROOT45,mo_ta:'Chín hệ · sức mạnh tăng theo cảnh giới từ ×2 tới ×20. Không sửa chỉ số gốc.',
   toc_do:1,dot_pha:Math.max(.1,...all.filter(t=>!t.challenge_only).map(t=>Number(t.dot_pha)||0)),bac_dot_pha:Math.max(1,...all.filter(t=>!t.challenge_only).map(t=>Number(t.bac_dot_pha)||0)),tong_mon:Math.max(15,...all.filter(t=>!t.challenge_only).map(t=>Number(t.tong_mon)||0)),so_he:[5,5],xam:.1,hat_moi_he:1,ti_le_nac:[0],thien_menh:false
 });
 const tc=[...(c.theChat?.values()||[])].filter(t=>t.id!==VH&&!t.challenge_only);
 if(!tc.length)return;
 const dt={},net=[],seen=new Set();
 function cong(a,b){for(const [k,v] of Object.entries(b||{})){
   if(['tho_pham_nhan','ep_am','ep_bang','toc_do','khi_huyet','the_uy_luc'].includes(k))continue;
   if(k==='phan_phe'){if(v<1)a[k]=Math.min(a[k]??1,v);continue;}
   if(typeof v==='number'&&v>0)a[k]=Math.max(a[k]||0,v);
   else if(v===true)a[k]=true;
   else if(v&&typeof v==='object'&&!Array.isArray(v))cong(a[k]??={},v);
 }}
 for(const t of tc){
   cong(dt,t.dac_tinh);
   for(const z of Array.isArray(t.net)?t.net:[]){const key=JSON.stringify(z);if(!seen.has(key)){seen.add(key);net.push(saoMach(z));}}
 }
 const favored_by={elements:[...HE4,'vo_sac'],schools:[...new Set([...tc.flatMap(t=>t.favored_by?.schools||[]),...[...(c.schools?.values()||[])].map(t=>t.id?.split('.').pop()).filter(Boolean)])]};
 const def=tc.find(t=>t.id==='the_chat.pham_the')||tc[0];
 c.theChat.set(VH,{id:VH,ten:BODY45,mo_ta:'Kinh mạch viên mãn theo cảnh giới. Tự khai thông các vùng đã đến cảnh giới, huyệt vị 20–100%, hiệu ứng ×2–20.',khuon:saoMach(def.khuon),ti_le:0,favored_by,dac_tinh:{},net:[],k455Base:dt,k455Net:net,golden_core:'Hỗn Độn Kim Đan'});

}
function uong4(tt,ctx,id,j){
 const r=ctx.run,p=r.nhanVat,n=id==='player'?p:r.npc[id],key=DAN[j];
 if(!n||n!==p&&!n.song)throw Error('Không thể dùng cho người đã mất.');
 if(n.k455Dan&(1<<j))return false;
 if(!(p.tuiDo[key]>0))throw Error('Hết đan. Hãy dùng Nhận tất cả.');
 if(!--p.tuiDo[key])delete p.tuiDo[key];
 n.k455Dan=(n.k455Dan||0)|(1<<j);
 if(!j){const k=n===p?'thoNguyenThem':'extraLifespan';n[k]=Math.max(1e12,n[k]||0);}
 if(n!==p)camOn(tt,ctx,id,'ban '+tt.content.items.get(key).ten);
 return true;
}
function batTu4(s,r){
 if(!s||s.pvp||s.spectate)return;
 for(const d of s.dich||[]){
   if(!d||Object.isFrozen(d))continue;
   d.undying=false;d.endureUsed=true;
   if(s.req?.k455Dich)d.escapeChance=0;
 }
 for(const u of [s.ta,...(s.dongMinh||[]),...(s.req?.k455Dich?[]:s.dich||[])]){
  if(!u||Object.isFrozen(u))continue;
  const n=u===s.ta?r?.nhanVat:r?.npc?.[u.id];
  if(!(n?.k455Dan&2)&&!u.k455Song)continue;
  u.k455Song=true;u.k455Thuan??=u.hoThuan||0;u.k455Luc??=u.linhLuc||0;u.k455Giap??=u.hoThe||0;
  const desc=Object.getOwnPropertyDescriptor(u,'khiHuyet');
  if(desc?.set||desc?.configurable===false||(!desc&&!Object.isExtensible(u)))continue;
  let hp=u.khiHuyet;
  Object.defineProperty(u,'khiHuyet',{enumerable:true,configurable:true,get(){return hp},set(v){
    if(v>0||!Number.isFinite(v)){hp=v;return;}
    hp=this.khiHuyetToiDa;this.hoThe=Math.max(this.hoThe||0,this.k455Giap,this.hoTheToiDa||0);
    this.hoThuan=Math.max(this.hoThuan||0,this.k455Thuan);
    if(this.linhLuc!=null)this.linhLuc=this.linhLucToiDa??this.k455Luc;
    this.k455Hoi=(this.k455Hoi||0)+1;
  }});
  if(hp<=0)u.khiHuyet=0;
 }
}
function gan4(tt,mod){
 const patch=(m,k,f)=>{try{patch431(tt,mod,'core/'+m,k,f);}catch{loiBaoHo.push(k);}};
 voHan42(tt,patch);gan43(tt,patch);
 patch('character/stash','kinTier',fn=>function(ctx,id,n){
   const x=ctx.run?.npc?.[id]||n;
   if(x?.song&&nguoiNha(ctx.run,id,x))return 'kin';
   return fn.apply(this,arguments);
 });
 patch('encounter/quest_mode/performance/instrument','musicSkill',fn=>function(ctx){return ctx.run.nhanVat.k455Nhac?1:fn.apply(this,arguments);});
 patch('character/family','conceiveChance',fn=>function(ctx,n){
  if(n?.song!==undefined&&chanQuanHe(tt,ctx.run,n))return 0;
  const base=Number(fn.apply(this,arguments));return Number.isFinite(base)?Math.max(0,Math.min(1,base*3)):0;
 });
 for(const k of ['useItem','useItems'])patch('kernel/effects',k,fn=>function(ctx,id){
   const j=DAN.indexOf(id);if(j<0)return fn.apply(this,arguments);
   tt.ui.toast(uong4(tt,ctx,'player',j)?'Đã dùng '+tt.content.items.get(id).ten:'Hiệu lực vẫn còn.');
 });
 for(const [m,k] of [['character/character','thoNguyenToiDa'],['character/npc_items','npcLifespan']])
  patch(m,k,fn=>function(n){return n?.k455Dan&1?Number.MAX_SAFE_INTEGER:fn.apply(this,arguments);});
 patch('combat/setup','batDauTran',fn=>function(ctx){const s=fn.apply(this,arguments);batTu4(s,ctx.run);return s;});
 for(const [m,k] of [['setup','giaoChien'],['actions','hanhDong'],['damage','kiemTraKetThuc'],['combat','hanhDongTran']])
  patch('combat/'+m,k,fn=>function(a){batTu4(a?.run?.tran||a,a?.run);return fn.apply(this,arguments);});
 patch('combat/result','ketQuaTran',fn=>function(s){const res=fn.apply(this,arguments);if(s.ta?.k455Song&&res.tuTran)res.tuTran=false;return res;});
 patch('combat/combat','finishCombat',fn=>function(ctx,req,res){
   const r=ctx.run,ids=req?.k455Dich;
   if(r.nhanVat.k455Dan&2&&res?.tuTran)res.tuTran=false;
   const won=ids?.length&&res.thang&&!res.boChay&&!res.enemyFled&&!r.tran?.nhanThua;
   const out=fn.apply(this,arguments);
   if(won)ketThuc4(tt,ctx,req);
   return out;
 });
}
function ke4(tt,r){
 const so=soDaoKy(r),ds=new Map(),npc=r.npc||{};
 const put=(id,name,cause,year)=>{
  if(!id||id==='player'||!npc[id]&&!ds.has(id))return;
  if(!ds.has(id))ds.set(id,{id,name:npc[id].ten,ly:[]});
  const e=ds.get(id),msg=(name||'Bản thân')+' · '+cause+(year!=null?' ('+year+')':'');
  if(!e.ly.includes(msg))e.ly.push(msg);
 };
 for(const q of so.ke){if(!q?.id)continue;ds.set(q.id,{...q,ly:[]});put(q.id,q.victim,'Bảo Mệnh Phù ×'+q.lan+' · '+q.place,q.nam);}
 for(const g of Array.isArray(r.grudges)?r.grudges:[])if(g)put(g.npc,'','Trọng thương hoặc bị cướp',g.nam);
 const foe=tt.core?.['character/place_people']?.isFoeOf;
 for(const [id,n] of Object.entries(npc)){
  if(!n)continue;
  if(n.danhPhan==='ke_thu'||n.secretGrudge||foe?.(n))put(id,'',n.secretGrudge?'Thù kín':'Kẻ thù · hảo cảm '+(n.haoCam??'?'),n.namDanhPhan);
  if(n.harmedKin)put(id,npc[n.harmedKin]?.ten||n.harmedKin,'Đã gây hại');
  const kin=nguoiNha(r,id,n);
  if(kin&&n.killedBy)put(n.killedBy,n.ten,'Sát hại',n.namMat);
  if(n.avenge){
   const x=n.avenge.foe;
   if(!x||x==='player'||nguoiNha(r,x))put(id,npc[x]?.ten,'Đang báo thù',n.avenge.year);
   if(kin&&x)put(x,n.ten,'Có thù',n.avenge.year);
  }
  for(const b of Array.isArray(n.bonds)?n.bonds:[])if(b?.kind==='foe'){
    if(kin)put(b.id,n.ten,'Có thù',b.year);
    if(b.id==='player'||nguoiNha(r,b.id))put(id,npc[b.id]?.ten,'Có thù',b.year);
  }
 }
 return [...ds.values()].filter(e=>{
  if(!npc[e.id]?.song)return false;
  let h=0;for(const ch of e.ly.sort().join('|'))h=(Math.imul(31,h)+ch.charCodeAt(0))|0;
  e.hash=h;
  if(so.an?.[e.id]===h)return false;
  if(so.xong?.[e.id]!=null)e.done=so.xong[e.id]===h;
  return true;
 });
}
function baoThu4(tt,ctx,id){
 const r=ctx.run;
 if(r.tran||r.active||r.realmTrip||r.tamMa)throw Error('Kết thúc trận hoặc sự kiện hiện tại trước.');
 const rows=ke4(tt,r).filter(e=>r.npc[e.id]?.song&&(!id||e.id===id));
 if(!rows.length)throw Error('Không còn mục tiêu.');
 const tim=tt.core['character/npc']?.timDich||tt.core.index.timDich;
 const ids=rows.map(e=>e.id).sort((a,b)=>r.npc[b].canhGioi-r.npc[a].canhGioi);
 const rep=ids.filter(x=>{try{return !tim||tim(ctx,x);}catch{return false;}});
 if(!(tt.core['character/npc']?.npcGiet||tt.core.index.npcGiet))throw Error('Bản game thiếu chức năng kết liễu NPC.');
 if(!rep.length)throw Error('Game chưa có dữ liệu chiến đấu của nhóm này.');
 rep.sort((a,b)=>(r.npc[b].canhGioi-r.npc[a].canhGioi)||((r.npc[b].tieuCanhGioi||0)-(r.npc[a].tieuCanhGioi||0)));
 const req={enemyId:rep[0],k455Dich:ids,peerFight:true,noGrudge:true,xuTri:false,coLuat:true,title:'Báo thù · '+ids.length+' người'};
 const s=tt.core['combat/setup'].batDauTran(ctx,req);
 if(!s?.ta||!s.dich?.length)throw Error('Không dựng được trận.');
 s.req.k455Dich=ids;r.tran=s;
 return 'Giao chiến · '+ids.length+' mục tiêu';
}
function nutThu4(tt,mod){
 mod.ui.addPanel({id:'thu_han',fab:false,title:'Bảng Thù Hận',mount(el,t){bangThu(el,t,true);}});
 if(typeof document==='undefined'||!document.body)return;
 const b=document.createElement('button');b.id='ntcm-ke';document.getElementById?.(b.id)?.remove();
 b.style.cssText='position:fixed;right:10px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:9999;background:#671f1a;color:#ffedbc;border:1px solid #c7a15c;border-radius:8px;padding:8px 12px;cursor:pointer;font:bold 14px serif';
 b.onclick=()=>mod.ui.openPanel('thu_han');document.body.append(b);dong42(b,"ke","⚔");
 let prev,key;
 function draw(){
  const r=tt.state()?.run;b.hidden=!r?.nhanVat||!!r.tran;if(b.hidden)return;
  const ids=ke4(tt,r).filter(e=>!e.done&&r.npc[e.id]?.song).map(e=>e.id);
  if(prev&&key===r.seed+'-'+r.kiep&&ids.some(x=>!prev.has(x)))tt.ui.toast('Có kẻ thù mới · Mở Bảng Thù Hận');
  prev=new Set(ids);key=r.seed+'-'+r.kiep;const txt='Thù Hận ('+ids.length+')';if(b.ntcmLabel)b.ntcmLabel(txt);else b.textContent=txt;
 }
 theoDoi431(tt,'Thù hận',b,draw,350);
}
function doi4(tt,ctx,root,tc){
 const r=ctx.run,p=r.nhanVat,c=tt.content,a=tt.core['character/kinh_mach'];
 if(r.tran||r.active)throw Error('Hãy kết thúc trận và sự kiện trước.');
 const n=saoMach(p),tmp={...ctx,run:{...r,nhanVat:n},content:c};
 if(root)n.linhCan=fullRoot478({pham:root.pham,he:[...root.he]});
 if(tc===VH&&n.theChat!==VH)n.k455Khuon=n.theChat;
 if(tc){if(tc!==VH&&coThe45(n)){n.kinhMach.huyetThem=(n.kinhMach.huyetThem||[]).filter(i=>!(n.k455Huyet||[]).includes(i));delete n.k455Huyet;}n.theChat=tc;}
 const def=c.linhCan.get('linh_can.'+n.linhCan.pham)||c.linhCan.get(n.linhCan.pham);
 const t=c.theChat.get(n.theChat);
 if(!def||!t)throw Error('Không đọc được khuôn hoặc linh căn.');
 if(n.theChat===VH){
   capMach45(tt,n);a.tinhKinhMach?.(n,c);
   p.theChat=VH;p.k455Khuon=n.k455Khuon;p.kinhMach=n.kinhMach;p.k455Huyet=n.k455Huyet;
   if(root)p.linhCan=n.linhCan;
   return 'Đã khai mở · '+def.ten+' · '+t.ten+' · Giữ nguyên khuôn và trang bị.';
 }
 const old=n.kinhMach;
 const shape=a.docKhuon?.(t);
 if(shape&&shape.rong*shape.cao!==old.trangThai.length)throw Error('Khuôn khác kích thước. Đã giữ nguyên kinh mạch.');
 if(tc&&tc!==p.theChat&&old.manh.length){const err=a.goHetManh(tmp);if(err)throw Error(err);}
 a.syncGridShape(n,c);
 const k=a.khuonCua(c,n);
 n.kinhMach.mau=a.toMau(k,n.linhCan,t.dac_tinh||{},ctx.rng,def);
 if(!n.kinhMach.mau?.length)throw Error('Không tạo được kinh mạch.');
 a.tinhKinhMach(n,c);
 Object.assign(p,n);return 'Đã khai mở · '+def.ten+' · '+t.ten+(tc?' · Dùng Cấp trang bị để lắp lại đồ.':'');
}
function max4(tt,ctx,allMastery=true){
 const i=tt.core.index,n=ctx.run.nhanVat,c=tt.content,km=n.kinhMach;
 const rank=tt.core['progress/craft_base']?.CRAFT_TIER_MAX??i.BAC_NGHE_MAX??4;n.nghe??={};
 for(const id of tt.core['progress/craft_base']?.CRAFTS||['luyen_dan','luyen_bao','tran_phap','che_phu']){
  const old=saoMach(n.nghe[id]||{});i.setProfession(ctx,id,rank);i.learnAllRecipes(ctx,id);
  const st=n.nghe[id];if(st){if(old.insights?.length)st.insights=old.insights;st.insightsOwed=Math.max(0,rank-(st.insights?.length||0));delete st.examFailedYear;
   const ci=tt.core['progress/craft_insight'];if(ci?.insightOptions&&ci?.chooseCraftInsight)for(let j=0;j<rank&&st.insightsOwed>0;j++){const options=ci.insightOptions(ctx,id);const op=['refine','steady','thrift','overreach','specialty'].map(k=>options.find(x=>x.kind===k)).find(Boolean);if(!op||ci.chooseCraftInsight(ctx,id,op.kind,op.groups?.[0]?.group))break;}
  }
 }
 n.k455Nhac=true;n.k455BachNghe460=true;n.intentPoints??={};
 const top=Math.max(0,...(tt.core['balance/intent']?.INTENT_TIER_POINTS||[]))||1500;
 for(const k of [...HE4,'kiem','the','sat','tu_bi','dao','trong','am_khi','ngu'])n.intentPoints[k]=Math.max(top,n.intentPoints[k]||0);
 km.mastery??={};km.wornYears??={};const known=new Set(km.daLinhNgo);
 if(allMastery)for(const t of c.items.values())if(t.loai==='cong_phap'){
   known.add(t.id);km.mastery[t.id]=1;km.wornYears[t.id]=Math.max(km.wornYears[t.id]||0,tt.core['character/kinh_mach']?.PERFECT_MASTERY_YEARS||500);
 }
 km.daLinhNgo=[...known];return 'Đã nâng '+Object.keys(n.nghe).length+' nghề, kỹ năng mini-game, âm luật, ý cảnh và '+known.size+' công pháp.';
}
function bang4(el,tt,groups){
 const make=t=>document.createElement(t);
 const parts=groups.map(g=>{const sec=make('section');g.append(sec);sec.style.cssText='display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:6px 0';return sec;});
 let sec=parts[0];
 const out=make('div');
 sec.style.cssText='margin:10px 0;padding:10px;border:1px solid #ab8458;border-radius:8px;display:flex;flex-wrap:wrap;gap:7px';
 const title=t=>{const h=make('strong');h.style.cssText='width:100%;margin-top:6px';h.textContent=t;sec.append(h);};
 const nut=(t,fn)=>sec.append(tt.ui.kit.button({text:t,onClick:()=>{
   try{let m;tt.game.dev(ctx=>{if(!ctx.run?.nhanVat)throw Error('Chưa vào kiếp.');m=fn(ctx);});out.textContent=m||'Đã xong.';}
   catch(e){out.textContent=e.message||String(e);}tt.ui.toast(out.textContent);
 }}));
 const sel=arr=>{const s=make('select');s.style.cssText='max-width:100%;padding:5px';arr.forEach(([v,t])=>{const o=make('option');o.value=v;o.textContent=t;s.append(o);});s.value=arr[0][0];sec.append(s);return s;};
 title('Khai mở · Bản thân');
 const roots=[{pham:LC4,he:HE4,ten:'Hồng Mông Đạo Căn'}];
 for(const h of HE4)roots.push({pham:HE4.indexOf(h)<5?'thien':'bien_di',he:[h],ten:(HE4.indexOf(h)<5?'Thiên':'Dị')+' linh căn · '+['Kim','Mộc','Thủy','Hỏa','Thổ','Lôi','Băng','Phong','Ám'][HE4.indexOf(h)]});
 for(let i=1;i<32;i++){const he=HE4.slice(0,5).filter((h,j)=>i&(1<<j));if(he.length>=2)roots.push({pham:he.length===5?'ngu_hanh':he.length===2?'song':'tap',he,ten:he.length===5?'Ngũ hành':he.join(' + ')});}
 for(const d of tt.content.linhCan?.values()||[]){const pham=d.id.split('.').pop();if(!roots.some(x=>x.pham===pham))roots.push({pham,he:[],ten:d.ten});}
 const lc=sel(roots.map((v,j)=>[String(j),v.ten]));
 const stage=make('small');stage.style.cssText='width:100%';stage.textContent='Tư chất mới: ×2 → ×3 → ×5 → ×8 → ×12 → ×20; huyệt 20% → 100%. Chỉ mở vùng kinh mạch tương ứng cảnh giới.';sec.append(stage);
 nut('Khai linh căn',ctx=>doi4(tt,ctx,roots[+lc.value]));
 const tc=sel([['','Tự chọn thể chất theo linh căn'],...[...(tt.content.theChat?.values()||[])].map(t=>[t.id,t.ten])]);
 nut('Khai thể chất',ctx=>{
  const hs=ctx.run.nhanVat.linhCan.he;
  const t=tc.value||[...tt.content.theChat.values()].filter(x=>!x.challenge_only&&!x.huyet_mach).sort((a,b)=>diemThe(b,hs)-diemThe(a,hs))[0].id;
  return doi4(tt,ctx,null,t);
 });
 sec=parts[2];
 nut('Bách Nghệ Viên Mãn',ctx=>giaoDich473(tt,ctx,tmp=>max4(tt,tmp)));
 nut('Khôi phục chỉ số gốc',ctx=>{const n=ctx.run.nhanVat;const count=khoiPhuc45(n);if(coThe45(n))capMach45(tt,n);return count?'Đã sửa '+count+' chỉ số bất thường từ bản cũ.':'Chỉ số gốc bình thường, không thay đổi.';});
 sec=parts[3];
 title('Gia đình · Thế gia · Sư môn');
 const gl=sel(roots.map((x,i)=>[String(i),x.ten]));
 const gt=sel([['','Tự chọn thể chất theo linh căn'],...[...(tt.content.theChat?.values()||[])].map(t=>[t.id,t.ten])]);
 function batch(ctx,fn){
   let count=0,err=0,msg='';
   for(const [id,n] of Object.entries(ctx.run.npc||{}))if(n.song&&nguoiNha(ctx.run,id,n)){
     try{if(fn(id,n)!==false)count++;}catch(e){err++;msg=e.message;}
   }
   return 'Đã áp dụng cho '+count+' người.'+(err?' Bỏ qua '+err+' · '+msg:'');
 }
 nut('Khai linh căn đã chọn cho cả nhà',ctx=>batch(ctx,(id,n)=>{
  const x=roots[+gl.value];n.spiritRoot=fullRoot478({pham:x.pham,he:[...x.he]});n.rootProbed=true;
  if(x.pham===LC4)n.phamChat='thien_kieu';camOn(tt,ctx,id,'khai mở '+x.ten);
 }));
 nut('Khai thể chất cho cả nhà',ctx=>batch(ctx,id=>moThe(tt,ctx,id,gt.value)));
 const mode=sel([['max','Tối đa cảnh giới và tu vi'],['next','Tăng 1 tiểu cảnh giới'],['fill','Đầy tu vi tầng hiện tại']]);
 nut('Truyền công tất cả',ctx=>batch(ctx,id=>truyen42(tt,ctx,id,mode.value)));
 nut('Ban toàn bộ ngự linh cho cả nhà',ctx=>{const cache={};return batch(ctx,id=>tangNha42(tt,ctx,id,cache));});
 sec=parts[2];
 bangNang473(sec,tt);
 sec=parts[1];
 title('Nút nổi · Kéo để di chuyển, nhấn giữ để thu gọn');
 for(const [label,ids] of [['Thu/mở Dịch chuyển',['ntcm-di']],['Thu/mở Thù Hận',['ntcm-ke']],['Đặt lại vị trí',['ntcm-di','ntcm-ke','ntcm-main']]]){
   sec.append(tt.ui.kit.button({text:label,onClick:()=>{for(const id of ids)document.getElementById?.(id)?.[ids.length>1?'ntcmReset':'ntcmToggle']?.();}}));
 }
 title('Đan Bất Diệt · Mỗi người dùng một viên mỗi loại');
 DAN.forEach((key,j)=>{
  const name=j?'Bất Tử Đan':'Thọ Duyên Đan';
  sec=parts[1];nut('Uống '+name,ctx=>uong4(tt,ctx,'player',j)?'Đã uống '+name:'Đã có hiệu lực.');
  sec=parts[3];nut('Cho cả nhà dùng '+name,ctx=>batch(ctx,id=>uong4(tt,ctx,id,j)));
 });
 out.style.cssText='width:100%;white-space:pre-line';el.append(out);
}

function phai41(tt,ta){
 const path=ta?'ta':'chinh',list=[...(tt.content.schools?.values()||[])].filter(s=>!s.duong||s.duong===path);
 for(const [id,ten,side,tag,he] of phai470){
   if(side&&side!==path||list.some(v=>v.id==='school.'+id||v.id==='build.'+id))continue;
   const loc={...(tag?{tag:daoTags470[id]||[tag]}:{}),...(he?{he:[he]}:{})};
   list.push({id:'build.'+id,ten:ten+' đạo · phối đồ',loc,duong:side||undefined});
 }
 return list.sort((a,b)=>a.ten.localeCompare(b.ten,'vi'));
}
function hop41(t,s){
 if(!s||!t)return 0;
 const exact=dungDao470(t,s);if(exact>=3)return exact;
 const id=s.id.split('.').pop(),tags=[...dsDao(t.tag),...dsDao(t.vu_khi)],hs=dsDao(t.he);
 const fam=dsDao(t.ngu_linh?.loai);
 if(({ngu_thu:['thu','linh_thu'],khoi_loi:['khoi_loi'],co:['trung'],thi:['thi'],quy:['hon']})[id]?.some(v=>fam.includes(v)))return 3;
 if(dsDao(s.loc?.tag).some(v=>tags.includes(v))||tags.includes(id)||id==='am'&&t.instrument)return 3;
 const idx=dsDao(s.loc?.he).findIndex(v=>hs.includes(v));
 return idx===0?2:idx>0?1:0;
}
function nhom41(r,id,n,enemies){
 const groups=[],d=n.danhPhan;
 if((nguoiNha(r,id,n)&&!laDe(n))||r.family?.members?.includes(id)||n.generation>0)groups.push('Gia phả');
 if(laDe(n)||n.exMaster||['su_phu','su_ton','dong_mon','do_ton'].includes(d)||r.birth?.mentor?.id===id||r.tongMon?.slot&&n.theLuc===r.tongMon.slot)groups.push('Sư môn');
 if(enemies.has(id))groups.push('Kẻ thù');
 if(['bang_huu','tri_ky','ket_nghia'].includes(d)||n.soulmate)groups.push('Bạn bè');
 if(!n.chuaGap)groups.push('Người quen');
 return groups;
}
function den41(tt,id,key){
 let msg;
 tt.game.dev(ctx=>{
   const r=ctx.run,n=nguoiTrongKiep(r,id);
   if(!n?.song||key!==khoaNguoi(r,id))throw Error('NPC đã thay đổi hoặc qua đời. Mở lại danh sách.');
   msg=denNoi41(tt,ctx,n);
 });
 if(!msg)throw Error('Game chưa cho phép dịch chuyển.');
 return msg;
}
function dich41(tt){
 if(typeof document==='undefined'||!document.body)return;
 const make=t=>document.createElement(t),fab=make('button'),dialog=make('dialog'),top=make('div'),q=make('input'),filter=make('select'),list=make('div'),footer=make('div'),info=make('div');
 fab.id='ntcm-di';dialog.id='ntcm-ds';
 for(const e of [fab,dialog])document.getElementById?.(e.id)?.remove();
 fab.textContent='Dịch chuyển';fab.style.cssText='position:fixed;right:10px;bottom:calc(140px + env(safe-area-inset-bottom));z-index:9999;background:#204741;color:#fff0c4;border:1px solid #c7a15c;border-radius:8px;padding:8px 12px;cursor:pointer;font:bold 14px serif';
 dialog.style.cssText='width:min(480px,90vw);max-height:86dvh;overflow:auto;color:#392a1d;background:#f5edd7;border:1px solid #a78a53;border-radius:12px;padding:14px;box-shadow:0 10px 50px #0005;margin:auto';
 const button=(text,fn)=>{const b=make('button');b.textContent=text;b.onclick=fn;b.style.cssText='color:#342b21;background:#fff9e9;border:1px solid #ad976e;border-radius:6px;padding:7px;cursor:pointer;font:inherit';return b;};
 top.style.cssText=footer.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap';
 const title=make('strong');title.textContent='Thần Hành Vạn Lý';
 top.append(title,button('Đóng',()=>dialog.close()));
 for(const name of ['Tất cả NPC','Gia phả','Sư môn','Kẻ thù','Bạn bè','Người quen']){
  const o=make('option');o.value=o.textContent=name;filter.append(o);
 }
 q.placeholder='Tìm tên, không cần dấu';q.type='search';
 filter.style.cssText=q.style.cssText='padding:7px;background:#fffaf0;color:#352b20;border:1px solid #b39c73;border-radius:6px;max-width:100%';
 const bar=make('div');bar.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:10px 0';bar.append(filter,q);
 list.style.cssText='max-height:51dvh;overflow-y:auto;margin:6px 0';info.style.cssText='font-size:14px;line-height:1.5';
 let page=0,rows=[];
 function show(){
   list.textContent='';footer.textContent='';list.scrollTop=0;
   const ctx=tt.game.readCtx?.()||tt.state(),r=ctx?.run;
   if(!r?.nhanVat){info.textContent='Chưa vào kiếp.';return;}
   const pages=Math.max(1,Math.ceil(rows.length/24));page=Math.min(page,pages-1);
   info.textContent=rows.length+' người · Bấm vào tên để tới ngay.';
   for(const x of rows.slice(page*24,page*24+24)){
     const n=r.npc[x.id];if(!n||x.key!==khoaNguoi(r,x.id))continue;
     const slot=n.song&&viTriNguoi(tt,ctx,n),ok=!!slot&&ctx.world?.hasSlot?.(slot)!==false;
     const realm=tt.core.index.tenCanhGioi?.(n.canhGioi,n.tieuCanhGioi)||'Cảnh giới '+n.canhGioi;
     const rel=({dao_lu:'Đạo lữ',de_tu:'Đệ tử',su_phu:'Sư phụ',bang_huu:'Bằng hữu',tri_ky:'Tri kỷ',con:'Con',chau:'Cháu',ket_nghia:'Kết nghĩa',ke_thu:'Kẻ thù'})[n.danhPhan]||(n.exMaster?'Ân sư':x.groups[0])||'Chưa gặp';
     const where=!n.song?'Đã qua đời':ok?tenNoiDao(tt,ctx,slot):'Mất dấu';
     const b=button(n.ten+' · '+realm+'\n'+rel+' · '+where,()=>{
       try{const msg=den41(tt,x.id,x.key);dialog.close();tt.ui.toast(msg);}
       catch(e){info.textContent=e.message||String(e);}
     });
     b.disabled=!ok;b.style.cssText+=';display:block;width:100%;text-align:left;white-space:pre-line;line-height:1.45;margin:4px 0;opacity:'+(ok?1:.55);
     list.append(b);
   }
   const prev=button('Trước',()=>{page--;show()}),next=button('Sau',()=>{page++;show()});
   prev.disabled=!page;next.disabled=page>=pages-1;
   footer.append(prev,'Trang '+(page+1)+' / '+pages,next,button('Làm mới',draw));
 }
 function draw(){
   const r=tt.state()?.run;if(!r?.nhanVat)return;
   const enemies=new Set(ke4(tt,r).map(e=>e.id)),str=boDau(q.value);
   rows=[];page=0;
   for(const [id,n] of Object.entries(r.npc||{})){
     if(!n||!boDau(n.ten).includes(str))continue;
     const groups=nhom41(r,id,n,enemies);
     if(filter.value!=='Tất cả NPC'&&!groups.includes(filter.value))continue;
     rows.push({id,name:n.ten||id,key:khoaNguoi(r,id),groups,live:!!n.song});
   }
   rows.sort((a,b)=>b.live-a.live||a.name.localeCompare(b.name,'vi'));show();
 }
 q.oninput=filter.onchange=draw;
 fab.onclick=()=>{draw();dialog.showModal();q.focus();};
 dialog.append(top,bar,info,list,footer);document.body.append(fab,dialog);dong42(fab,"di","✥");
 const update=()=>{const r=tt.state()?.run;fab.hidden=!r?.nhanVat||!!r.tran;if(fab.hidden&&dialog.open)dialog.close();};
 theoDoi431(tt,'Dịch chuyển',fab,update);
}

function he42(n,school){
 const keys=dsDao(school?.loc?.he);
 if(keys.length)return keys;
 const intent=n.chosenIntent||n.mainIntent;
 return HE4.includes(intent)&&!school?[intent]:(n.linhCan?.he||n.spiritRoot?.he||[]);
}
function hopHe42(a,hs,t){
 const h=dsDao(t?.he).filter(v=>v!=='vo_sac');
 if(!hs.length||!h.length)return 1;
 if(h.some(v=>hs.includes(v)))return 4;
 if(h.some(v=>hs.some(x=>a.sinh?.(x,v)||a.sinh?.(v,x))))return 2;
 return h.some(v=>hs.some(x=>a.khac?.(x,v)||a.khac?.(v,x)))?-1:0;
}
function than42(tt,t){
 return !!t&&rankMon(tt,t.pham_cap)>=rankMon(tt,7);
}
function voHan42(tt,patch){
 const lib='character/kinh_mach';
 patch(lib,'khuonCua',fn=>function(c,n){
   if(n?.theChat===VH&&n.k455Khuon&&c?.theChat?.has(n.k455Khuon))
     return fn.call(this,c,{...n,theChat:n.k455Khuon});
   return fn.apply(this,arguments);
 });
 patch(lib,'theChatCua',fn=>function(c,n){
   const t=fn.apply(this,arguments),g=n?.theChat===VH&&c?.theChat?.get(n.k455Khuon);
   return coThe45(n)?theTheoCap45(t,n,g):t;
 });
 patch('familiar/capacity','familiarBagMax',fn=>function(n){
   return Math.max(fn.apply(this,arguments),n?.k455Bag||0);
 });
 patch('familiar/capacity','familiarBagRoom',fn=>function(n){
   return Math.max(fn.apply(this,arguments),(n?.k455Bag||0)-(n?.familiars?.length||0));
 });
}
function truyen42(tt,ctx,id,mode){
 const n=ctx.run.npc[id],i=tt.core.index,top=tt.core['balance/combat']?.REALM_MAX??5;
 let r=n.canhGioi,s=n.tieuCanhGioi||0;
 if(mode==='max'&&r<=top){r=top;s=3;}
 if(mode==='next'&&r<=top){
   if((r===0||s>=3)&&r<top){r++;s=0;}
   else if(r>0&&s<3)s++;
 }
 const cap=(tt.core['kernel/realms']?.tuViCan||i.tuViCan)(r,s);
 if(!Number.isFinite(cap)||cap<=0)throw Error('Chưa xác định được trần tu vi.');
 if(n.canhGioi!==r||n.tieuCanhGioi!==s)i.setNpcRealm(ctx,id,r,s);
 const x=ctx.run.npc[id];
 if(x.canhGioi!==r||x.tieuCanhGioi!==s)throw Error('Game chưa cho phép nâng cảnh giới.');
 x.tuVi=Math.max(cap,x.tuVi||0);
 return camOn(tt,ctx,id,'truyền công');
}
function dong42(b,key,icon){
 if(!b.addEventListener)return;
 const storage='ntcm.42.'+key;
 let pos={},drag=null,suppress=false;
 try{pos=JSON.parse(localStorage.getItem(storage)||'{}')||{};}catch{}
 const original=b.style.cssText;
 const label=()=>key==='mod'?'Nghịch Thiên Cải Mệnh':key==='di'?'Dịch chuyển':'Thù Hận';
 function store(){try{localStorage.setItem(storage,JSON.stringify(pos));}catch{}}
 function place(){
   b.style.cssText=original+';touch-action:none;user-select:none;white-space:nowrap;'+(pos.mini?'width:34px;height:34px;border-radius:50%;padding:0;font-size:18px;':'');
   b.textContent=pos.mini?icon:b.dataset.label||label();
   if(key==='mod'){
     b.textContent='';
     const puzzle='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path transform="rotate(35 16 16)" fill="none" stroke="#fff0c5" stroke-linejoin="round" stroke-width="2" d="M6 7H13C9 -1 23 -1 19 7H26V14C34 10 34 24 26 20V26H19C23 18 9 18 13 26H6V20C14 24 14 10 6 14Z"/></svg>';
     b.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(puzzle)+'")';
     b.style.backgroundSize='68%';b.style.backgroundPosition='center';b.style.backgroundRepeat='no-repeat';
   }
   b.title=(key==='mod'?label():b.dataset.label||label())+' · Kéo để di chuyển, nhấn giữ để thu gọn hoặc mở rộng';
   b.setAttribute('aria-label',b.title);
   if(Number.isFinite(pos.x)&&Number.isFinite(pos.y)){
     b.style.right=b.style.bottom='auto';
     b.style.left=Math.max(0,Math.min(pos.x,window.innerWidth-(b.offsetWidth||110)))+'px';
     b.style.top=Math.max(0,Math.min(pos.y,window.innerHeight-(b.offsetHeight||38)))+'px';
   }
 }
 const toggle=()=>{pos.mini=!pos.mini;place();store();};
 b.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   suppress=false;const rect=b.getBoundingClientRect();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,l:rect.left,t:rect.top};
   b.setPointerCapture?.(e.pointerId);
   drag.timer=setTimeout(()=>{if(drag&&!drag.moved){suppress=true;drag.held=true;toggle();}},520);
 });
 b.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||drag.held)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<6)return;
   clearTimeout(drag.timer);drag.moved=suppress=true;
   pos.x=drag.l+dx;pos.y=drag.t+dy;place();
 });
 const end=e=>{if(drag?.id===e.pointerId){clearTimeout(drag.timer);drag=null;store();}};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,end);
 b.addEventListener('click',e=>{if(suppress&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppress=false;}},true);
 b.addEventListener('contextmenu',e=>{e.preventDefault();if(!drag&&!suppress)toggle();});
 window.addEventListener?.('resize',place);
 b.ntcmLabel=t=>{b.dataset.label=t;place();};
 b.ntcmReset=()=>{pos={};store();place();};
 b.ntcmToggle=toggle;place();
}
function kho42(tt){
 const i=tt.core.index,c=tt.content;
 return ['linh_thu','trung'].flatMap(kind=>i.findFamiliarTemplates(c,kind,'',c.enemies.size+1).map(e=>({kind,e})));
}
function doiThu42(tt,n,pool){
 const hs=he42(n,n.k455Phai&&tt.content.schools?.get(n.k455Phai)||typeof n.school==='string'&&tt.content.schools?.get(n.school.startsWith('school.')?n.school:'school.'+n.school)),a=tt.core['character/kinh_mach']||{};
 const tc=tt.content.theChat?.get(n.constitution||n.theChat);
 const score=t=>{
   const e=t.e,h=dsDao(e.he);
   const power=dsDao(e.chieu).map(id=>tt.content.chieuDich?.get(id)).filter(Boolean).reduce((s,v)=>s+Math.log2(1+Math.max(0,soDao(v.uy)))/(1+soDao(v.hoi)*.1),0);
   return 22*hopHe42(a,hs,e)+(tc?diemThe(tc,h):0)+soDao(e.canh_gioi)*14+soDao(e.tieu_canh_gioi)*2+power+(e.muc==='boss'?24:e.muc==='elite'?10:0)+soDao(e.ngu_linh?.do_kho)*4;
 };
 const scores=new Map(pool.map(t=>[t,score(t)]));
 return [...pool].sort((a,b)=>scores.get(b)-scores.get(a));
}
function tangNha42(tt,ctx,id,cache={}){
 const n=ctx.run.npc[id];
 if(!n?.song||!nguoiNha(ctx.run,id,n))throw Error('Chỉ ban cho người nhà và môn đồ còn sống.');
 if(ctx.run.tran)throw Error('Hãy kết thúc trận trước khi ban ngự linh.');
 const b=tt.core['balance/familiar']||{},max=b.NPC_FAMILIAR_KEEP||3;
 if(!cache.pool){
   const copy={...ctx.run.nhanVat,familiars:[],petSlot:null,familiarSlots:[],canhGioi:tt.core['balance/combat']?.REALM_MAX||5};
   const tmp={...ctx,run:{...ctx.run,nhanVat:copy},content:tt.content};
   nguLinhDao(tt,tmp,{ta:false,pet:{}},[],true);
   cache.pool=copy.familiars.map(f=>({kind:f.kind,e:tt.content.enemies.get(f.template),f}));
 }
 const ranked=doiThu42(tt,n,cache.pool),order=[];
 for(const k of ['linh_thu','trung']){const t=ranked.find(t=>t.kind===k);if(t)order.push(t);}
 for(const t of ranked)if(!order.includes(t))order.push(t);
 const old=[...(n.familiars||[]),...(n.k455DuBi||[])];
 const all=order.map((t,j)=>{
   const idx=old.findIndex(f=>f.kind===t.kind&&f.template===t.e.id),prior=idx>=0?old.splice(idx,1)[0]:null;
   const f=saoMach(t.f);f.id=prior?.id||'ntcm.'+id+'.'+t.kind+'.'+t.e.id;
   if(prior?.name)f.name=prior.name;
   if(prior?.from)f.from=prior.from;
   if(prior?.studied)f.studied=prior.studied;
   return f;
 });
 if(!all.length)throw Error('Chưa có ngự linh.');
 const active=[],reserve=[];
 for(const f of all.concat(old)){
   if(active.length<max&&(f.kind!=='linh_thu'||!active.some(x=>x.kind==='linh_thu')))active.push(f);
   else reserve.push(f);
 }
 n.familiars=active;n.k455DuBi=reserve;n.familiarWake??=ctx.run.nam;n.familiarWant??=ctx.run.nam;
 return camOn(tt,ctx,id,'ban ngự linh')+' · '+active.length+' ra trận, '+reserve.length+' dự bị.';
}
function doiDuBi42(n,id){
 const kho=n.k455DuBi||[],ds=n.familiars||[],j=kho.findIndex(f=>f.id===id);
 if(j<0)throw Error('Hãy chọn lại con dự bị.');
 const f=kho[j],i=ds.findIndex(x=>x.kind===f.kind);
 if(i<0)throw Error('Không có ô cùng loại để đổi.');
 const old=ds[i];ds[i]=f;kho[j]=old;
 return 'Đã đổi ngự linh cho '+n.ten+'.';
}

const dangXu43=new WeakSet();
function dungQua43(tt,ctx,id,j){
 const n=ctx.run.npc?.[id];
 if(!n?.song||n.k455Dan&(1<<j))return false;
 n.k455Dan=(n.k455Dan||0)|(1<<j);
 if(j===0)n.extraLifespan=Math.max(1e12,n.extraLifespan||0);
 const text=n.ten+' đã dùng '+tt.content.items.get(DAN[j]).ten+'.';
 ghiTinDao(ctx.run,text);tt.ui.toast(text);return true;
}
function gan43(tt,patch){
 const lib='character/npc_items';
 patch(lib,'npcItemUse',fn=>function(ctx,id,n,it){
   const j=DAN.indexOf(it?.id);
   if(j<0)return fn.apply(this,arguments);
   const used=!!(n.k455Dan&(1<<j)),preview=used?'đã có hiệu lực':'sử dụng ngay · '+(j?'hồi sinh trong chiến đấu':'trường sinh');
   return {single:true,branch:'use',preview,parts:[{preview,log:n.ten+' đã dùng '+it.ten,apply:()=>dungQua43(tt,ctx,id,j)}],stackable:false,maxCount:used?0:1};
 });
 patch(lib,'npcReceiveItem',fn=>function(ctx,id,it,qty=1){
   const j=DAN.indexOf(it?.id);
   if(j<0)return fn.apply(this,arguments);
   const used=qty>0&&dungQua43(tt,ctx,id,j);
   return {branch:'use',lines:used?[ctx.run.npc[id].ten+' đã uống '+it.ten+'.']:[]};
 });
 for(const [m,k] of [['character/place_social','giftChoices'],['character/npc_interact','giftView']]){
   patch(m,k,fn=>function(ctx,loc){
     const view=fn.apply(this,arguments);
     if(!view?.options)return view;
     const n=ctx.run.npc?.[view.npc||loc?.id];
     return {...view,options:view.options.map(o=>{
        const j=DAN.indexOf(o.itemId);if(j<0)return o;
        const used=!!(n?.k455Dan&(1<<j));
        return {...o,use:used?'đã dùng, hiệu lực vĩnh viễn':'sử dụng ngay',single:true,stackable:false,maxCount:used?0:1};
     })};
   });
 }
 for(const [module,key,place] of [['character/place_social','giftTo',true],['character/npc_interact','giveGift',false]]){
   patch(module,key,fn=>function(ctx,target,item,qty){
     const j=DAN.indexOf(item);if(j<0)return fn.apply(this,arguments);
     const id=place?target?.kind==='npc'&&target.id:target;
     const n=ctx.run.npc?.[id];
     if(n?.k455Dan&(1<<j)){
       const msg=n.ten+' đã dùng loại đan này.';tt.ui.toast(msg);
       return place?{ok:false,reason:'full',lines:[msg],effects:[]}:msg;
     }
     const result=fn.call(this,ctx,target,item,1);
     const who=id||result?.npcId;
     if((place?result?.ok:!result)&&who)dungQua43(tt,ctx,who,j);
     return result;
   });
 }
 for(const k of ['endureCheck','unyieldingCheck']){
   patch('combat/familiarPassive',k,fn=>function(s,b){
     if(!s.pvp&&!s.spectate&&s.dich?.includes(b)){
       b.undying=false;b.endureUsed=true;
       return k==='endureCheck'?false:undefined;
     }
     return fn.apply(this,arguments);
   });
 }
 patch('combat/trait','tryTraitEscape',fn=>function(s,d){
   if(s.req?.k455Dich&&s.dich?.includes(d))return false;
   return fn.apply(this,arguments);
 });
 patch('combat/combat','xongTran',fn=>function(ctx){
   const s=ctx.run.tran,req=s?.req;
   const won=req?.k455Dich?.length&&s.ketThuc==='thang'&&!s.nhanThua;
   const out=fn.apply(this,arguments);
   if(won&&!ctx.run.tran&&!req.k455DaXu)ketThuc4(tt,ctx,req);
   return out;
 });
}
function ketThuc4(tt,ctx,req){
 if(req.k455DaXu)return;
 const r=ctx.run,ids=new Set(req.k455Dich),so=soDaoKy(r,true),dead=new Set();
 const kill=tt.core['character/npc']?.npcGiet||tt.core.index.npcGiet;
 if(!kill){tt.ui.toast('Không tìm thấy lệnh kết liễu. Đã giữ danh sách.');return;}
 req.k455DaXu=true;
 for(const id of ids){
   const n=r.npc?.[id];
   if(n?.song){
     dangXu43.add(n);
     try{kill(ctx,id);}catch(err){console.warn('Báo thù',id,err);}
     finally{dangXu43.delete(n);}
   }
   if(!r.npc?.[id]?.song){
     dead.add(id);if(so.xong)delete so.xong[id];if(so.an)delete so.an[id];
   }
 }
 so.ke=so.ke.filter(e=>!dead.has(e.id));
 if(r.grudges)r.grudges=r.grudges.filter(e=>!dead.has(e.npc));
 const msg='Báo thù · '+dead.size+'/'+ids.size+' mục tiêu đã chết.'+(dead.size<ids.size?' Người còn sống vẫn có trong bảng.':'');
 ghiTinDao(r,msg);tt.ui.toast(msg);
}
function muc43(el){
 const make=t=>document.createElement(t);
 const list=['Tư Chất','Tài Nguyên','Viên Mãn','Ban Thưởng'];
 return list.map((name,i)=>{
   const d=make('details'),title=make('summary'),body=make('div');
   title.textContent=(i+1)+'. '+name;
   title.style.cssText='cursor:pointer;font:bold 18px Georgia,serif;color:#7c241d;padding:12px 10px;background:#eddfbf';
   d.style.cssText='border:1px solid #af9064;border-radius:7px;margin:7px 0;overflow:hidden';
   body.style.cssText='padding:8px;min-width:0;overflow-wrap:anywhere;line-height:1.45';
   d.append(title,body);el.append(d);return body;
 });
}
function menu43(tt,mount){
 if(typeof document==='undefined'||!document.body)return;
 const make=t=>document.createElement(t),b=make('button'),panel=make('section'),head=make('div'),body=make('div'),close=make('button'),style=make('style');
 panel.id='ntcm43';b.id='ntcm-main';
 for(const e of [panel,b])document.getElementById(e.id)?.remove();
 style.textContent='#ntcm43[hidden],#ntcm-main[hidden]{display:none!important} #ntcm43 *{box-sizing:border-box;max-width:100%} #ntcm43 :is(button,input,select){margin:3px 1px;padding:7px 9px;border:1px solid #ad915e;border-radius:5px;background:#fff8e8;color:#432719;font:inherit;white-space:normal} #ntcm43 button{cursor:pointer} #ntcm43 button:disabled{opacity:.5} #ntcm43 button:active{background:#ecd8ac}';
 panel.style.cssText='position:fixed;z-index:10000;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));width:min(480px,calc(100vw - 16px));max-height:75vh;max-height:75dvh;overflow:auto;overscroll-behavior:contain;background:#faf1dc;color:#39281b;font:15px Georgia,serif;border:2px solid #885139;border-radius:10px;box-shadow:0 6px 35px #28140566';
 head.style.cssText='position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:5px 11px;color:#771e18;background:#f6e9ce;z-index:2;border-bottom:1px solid #c4a676;font-weight:bold';
 body.style.cssText='padding:4px 9px 10px';
 close.textContent='✕';close.onclick=()=>{panel.hidden=true;};
 head.append('Nghịch Thiên Cải Mệnh · 4.9.0',close);panel.append(style,head,body);panel.hidden=true;
 b.textContent='命';b.dataset.label='命';
 b.style.cssText='position:fixed;right:10px;bottom:calc(17px + env(safe-area-inset-bottom));border-radius:50%;width:48px;height:48px;background:#821e16;color:#ffedc0;box-shadow:0 2px 9px #0004;border:2px solid #d8b679;font:bold 25px serif;cursor:pointer;z-index:10001';
 document.body.append(panel,b);dong42(b,'mod','命');
 let cleanup,stamp;
 b.onclick=()=>{
   if(!panel.hidden){panel.hidden=true;return;}
   const r=tt.state()?.run;if(!r?.nhanVat)return;
   const life=JSON.stringify([r.seed,r.kiep]);
   if(stamp!==life){cleanup?.();body.textContent='';cleanup=mount(body,tt);stamp=life;}
   panel.hidden=false;
 };
 const update=()=>{
   const r=tt.state()?.run;b.hidden=!r?.nhanVat||!!r.tran;
   if(b.hidden||stamp!==JSON.stringify([r?.seed,r?.kiep]))panel.hidden=true;
 };
 theoDoi431(tt,'Menu',b,update);
}

const UPDATE45={
  id:'kiep455_chi_so',version:'4.9.0',
  repo:'https://github.com/manhvile/Nghich-Thien-Cai-Menh',
  raw:'https://raw.githubusercontent.com/manhvile/Nghich-Thien-Cai-Menh/main/',
  pub:'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE9k7T04qSFAuyc5TjqiR0YfHMwUcUZuXKmcNuZL5EQSnyYvP/Td0GHTVe/smRKZBgHgXAv/3g3kIZBjrOcPfIgQ=='
};
const enc45=new TextEncoder(),dec45=new TextDecoder();
let checking45=false;
function ver45(v){if(typeof v!=='string'||!/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/.test(v))throw Error('Phiên bản không hợp lệ.');return v.split('.').map(Number);}
function newer45(a,b){const x=ver45(a),y=ver45(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;}
function payload45(m){
 if(m?.id!==UPDATE45.id)throw Error('ID mod cập nhật không đúng.');
 ver45(m.version);
 if(!/^[a-f0-9]{64}$/.test(m.main_sha256)||!/^[a-f0-9]{64}$/.test(m.yaml_sha256))throw Error('Mã kiểm tra không hợp lệ.');
 return [m.id,m.version,m.main_sha256,m.yaml_sha256].join('\n')+'\n';
}
function bytes45(b64){return Uint8Array.from(atob(b64),v=>v.charCodeAt(0));}
async function verify45(m){
 if(!globalThis.crypto?.subtle)throw Error('Trình duyệt không hỗ trợ kiểm tra chữ ký.');
 const data=enc45.encode(payload45(m)),sig=bytes45(m.signature||'');
 if(sig.length!==64)throw Error('Thiếu chữ ký hợp lệ.');
 const key=await crypto.subtle.importKey('spki',bytes45(UPDATE45.pub),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,data))throw Error('Chữ ký không hợp lệ. Giữ nguyên bản hiện tại.');
 return m;
}
async function sha45(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');}
async function fetch45(path,max){
 if(!/^(update\.json|releases\/v\d+\.\d+\.\d+\/(main\.js|mod\.yaml))$/.test(path))throw Error('Đường dẫn cập nhật không hợp lệ.');
 const ab=new AbortController(),timer=setTimeout(()=>ab.abort(),20000);
 try{
   const response=await fetch(UPDATE45.raw+path,{signal:ab.signal,credentials:'omit',cache:'no-store',redirect:'error'});
   if(!response.ok)throw Error(response.status===404?'Kho chưa đăng bản cập nhật.':'GitHub trả lỗi '+response.status);
   const length=Number(response.headers.get('content-length')||0);if(length>max)throw Error('Tệp quá lớn.');
   const a=new Uint8Array(await response.arrayBuffer());if(a.length>max)throw Error('Tệp quá lớn.');return a;
 }finally{clearTimeout(timer);}
}
async function findUpdate45(){
 const raw=await fetch45('update.json',16384),m=await verify45(JSON.parse(dec45.decode(raw)));
 if(!newer45(m.version,UPDATE45.version))return null;
 return m;
}
async function getUpdate45(m){
 await verify45(m);
 if(!newer45(m.version,UPDATE45.version))throw Error('Không phải bản mới.');
 const prefix='releases/v'+m.version+'/';
 const [js,yaml]=await Promise.all([fetch45(prefix+'main.js',4*1024*1024),fetch45(prefix+'mod.yaml',64*1024)]);
 if(await sha45(js)!==m.main_sha256||await sha45(yaml)!==m.yaml_sha256)throw Error('Mã kiểm tra tệp không trùng chữ ký.');
 const y=dec45.decode(yaml);
 if(!/^id:\s*kiep455_chi_so\s*$/m.test(y)||!new RegExp('^version:\\s*'+m.version.replace(/\./g,'\\.')+'\\s*$','m').test(y))throw Error('Manifest của gói không khớp.');
 return {js,yaml};
}
function db45(name,store,create=false){
 return new Promise((ok,no)=>{
   const req=indexedDB.open(name),timer=setTimeout(()=>no(Error('Kho mod không phản hồi.')),5000);
   req.onupgradeneeded=()=>{
     if(create&&!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store,{keyPath:'id'});
     else if(!create)req.transaction.abort();
   };
   req.onsuccess=()=>{clearTimeout(timer);const d=req.result;if(!d.objectStoreNames.contains(store)){d.close();no(Error('Game đã đổi cấu trúc lưu mod. Hãy cài ZIP bằng trình quản lý mod.'));}else ok(d);};
   req.onerror=()=>{clearTimeout(timer);no(req.error||Error('Không mở được kho mod.'));};
   req.onblocked=()=>{clearTimeout(timer);no(Error('Kho mod đang bận.'));};
 });
}
async function io45(name,store,what,value,create=false){
 const db=await db45(name,store,create);
 try{
   return await new Promise((ok,no)=>{
     const tran=db.transaction(store,what==='get'?'readonly':'readwrite'),obj=tran.objectStore(store);
     const req=what==='get'?obj.get(value):obj.put(value);
     let data;req.onsuccess=()=>{data=req.result;};
     tran.oncomplete=()=>ok(data);tran.onerror=()=>no(tran.error||req.error);tran.onabort=()=>no(tran.error||req.error||Error('Không ghi được.'));
   });
 }finally{db.close();}
}
function fileKey45(o,k){
 const matches=Object.keys(o||{}).filter(v=>v===k||v.endsWith('/'+k));if(matches.length!==1)throw Error('Cấu trúc gói mod đã đổi. Hãy cài ZIP thủ công.');return matches[0];
}
function like45(old,bytes){
 if(old instanceof Blob)return new Blob([bytes],{type:old.type});
 if(old instanceof ArrayBuffer)return bytes.slice().buffer;
 if(ArrayBuffer.isView(old))return bytes.slice();
 throw Error('Định dạng tệp trong kho mod đã đổi.');
}
function idle45(tt){const r=tt.state?.()?.run;return !r?.tran&&!r?.active;}
function notify45(){try{navigator.serviceWorker?.controller?.postMessage({type:'mod-changed',id:UPDATE45.id});}catch(_){}}
async function applyUpdate45(tt,m){
 if(!idle45(tt))throw Error('Hãy kết thúc trận hoặc sự kiện trước.');
 const next=await getUpdate45(m);
 const old=await io45('tu-tien-mods','mods','get',UPDATE45.id);
 if(!old||old.id!==UPDATE45.id||old.version!==UPDATE45.version)throw Error('Bản mod trong kho đã thay đổi. Hãy tải lại game.');
 const main=fileKey45(old.files,'main.js'),yaml=fileKey45(old.files,'mod.yaml');
 const record={...old,version:m.version,updatedAt:Date.now(),files:{...old.files,[main]:like45(old.files[main],next.js),[yaml]:like45(old.files[yaml],next.yaml)}};
 if(!idle45(tt))throw Error('Game đang bận. Chưa thay đổi mod.');
 // Backup first. Abort update if backup cannot be committed.
 await io45('ntcm-update-backup','backup','put',old,true);
 const check=await io45('tu-tien-mods','mods','get',UPDATE45.id);
 if(check?.version!==old.version||check?.updatedAt!==old.updatedAt||!idle45(tt))throw Error('Kho mod vừa thay đổi, chưa cài.');
 await io45('tu-tien-mods','mods','put',record);
 notify45();
 return 'Đã cài '+m.version+' và giữ bản '+old.version+'. Hãy lưu rồi tải lại game.';
}
async function restoreUpdate45(tt){
 if(!idle45(tt))throw Error('Hãy kết thúc trận hoặc sự kiện trước.');
 const old=await io45('ntcm-update-backup','backup','get',UPDATE45.id,true);
 if(!old?.files||old.id!==UPDATE45.id)throw Error('Chưa có bản sao lưu cập nhật.');
 fileKey45(old.files,'main.js');fileKey45(old.files,'mod.yaml');
 await io45('tu-tien-mods','mods','put',{...old,updatedAt:Date.now()});
 try{localStorage.setItem('ntcm:auto45','0');}catch(_){}
 notify45();return 'Đã khôi phục '+old.version+'. Hãy lưu rồi tải lại game.';
}
function auto45(){try{return localStorage.getItem('ntcm:auto45')==='1'}catch{return false;}}
function scheduleUpdate45(tt){
 if(!auto45()||checking45)return;
 setTimeout(async()=>{
   if(!auto45()||checking45||!idle45(tt))return;
   checking45=true;
   try{const m=await findUpdate45();if(m&&idle45(tt)){const msg=await applyUpdate45(tt,m);tt.ui.toast(msg);}}
   catch(e){console.warn('[NTCM cập nhật]',String(e));}
   finally{checking45=false;}
 },3000);
}
function bangUpdate45(el,tt){
 const panel=document.createElement('section'),status=document.createElement('div'),auto=document.createElement('input'),label=document.createElement('label');
 panel.style.cssText='padding:8px;border:1px solid #a99870;border-radius:7px;display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
 status.style.cssText='width:100%;white-space:pre-wrap';status.textContent='Phiên bản '+UPDATE45.version+' · GitHub: manhvile/Nghich-Thien-Cai-Menh';
 auto.type='checkbox';auto.checked=auto45();auto.onchange=()=>{try{localStorage.setItem('ntcm:auto45',auto.checked?'1':'0');}catch(e){auto.checked=false;status.textContent='Không ghi được tùy chọn.';}if(auto.checked)scheduleUpdate45(tt);};
 label.append(auto,' Tự tải bản có chữ ký khi khởi động (tải lại game để dùng)');
 let latest=null;
 const run=fn=>async()=>{if(checking45)return;checking45=true;try{status.textContent='Đang kiểm tra / tải dữ liệu…';status.textContent=await fn();}catch(e){status.textContent='Cập nhật chưa thực hiện: '+String(e?.message||e);}finally{checking45=false;install.disabled=!latest;}};
 const btn=(text,fn)=>tt.ui.kit.button({text,onClick:run(fn)});
 const install=btn('Cài bản đã xác thực',async()=>{if(!latest)throw Error('Hãy kiểm tra cập nhật trước.');const msg=await applyUpdate45(tt,latest);latest=null;return msg;});
 install.disabled=true;
 panel.append(status,label,btn('Kiểm tra cập nhật',async()=>{latest=null;latest=await findUpdate45();return latest?'Có bản '+latest.version+' · Chữ ký hợp lệ. Bấm cài để tải.':'Đang dùng phiên bản mới nhất.';}),install,btn('Khôi phục bản trước',()=>restoreUpdate45(tt)));
 el.append(panel);
}

const he460={
 kim:['sunder','Phá giáp','can_cot','empower'],moc:['poison','Độc mộc','ngo_tinh','regen'],
 thuy:['slow','Trì hoãn','than_thuc','cleanse'],hoa:['burn','Thiêu đốt','khi_van','empower'],
 tho:['shieldBreak','Phá thuẫn','can_cot','reflect'],loi:['sunder','Lôi kích','than_phap','charge'],
 bang:['chill','Băng phong','than_thuc','endure'],phong:['slow','Phong tỏa','than_phap','haste'],
 am:['decay','Ăn mòn','dao_tam','afterimage'],vo_sac:['bleed','Hỗn nguyên','ngo_tinh','cleanse']
};
const role460=['Trảm kích','Khống trận','Hồi nguyên','Hộ đạo','Dưỡng đạo','Huyết sát','Ma trận','Nhiếp hồn','Ma giáp','Phệ nguyên'];
function thietKe460(h,j,size,old=false){
 const [status,element,stat,support]=he460[h]||he460.vo_sac,m=size===2;
 const ef=(kind,ratio,chance=1,turns=2,scope)=>({kind,turns,chance,...ratio==null?{}:{ratio},...scope?{scope}:{}});
 const hostile=kind=>ef(kind,.2+(m?.08:0),.7,m?3:2);
 const helpful=()=>support==='cleanse'?ef(support,null,1,1,'self'):support==='haste'?ef('haste',null,1,1,'self'):ef(support,.24+(m?.06:0),1,m?3:2,'self');
 const first=old?.72:1, scale=m?1.58:1;
 const pass={},c={uy:1,phi:m?3:1,hoi:m?2:1,dang:'cong'};
 switch(j){
 case 0:pass.phap_luc=.28*scale;Object.assign(c,{uy:2.25*scale,pierce:m?.4:.22,effects:[hostile(status)]});break;
 case 1:pass.ho_the=.25*scale;Object.assign(c,{dang:'khong_che',uy:1.3*scale,controlChance:m?.9:.7,controlTurns:m?2:1,scope:m?'all':'spread',effects:[hostile(status)]});break;
 case 2:pass.khi_huyet=.32*scale;Object.assign(c,{dang:'hoi_phuc',uy:1.45*scale,scope:m?'allies':'weakest',effects:[ef('regen',m?.32:.22,1,m?3:2,m?'allies':'self'),helpful()]});break;
 case 3:pass.ho_the=.38*scale;Object.assign(c,{dang:'thu',uy:1.55*scale,shieldTurns:m?3:2,scope:m?'allies':'self',effects:[helpful(),ef('endure',.2,1,2)]});break;
 case 4:pass.toc_do=.34*scale;pass.dot_pha=.08*scale;pass.chi_so={[stat]:m?8:4};Object.assign(c,{dang:'thu',uy:.85*scale,hoi:3,effects:[helpful()]});break;
 case 5:pass.phap_luc=.32*scale;Object.assign(c,{uy:2.15*scale,pierce:m?.28:.12,effects:[ef('bleed',m?.36:.25,.85,3),hostile(status)]});break;
 case 6:pass.khang_tam_ma=.20*scale;Object.assign(c,{uy:1.25*scale,scope:m?'all':'spread',effects:[hostile(status),ef('decay',m?.28:.2,.8,3)]});break;
 case 7:pass.chi_so={[stat]:m?10:5};Object.assign(c,{dang:'khong_che',uy:1.05*scale,controlChance:m?.95:.75,controlTurns:m?2:1,effects:[ef('steal',null,.75,1),hostile(status)]});break;
 case 8:pass.khi_huyet=.26*scale;pass.ho_the=.26*scale;Object.assign(c,{dang:'thu',uy:1.4*scale,shieldTurns:m?3:2,effects:[ef('reflect',m?.38:.25,1,2),helpful()]});break;
 case 9:pass.toc_do=.21*scale;pass.phap_luc=.18*scale;Object.assign(c,{uy:1.85*scale,hoi:m?3:2,effects:[ef('steal',null,.9,1),hostile(status)]});break;
 }
 pass.chi_so={...(pass.chi_so||{}),[stat]:Math.max(pass.chi_so?.[stat]||0,m?5:2)};
 if(h==='kim')pass.vu_khi_uy={kiem:.12*scale};
 if(h==='moc')pass.khi_huyet=(pass.khi_huyet||0)+.08*scale;
 if(h==='thuy')pass.khang_tam_ma=(pass.khang_tam_ma||0)+.09*scale;
 if(h==='hoa')pass.phap_luc=(pass.phap_luc||0)+.07*scale;
 if(h==='tho')pass.ho_the=(pass.ho_the||0)+.09*scale;
 if(h==='loi'&&c.dang==='cong')c.pierce=Math.min(.5,(c.pierce||0)+.1);
 if(h==='bang'&&c.dang==='khong_che')c.controlChance=Math.min(1,c.controlChance+.05);
 if(h==='phong')c.hoi=Math.max(0,c.hoi-1);
 if(h==='am')pass.khang_tam_ma=(pass.khang_tam_ma||0)+.045*scale;
 if(h==='vo_sac')pass.toc_do=(pass.toc_do||0)+.045*scale;
 if(c.scope==='self')delete c.scope;
 const eff=new Map();for(const e of c.effects||[]){const k=e.kind+'|'+(e.scope||'');const z=eff.get(k);if(!z||(e.ratio||0)*(e.chance||1)*e.turns>(z.ratio||0)*(z.chance||1)*z.turns)eff.set(k,e);}c.effects=[...eff.values()];
 c.uy=Number((c.uy*first).toFixed(3));
 for(const [k,v] of Object.entries(pass))if(typeof v==='number')pass[k]=Number((v*first).toFixed(3));
 return {bi_dong:pass,chieu:c,linh_luc:(old?2.5:3.5)*(m?1.65:1),desc:role460[j]+' · '+element+' · '+(m?'Hai ô, mạnh hơn nhưng tốn khí và hồi lâu hơn.':'Một ô, tiết kiệm kinh mạch.')};
}

// v4.6: các tính năng độc lập với Viên Mãn tu vi.
function cauTuChan460(tt,orig,ctx,ref){
 const first=orig.call(this,ctx,ref);
 if(!first)return first;
 const r=ctx?.run,p=r?.nhanVat;
 const find=tt.core?.['character/npc_effects']?.findNpc;
 let id;try{id=typeof find==='function'?find(ctx,ref):r?.npc?.[ref]?ref:ctx?.enc?.vars?.[ref];}catch(_){return first;}
 const n=r?.npc?.[id];
 if(!n||n.danhPhan!=='dao_lu'||chanQuanHe(tt,r,n))return first;
 // Kiểm tra lại bằng nhân vật sao chép; chỉ bỏ giới hạn tuổi cao, không thay tuổi thật,
 // không bỏ bất kỳ điều kiện nào khác (ở gần, đủ tuổi, đang mang thai, hồi chiêu...).
 const female=p.gioiTinh==='nu',age=female?p.tuoi:r.nam-n.namSinh;
 if(!Number.isFinite(age)||age<=18)return first;
 const shadow={...r,nhanVat:female?{...p,tuoi:18}:p,npc:female?r.npc:{...r.npc,[id]:{...n,namSinh:r.nam-18}}};
 try{return orig.call(this,Object.assign(Object.create(Object.getPrototypeOf(ctx)),ctx,{run:shadow}),ref);}catch(_){return first;}
}
function craftOdds490(value,master,grade,tool=null){
 if(!value||!master&&!tool)return value;
 const out={...value},shift=(key,to,f)=>{const src=Math.max(0,Number(out[key])||0),q=src*f;out[key]=src-q;out[to]=(Number(out[to])||0)+q;};
 if(tool){if(tool==='luyen_bao')shift('hong_nang','trung',.5);else{shift('hong_nang','trung',.25);shift('hong','trung',.25);}if(tool!=='luyen_dan'&&Number(out.thuong)>0)shift('trung','thuong',.25);}
 if(master){const low=Number(grade)<=4;shift('hong_nang','trung',low?1:.8);shift('hong','trung',low?1:.8);if(low||Number(out.thuong)>0){shift('ha','thuong',low?1:.5);shift('trung','thuong',low?1:.5);}}
 return out;
}
function gan460(tt,mod){
 const nv=()=>{try{return tt.state()?.run?.nhanVat;}catch(_){return null;}};
 const p=(path,key,wrap)=>thu431('4.6 · '+key,()=>patch431(tt,mod,'core/'+path,key,wrap));
 // Hồi chiêu chính thức của game, không sửa namSinh hoặc conceiveYear.
 thu431('Cầu tự · hồi chiêu',()=>mod.setBalance({'family.CONCEIVE_COOLDOWN':1}));
 p('character/family','conceiveBlock',orig=>function(ctx,ref){return cauTuChan460.call(this,tt,orig,ctx,ref);});
 thu431('Tay nghề và bảo cụ',()=>mod.modify('craftDistribution',input=>{
   const n=nv();if(!n)return input.value;
   const worn=n.trangBi?.[input.profession]==='item.k455_bd_slot_'+input.profession;
   return craftOdds490(input.value,!!n.k455BachNghe460,input.grade,worn?input.profession:null);
 }));
 thu431('Càn Khôn Hoàn · giá',()=>mod.modify('price',input=>nv()?.trangBi?.tru_vat==='item.k455_bd_slot_tru_vat'?input.value*(input.side==='buy'?.8:1.2):input.value));
 p('progress/craft_base','batchMaterials',orig=>function(dp,choice){
   const out=orig.apply(this,arguments);const n=nv(),profession=dp?.nghe;
   if(out instanceof Map&&profession&&n?.trangBi?.[profession]==='item.k455_bd_slot_'+profession){return new Map([...out].map(([id,num])=>[id,Math.max(1,Math.ceil(num*.7))]));}return out;
 });
 p('character/bag','fireSkillFactor',orig=>function(n,c,he){const v=orig.apply(this,arguments);return n?.fire?.refined&&n.fire.id==='item.k455_bd_slot_di_hoa'&&dsDao(he).some(h=>dsDao(c?.items?.get(n.fire.id)?.he).includes(h))?v*1.25:v;});
 p('progress/fire','devourFire',orig=>function(ctx){const before=ctx?.run?.nhanVat,old=Number(before?.fireToxin)||0,on=before?.fire?.id==='item.k455_bd_slot_di_hoa';const v=orig.apply(this,arguments),n=ctx?.run?.nhanVat;if(on&&n&&Number(n.fireToxin)>old)n.fireToxin=old+Math.ceil((n.fireToxin-old)*.5);return v;});
 p('progress/crafting','runCraft',orig=>function(ctx,choice,venue,made){
   const n=ctx?.run?.nhanVat;if(n?.trangBi?.che_phu!=='item.k455_bd_slot_che_phu'||(ctx?.content?.recipes||ctx?.content?.donPhuong)?.get(choice?.dp)?.nghe!=='che_phu'||typeof tt.core.index?.giveItem!=='function')return orig.apply(this,arguments);
   const list=Array.isArray(made)?made:[],start=list.length,v=orig.call(this,ctx,choice,venue,list);
   // Native made list identifies exact variants actually produced. No bonus for failed batches or unknown results.
   const successes=Array.isArray(v)?v.filter(x=>['ha','trung','thuong','cuc'].includes(x)).length:0,outputs=list.slice(start);
   if(!successes||!outputs.length||!outputs.every(x=>Array.isArray(x)&&ctx.content.items.get(x[0])?.loai==='phu_luc'))return v;
   if(outputs.length===successes||outputs.length===1){for(let j=0;j<outputs.length;j++){const bonus=2*(outputs.length===1?successes:1),id=outputs[j][0];tt.core.index.giveItem(ctx,id,bonus);list[start+j]=[id,Number(outputs[j][1])+bonus];}}
   return v;
 });
 p('encounter/quest_mode/index','createMini',orig=>function(ctx){
   const out=orig.apply(this,arguments);
   if(!ctx?.run?.nhanVat?.k455BachNghe460||!out?.data)return out;
   return nangMini460(tt,out);
 });
}
function nangMini460(tt,m){
 const d=m.data,b=tt.core||{};
 const cap=(path,key,fallback,plus=0)=>{const a=b[path]?.[key];return Array.isArray(a)?a.length+plus:fallback;};
 if(Number.isFinite(m.mySkill))m.mySkill=10;
 switch(m.kind){
 case 'fishing':d.senseTier=cap('balance/mini_game_fishing','FISHING_SENSE_AT',4,1);break;
 case 'kids':d.sense=10;d.agility=10;d.senseTier=cap('balance/mini_game_kids','KIDS_SENSE_AT',3);break;
 case 'performance':d.skill=1;break;
 case 'chore':if(d.cfg){const max=cap('balance/mini_game_chore','CHORE_STAT_AT',3);for(const k of ['sense','insight','body'])if(Number.isFinite(d.cfg[k]))d.cfg[k]=max;if(Number.isFinite(d.cfg.craft))d.cfg.craft=4;}break;
 case 'casino':{
   // Chỉ nâng lợi thế gốc của mini-game; không sửa phần thưởng hoặc ép thắng.
   d.luck=1;
   const tier=b['balance/mini_game_casino']?.CASINO_SENSE_AT;
   if(Number.isFinite(d.sense))d.sense=Math.max(d.sense,Array.isArray(tier)?Math.max(...tier):90);
   break;
 }
 }
 return m;
}
function gioiHan460(tt,n,t,owned=null){
 if(!t)return false;
 const r=Math.max(0,Number(n.canhGioi)||0),top=tt.core?.['balance/combat']?.REALM_MAX??5;
 const g=tt.core?.['character/pham']||tt.core?.['character/grades']||{};
 let grade;try{grade=g.gradeForRealm?.(r);}catch(_){}
 grade=Number.isFinite(grade)?grade:Math.min(7,r+2);
 const realm=capGoc.get(t.id)??t.canh_gioi??0;
 // Nghịch Thiên được cấp trực tiếp ở mọi cảnh giới mà luật mod cho phép.
 // Phẩm khác đã sở hữu cũng được xét nếu đủ điều kiện lắp hiện tại.
 const has=owned?owned.has(t.id):daCo461(n).has(t.id);
 if(Number(t.pham_cap)===8||has)return Number(t.canh_gioi||0)<=r;
 if(Number(realm)>r)return false;
 return rankMon(tt,t.pham_cap??2)<=rankMon(tt,grade);
}
function diemMon460(t){
 const c=t?.chieu||{},num=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
 const plus=o=>typeof o==='number'?num(o):o&&typeof o==='object'?Object.values(o).reduce((s,v)=>s+plus(v),0):0;
 return 8*num(c.uy)*(c.scope==='all'||c.scope==='allies'?1.35:1)/(1+.2*num(c.hoi)+.025*num(c.phi))+
  (c.effects||[]).reduce((s,e)=>s+num(e.chance??1)*(1+num(e.ratio)*4+num(e.turns)*.25),0)+
  num(c.controlChance)*3+num(c.pierce)*2+Math.log1p(num(t?.linh_luc))*3+Math.log1p(plus(t?.bi_dong||{})+plus(t?.noi_tai||{}))*5+
  Math.log1p(num(t?.tru_vat)+num(t?.di_lai)+num(t?.di_hoa))*2;
}
const muc461={cultivation:'Tu Luyện',breakthrough:'Phá Cảnh',combat:'Chiến Đấu'};
const goal461=g=>Object.hasOwn(muc461,g)?g:'combat';
function daCo461(n){
 return new Set([...Object.entries(n.tuiDo||{}).filter(([,v])=>v>0).map(([id])=>id),...(n.kinhMach?.manh||[]).map(v=>v.item),...Object.values(n.trangBi||{}),n.natal?.item,n.fire?.id].filter(Boolean));
}
const num461=x=>Number.isFinite(Number(x))?Number(x):0;
function pass461(b={},goal='combat'){
 const cs=b.chi_so||{},v=k=>num461(b[k]);
 if(goal==='cultivation')return 340*v('toc_do')+2*num461(cs.ngo_tinh)+12*v('khang_tam_ma')+10*v('dot_pha');
 if(goal==='breakthrough')return 1600*v('dot_pha')+30*v('khang_tam_ma')+4*v('toc_do')+num461(cs.ngo_tinh);
 return 110*v('phap_luc')+75*v('ho_the')+60*v('khi_huyet')+8*Object.values(b.vu_khi_uy||{}).reduce((sum,x)=>sum+num461(x),0)+.6*(num461(cs.can_cot)+num461(cs.than_thuc));
}
function skill461(c={}){
 const power=Math.min(100,Math.max(0,num461(c.uy))),dang=c.dang,attack=dang==='cong'||dang==='khong_che',scope=c.scope;
 const effects=(Array.isArray(c.effects)?c.effects:[]).reduce((s,e)=>s+Math.max(0,num461(e.chance??1))*(1+Math.max(0,num461(e.ratio))*3),0);
 return (attack?60:16)*power*(scope==='all'?1.45:scope==='allies'?1.20:1)/(1+.23*Math.max(0,num461(c.hoi))+.035*Math.max(0,num461(c.phi)))+18*num461(c.controlChance)+12*num461(c.pierce)+effects*4;
}
function diem461(t,goal){
 const b=t?.bi_dong||{},cp=t?.loai==='cong_phap'&&!t.chieu;
 return pass461(b,goal)+(goal==='cultivation'?(cp?38:0)+.8*num461(t?.linh_luc):goal==='breakthrough'?(cp?4:0):skill461(t?.chieu)+1.5*num461(t?.linh_luc));
}
function mucDiem461(r,dao){return diemBo470(r,dao);}
function cham461(r,k,n,dao){
 const base=cham44(r,k,n,null),ts=(r.manh||[]).filter(Boolean),used=new Set(ts.flatMap(t=>t.o||[]));
 const open=k.vung.filter((v,i)=>v>=0&&i!==k.danDien&&n.kinhMach.trangThai[i]==='thong').length;
 return -1e9*(diemNghich470(r,dao)+base.tac)+mucDiem461(r,dao)+ts.reduce((s,t)=>s+num461(t.item?.pham_cap)*5+(batDiet44(t.item)?7:0)+(dao.score?.(t.item)||0)*5,0)-12*Math.max(0,open-used.size);
}
function dao460(tt,n,ta,school,goal='combat'){
 const evil=tt.core?.['combat/evilGear'];if(typeof evil?.isEvilGear!=='function')throw Error('Thiếu API phân đạo.');
 const profile=hoSo471(tt,n,school),hs=he42(n,school),memo474=fn=>{const m=new WeakMap();return t=>{if(!t||typeof t!=='object')return 0;if(!m.has(t))m.set(t,fn(t));return m.get(t);};},score=memo474(t=>hop41(t,school));
 const match=t=>ta?!evil.isRighteousGear?.(t):!evil.isEvilGear(t);
 const owned=daCo461(n);goal=goal461(goal);const allow=t=>gioiHan460(tt,n,t,owned);
 const a=machCore(tt);
 const eligible=t=>(!school||!daoMeta470.has(t.id)||daoMeta470.get(t.id).id===phaiKey470(school))&&['cong_phap','phap_khi'].includes(t.loai)&&t.id!==GIAP_ID&&(![ITEM_ID,DO_ID].includes(t.id)||t.id===(ta?ITEM_ID:DO_ID))&&match(t)&&allow(t)&&(!daoMeta470.get(t.id)?.side||daoMeta470.get(t.id).side===(ta?'ta':'chinh'));
 const pool=[...tt.content.items.values()].filter(eligible);
 const nghich=ta?pool.filter(t=>dsDao(t.tag).includes('nghich')&&hopHe42(a,hs,t)>=0):[];
 const clash=t=>nghich.some(q=>dsDao(q.he).some(x=>dsDao(t.he).some(y=>a.khac?.(x,y)||a.khac?.(y,x))));
 const heFit=memo474(t=>{const h=hopHe470(a,hs,t,{ta});return h>=0?h:ta&&clash(t)?0:-1;});
 const all=pool.filter(t=>heFit(t)>=0);
 const ids=new Set(all.map(t=>t.id));
 if(allow(tt.content.items.get(ta?ITEM_ID:DO_ID)))ids.add(ta?ITEM_ID:DO_ID);
 const fit=memo474(t=>1+.07*Math.max(0,heFit(t))+.14*score(t));
 const hop=t=>score(t)*100+hopHe42(machCore(tt),hs,t)*12+diemMon460(t)+(ta&&evil.isEvilGear(t)?20:0);
 return {ta,school,ids,all,score,hop,progress460:true,allow,goal,fit,heFit,hs,profile,monDiem:memo474(t=>monDiem471(t,profile,goal))};
}
function soSanhMon460(tt,dao,x,y){
 return rankMon(tt,y.pham_cap??2)-rankMon(tt,x.pham_cap??2)||Number(batDiet44(y))-Number(batDiet44(x))||
  (diem461(y,dao.goal)+(dao.monDiem?.(y)||0))-(diem461(x,dao.goal)+(dao.monDiem?.(x)||0))||dao.score(y)-dao.score(x)||dao.hop(y)-dao.hop(x)||String(x.id).localeCompare(String(y.id));
}
function capTrangBi460(tt,ctx,ta,schoolId,goal='combat',onlyBetter=false,prepared=null,clean481=false){
 const n0=ctx.run.nhanVat;if(!n0?.kinhMach||ctx.run.tran||ctx.run.active)throw Error('Kết thúc trận hoặc sự kiện trước.');
 const a=machCore(tt),c=tt.content,school=phai41(tt,ta).find(s=>s.id===(schoolId||n0.k455Phai||''));
 if(schoolId&&!school)throw Error('Đạo thống không còn tồn tại. Chọn lại.');
 const tmp={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{}),content:c};
 const n=tmp.run.nhanVat,dao=dao460(tt,n,ta,school,goal);
 n.tuiDo??={};
 // Lập kế hoạch ở bản sao có đủ ứng viên. Chỉ cấp các món thật sự chọn.
 const natal470='';
 const work=saoMach(n);
 for(const id of dao.ids)work.tuiDo[id]=Math.max(work.tuiDo[id]||0,1);
 const plan=prepared||lapKeHoach(tt,work,false,dao);
 ensureBag474(tt,n,plan.them.map(m=>m.item),20);
 if(onlyBetter&&n.kinhMach.manh.length){
   const old=a.tinhKinhMach(n,c);
   const occupied=r=>new Set((r.manh||[]).filter(t=>t?.thong).flatMap(t=>t.o||[])).size;
   if(occupied(old)>=occupied(plan.ket)&&old.manh.every(t=>t?.thong&&dao.ids.has(t.item.id))&&cham461(plan.ket,plan.k,work,dao)<=cham461(old,plan.k,n,dao))
     {const msg=doiGioi473(tt,tmp,dao),removed=donDo473(tt,tmp,n0);commit473(ctx,tmp);return 'Giữ bộ '+muc461[dao.goal]+' hiện tại. '+msg+' · Bỏ '+removed+' món cũ';}
 }
 const busy=a.banViec?.(tmp);if(busy)throw Error(busy);
 if(n.kinhMach.manh.length){
   const why=a.goHetManh(tmp);if(why)throw Error('Tháo bộ cũ: '+why);
   if(n.kinhMach.manh.length)throw Error('Game chưa tháo hết bộ cũ; giữ nguyên.');
 }
 for(const m of plan.them){
   if(!dao.allow(c.items.get(m.item)))throw Error('Ứng viên vượt cảnh giới: '+m.item);
   n.tuiDo[m.item]=Math.max(n.tuiDo[m.item]||0,1+n.kinhMach.manh.filter(x=>x.item===m.item).length);
   const why=a.kiemTraDat(n,c,m)||a.datManh(tmp,{...m});if(why)throw Error('Lắp '+(c.items.get(m.item)?.ten||m.item)+': '+String(why));
 }
 const r=a.tinhKinhMach(n,c);
 if(r.manh.length!==plan.them.length||r.manh.some(t=>!t?.thong)||diemNghich470(r,dao)>diemNghich470(plan.ket,dao))throw Error('Game chưa xác nhận thông mạch; giữ nguyên đồ cũ.');
 // Trang bị nghề và phương tiện theo cùng trần phẩm. Giữ bản mệnh đã luyện và dị hỏa
 // đã luyện hóa để tránh mất quá trình tiến hóa; báo rõ khi không thay.
 const special=doiGioi473(tt,tmp,dao);
 const row=trangBiDu(tt,tmp,true,dao);
 onlyWorn480(n,n0,[]);
 const removed=donDo473(tt,tmp,n0),cleaned=clean481?sweepGear481(tt,tmp):'';
 if(n0.canhGioi!==n.canhGioi||n0.tuVi!==n.tuVi||n0.path!==n.path||n0.tieuCanhGioi!==n.tieuCanhGioi)throw Error('Cấp trang bị không được thay tu vi/đường tu.');
 commit473(ctx,tmp);
 return muc461[dao.goal]+' · Đã lắp '+r.manh.length+' món theo cảnh giới '+n.canhGioi+' · Điểm nghịch '+(r.diemNghich||0)+' · '+row+(natal470?' · '+natal470:'')+' · '+special+' · Bỏ '+removed+' món cũ'+(cleaned?' · '+cleaned:'');
}
function bagApi474(tt){
 const b=tt.core?.['character/bag']||tt.core?.['character/tui_do']||tt.core?.index||{};
 return {capacity:b.bagCapacity||b.sucChua,slots:b.bagSlots||b.oTui,show:b.showBag||b.bayTui};
}
function ensureBag474(tt,n,ids,reserve=20){
 const actual=new Set([...Object.entries(n.tuiDo||{}).filter(([,v])=>v>0).map(([id])=>id),...(n.kinhMach?.manh||[]).map(m=>m.item),...Object.values(n.trangBi||{}),...ids].filter(Boolean));
 const need=actual.size+reserve,old=Math.max(0,Number(n.oTuiThem)||0),api=bagApi474(tt);
 // Budget for unequipping even if a storage ring gets replaced. Never shrink automatically.
 let cap;try{cap=api.capacity?.({...n,trangBi:{}},tt.content);}catch(_){}
 n.oTuiThem=Number.isFinite(cap)?old+Math.max(0,Math.ceil(need-cap)):Math.max(old,need);
 return n.oTuiThem;
}
function compactBag474(tt,ctx){
 const n=ctx.run.nhanVat,c=tt.content,api=bagApi474(tt);
 if(!api.capacity||!api.slots||!api.show)throw Error('Bản game chưa có API kiểm tra túi; không thu gọn.');
 const copy=saoMach(n),old=api.capacity(n,c),slots=api.slots(n,c),layout=api.show(n,c),keep=new Set(slots);
 if(!Array.isArray(slots)||!Array.isArray(layout)||!Number.isFinite(old))throw Error('Không xác nhận được bố cục túi.');
 const ordered=[...new Set(layout.filter(id=>keep.has(id)))];for(const id of slots)if(!ordered.includes(id))ordered.push(id);
 copy.oTuiThem=0;const base=api.capacity({...copy,trangBi:{}},c);
 if(!Number.isFinite(base))throw Error('Không xác định được sức chứa cơ bản.');
 // Reserve 32 beyond ALL owned types; equipment removal is safe too.
 const need=new Set([...Object.entries(n.tuiDo||{}).filter(([,v])=>v>0).map(([id])=>id),...slots]).size+32;
 copy.oTuiThem=Math.min(Math.max(0,Number(n.oTuiThem)||0),Math.max(0,need-base));
 if(copy.oTuiThem>=(n.oTuiThem||0))return 'Không có ô dư cần thu gọn.';
 const cap=api.capacity(copy,c);copy.xepTui=ordered;
 if(!Number.isFinite(cap)||cap<slots.length||api.slots(copy,c).length!==slots.length)throw Error('Không đủ chỗ; giữ nguyên túi.');
 const after=new Set(api.show(copy,c).filter(Boolean));if(slots.some(id=>!after.has(id)))throw Error('Không xác nhận được mọi món; giữ nguyên túi.');
 n.oTuiThem=copy.oTuiThem;n.xepTui=copy.xepTui;
 return 'Đã thu gọn '+Math.max(0,old-cap)+' ô trống. Không xóa vật phẩm.';
}
// The dev draft can re-order object keys while cloning/migrating save data.
function stamp474(run){return JSON.stringify([run?.seed,run?.kiep,run?.nam,run?.thang,run?.nhanVat],(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);}
function gearStamp479(n){
 if(!n)return '';
 const sort=o=>Object.entries(o||{}).sort(([a],[b])=>a.localeCompare(b));
 return JSON.stringify([n.canhGioi,(n.kinhMach?.manh||[]).map(m=>[m.item,m.x,m.y,m.xoay]),sort(n.trangBi),n.natal?.item,n.fire?.id]);
}
const capMode479=new WeakMap();
async function waitAuto479(tt){
 if(capMode479.get(tt)!=='auto')return;
 while(capMode479.get(tt)==='auto')await new Promise(r=>setTimeout(r,80));
}
async function capTrangBiAsync474(tt,ta,schoolId,goal='combat',onlyBetter=false,finish=null,progress=null,clean481=false){
 if(capBusy474.has(tt))throw Error('Đang tính bộ trang bị. Đợi một chút.');
 const run=tt.state()?.run,n=run?.nhanVat,c=tt.content;
 if(!n?.kinhMach||run.tran||run.active||run.ketThuc)throw Error('Kết thúc trận hoặc sự kiện trước.');
 capBusy474.add(tt);capMode479.set(tt,onlyBetter?'auto':'manual');
 try{
   const seed=run.seed,kiep=run.kiep,realm=n.canhGioi,stamp=stamp474(run),school=phai41(tt,ta).find(s=>s.id===(schoolId||n.k455Phai||''));
   if(schoolId&&!school)throw Error('Đạo thống không còn tồn tại. Chọn lại.');
   const work=saoMach(n),dao=dao460(tt,work,ta,school,goal);work.tuiDo??={};
   for(const id of dao.ids)work.tuiDo[id]=Math.max(work.tuiDo[id]||0,1);
   // Cheap identity check between slices; full state check again before any game mutation.
   const guard=()=>{const r=tt.state()?.run;return tt.content===c&&r?.seed===seed&&r?.kiep===kiep&&r?.nhanVat?.canhGioi===realm&&!r.tran&&!r.active&&!r.ketThuc;};
   progress?.('Đang tính trang bị…');await new Promise(r=>setTimeout(r,0));
   const plan=await chayLat474(lapKeHoachSteps474(tt,work,false,dao),guard,p=>progress?.(p||'Đang tối ưu kinh mạch…'));
   let msg,reason,applied=false,expected;progress?.('Đang lắp và kiểm tra lần cuối…');await new Promise(r=>setTimeout(r,0));
   tt.game.dev(ctx=>{
     try{
       if(!guard()||stamp474(ctx.run)!==stamp||ctx.run.tran||ctx.run.active||ctx.run.ketThuc)throw Error('Nhân vật đã thay đổi. Chưa cấp đồ; bấm lại.');
       msg=capTrangBi460(tt,ctx,ta,schoolId,goal,onlyBetter,plan,clean481);finish?.(ctx);expected=gearStamp479(ctx.run.nhanVat);applied=true;
     }catch(e){reason=e;throw e;}
   });
   if(reason)throw reason;if(!applied||!msg)throw Error('Game đang bận hoặc chưa cho áp dụng bộ trang bị; chờ kết thúc hành động rồi bấm lại.');if(gearStamp479(tt.state()?.run?.nhanVat)!==expected)throw Error('Game chưa ghi nhận bộ mới; kiểm tra trạng thái và bấm lại.');return msg;
 }finally{capBusy474.delete(tt);capMode479.delete(tt);}
}
function bang460(el,tt){
 const make=x=>document.createElement(x),box=make('section'),head=make('strong'),note=make('div'),side=make('select'),school=make('select'),goal=make('select'),auto=make('input'),label=make('label'),out=make('div'),mini=make('div');
 box.style.cssText='display:grid;gap:7px;padding:10px;border:1px solid #99865d;border-radius:7px;margin:8px 0';head.textContent='Cấp trang bị theo cảnh giới';
 note.textContent='Cấp đồ phẩm cao hợp đạo theo mục tiêu, ưu tiên bộ đã nhớ. Món bị thay sẽ bị bỏ, trừ món khóa/kế thừa; giữ tu vi và đường tu.';
 const clean=make('input'),cleanLabel=make('label');clean.type='checkbox';clean.checked=true;
 cleanLabel.append(clean,' Dọn trang bị không dùng sau khi cấp (có xác nhận)');
 const op=(s,v,t)=>{const o=make('option');o.value=v;o.textContent=t;s.append(o);};
 op(side,'chinh','Chính đạo');op(side,'ta','Ma đạo');for(const [id,title] of Object.entries(muc461))op(goal,id,title);
 const nv=()=>tt.state()?.run?.nhanVat;
 function schools(){school.textContent='';op(school,'','Tự chọn theo thiên phú');for(const s of phai41(tt,side.value==='ta'))op(school,s.id,s.ten);}
 function display(){const n=nv(),v=n?.k455Build460;side.value=(v?.side||n?.path)==='ta'?'ta':'chinh';schools();school.value=v?.school||'';goal.value=goal461(v?.goal);auto.checked=!!v?.auto;}
 display();side.onchange=schools;
 const nut=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{try{fn();}catch(e){out.textContent=e.message||String(e);tt.ui.toast(out.textContent);}}});
 function record(ctx,checked,params=[side.value==='ta',school.value,goal.value],completed=false){
  const n=ctx.run.nhanVat,old=n.k455Build460;
  n.k455Build460={auto:checked,side:params[0]?'ta':'chinh',school:params[1],goal:goal461(params[2]),lastRealm:completed?n.canhGioi:old?.lastRealm??n.canhGioi};
  if(completed)n.k455SpecialRealm473=n.canhGioi;
 }
 auto.type='checkbox';auto.onchange=()=>{try{tt.game.dev(ctx=>record(ctx,auto.checked));out.textContent=auto.checked?'Tự nâng cấp sau đột phá đại cảnh giới (khi rảnh).':'Đã tắt tự nâng cấp.';}catch(e){auto.checked=false;out.textContent=e.message;}};
 side.onchange=()=>{schools();if(auto.checked)tt.game.dev(ctx=>record(ctx,true));};school.onchange=goal.onchange=()=>{if(auto.checked)tt.game.dev(ctx=>record(ctx,true));};
 label.append(auto,' Tự nâng cấp khi đột phá đại cảnh giới');
 const apply=nut('Cấp và tự trang bị',()=>{if(capMode479.get(tt)==='manual'){out.textContent='Đang tính trang bị.';return;}const params=[side.value==='ta',school.value,goal.value],checked=auto.checked,sweep=clean.checked&&confirmSweep481();for(const x of [apply,side,school,goal,auto,clean])x.disabled=true;
   const start=tt.state()?.run;
   (async()=>{
     if(capMode479.get(tt)==='auto'){out.textContent='Đợi tự nâng xong rồi cấp lại…';await waitAuto479(tt);}
     const r=tt.state()?.run;if(!r||r.seed!==start?.seed||r.kiep!==start?.kiep){display();throw Error('Đã sang kiếp mới. Đã làm mới lựa chọn; bấm cấp lại.');}
     const realm=r.nhanVat?.canhGioi,grant=()=>capTrangBiAsync474(tt,...params,false,ctx=>record(ctx,checked,params,true),msg=>{out.textContent=msg;},sweep);
     try{return await grant();}catch(e){
       const live=tt.state()?.run;
       if(!/Nhân vật đã thay đổi/.test(String(e.message||e))||!live||live.seed!==r.seed||live.kiep!==r.kiep||live.nhanVat?.canhGioi!==realm||live.active||live.tran||live.ketThuc)throw e;
       out.textContent='Dữ liệu vừa đồng bộ; đang tính lại một lần…';
       return grant();
     }
   })().then(msg=>{out.textContent=msg;tt.ui.toast(msg);},e=>{out.textContent=e.message||String(e);tt.ui.toast(out.textContent);}).finally(()=>{for(const x of [apply,side,school,goal,auto,clean])x.disabled=false;});});
 const changeNatal=nut('Đổi bản mệnh đúng đạo',()=>{
   if(!window.confirm('Đổi bản mệnh có thể mất tiến độ tế luyện của bản mệnh cũ. Tiếp tục?'))return;
   let msg;tt.game.dev(ctx=>{if(ctx.run.tran||ctx.run.active)throw Error('Kết thúc trận hoặc sự kiện trước.');
     const n=ctx.run.nhanVat,s=phai41(tt,side.value==='ta').find(t=>t.id===school.value);
     msg=doiBanMenh470(tt,ctx,dao460(tt,n,side.value==='ta',s,goal.value),true);});
   out.textContent=msg||'Chưa đổi.';tt.ui.toast(out.textContent);
 });
 box.append(head,note,side,school,goal,cleanLabel,apply,nut('Dọn trang bị dư ngay',()=>{out.textContent=sweepNow481(tt);tt.ui.toast(out.textContent);}),changeNatal,label,out);el.append(box);
}
function auto460(tt){
 let timer=null,busy=false,failed='',baseline=new Map(),lastRun='';
 function check(){
  const run=tt.state?.()?.run,n=run?.nhanVat,v=n?.k455Build460;
  const identity=[run?.seed,run?.kiep].join('|');if(identity!==lastRun){if(timer!==null){clearTimeout(timer);timer=null;}baseline.clear();failed='';lastRun=identity;}
  if(busy||timer!==null||capBusy474.has(tt))return;
  if(!n||run.tran||run.active||run.ketThuc)return;
  const keyRun=[run.seed,run.kiep].join('|');
  if(!baseline.has(keyRun))baseline.set(keyRun,n.k455SpecialRealm473??v?.lastRealm??n.canhGioi);
  const prev=Number(n.k455SpecialRealm473??baseline.get(keyRun)),realm=n.canhGioi;
  if(realm<prev){baseline.set(keyRun,realm);return;}
  const full=!!v?.auto&&realm>v.lastRealm&&(n.path||'chinh')===v.side;
  if(!full&&realm<=prev)return;
  const key=[keyRun,realm,v?.side,v?.school,v?.goal].join('|');if(key===failed)return;
  timer=setTimeout(async()=>{timer=null;if(capBusy474.has(tt))return;busy=true;try{
    let msg;if(full){const r=tt.state()?.run,x=r?.nhanVat,cfg=x?.k455Build460;if(!x||!cfg?.auto||[r.seed,r.kiep].join('|')!==keyRun||x.canhGioi!==realm||realm<=cfg.lastRealm)return;msg=await capTrangBiAsync474(tt,cfg.side==='ta',cfg.school,cfg.goal,true,ctx=>{const nv=ctx.run.nhanVat;nv.k455SpecialRealm473=nv.canhGioi;nv.k455Build460.lastRealm=nv.canhGioi;baseline.set(keyRun,nv.canhGioi);});}
    else tt.game.dev(ctx=>{
      const x=ctx.run.nhanVat,cfg=x.k455Build460;
      if(ctx.run.tran||ctx.run.active||ctx.run.ketThuc||[ctx.run.seed,ctx.run.kiep].join('|')!==keyRun||x.canhGioi!==realm)return;
      {const tmp={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{}),content:tt.content},z=tmp.run.nhanVat,ta=z.path==='ta',school=phai41(tt,ta).find(s=>s.id===(cfg?.school||z.k455Phai));msg=doiGioi473(tt,tmp,dao460(tt,z,ta,school,cfg?.goal||'combat'),true);donDo473(tt,tmp,x);commit473(ctx,tmp);}
      const nv=ctx.run.nhanVat;nv.k455SpecialRealm473=nv.canhGioi;baseline.set(keyRun,nv.canhGioi);
    });if(msg)tt.ui.toast('Đột phá · '+msg);
  }catch(e){failed=key;tt.ui.toast('Tự nâng trang bị chưa áp dụng: '+String(e.message||e));}finally{busy=false;}},250);
 }
 tt.on?.('breakthrough',check);tt.subscribe?.(check);check();
}

// v4.7: custom definitions stable on reload; one catalogue per actual Content object.
const daoMon470=new Set(),daoMeta470=new Map(),noiDung470=new WeakSet(),dangTao470=new WeakSet(),kiemTraGoc470=new WeakMap();
const phai470=[
 ['kiem','Kiếm','chinh','kiem','','kiem','bleed'],['the','Thể','chinh','the','','','sunder'],
 ['phat','Phật','chinh','phat','','','sunder'],['am','Âm Luật','chinh','am','','','chill'],
 ['dan','Đan','chinh','dan','','','poison'],['khi','Luyện Khí','chinh','khi','','','sunder'],
 ['phu','Phù','chinh','phu','','','sunder'],['tran','Trận','chinh','tran','','','chill'],
 ['ngu_thu','Ngự Thú','chinh','ngu_thu','','','bleed'],['khoi_loi','Khôi Lỗi','chinh','khoi_loi','','','sunder'],
 ['ma','Ma','ta','ma','','','decay'],['thi','Thi','ta','thi','','','decay'],['quy','Quỷ','ta','quy','','','chill'],
 ['doc','Độc','ta','doc','','','poison'],['hop_hoan','Hợp Hoan','ta','hop_hoan','','','decay'],
 ['hoa_phap','Hỏa','chinh','','hoa','','burn'],['loi_phap','Lôi','chinh','','loi','','sunder'],
 ['bang_phap','Băng','chinh','','bang','','chill'],['am_sat','Ám Sát','','am_sat','','am_khi','bleed'],
 ['nho','Nho','chinh','nho','','','sunder'],['ma_huyet','Huyết Ma','ta','huyet','','','bleed'],
 ['kim_phap','Kim','chinh','','kim','','sunder'],['moc_phap','Mộc','chinh','','moc','','poison'],
 ['tho_phap','Thổ','chinh','','tho','','sunder'],['phong_phap','Phong','chinh','','phong','','bleed'],
 ['am_phap','Ám','ta','','am','','chill'],['dao','Đao','','blade','','dao','bleed'],
 ['co','Cổ','ta','doc','','','poison'],['thuy_phap','Thủy','chinh','','thuy','','chill'],
 ['trong','Trọng Binh','','heavy_weapon','','trong_binh','sunder']
];
const phaiKey470=s=>s?.id?.split('.').pop()||'';
const daoTags470={dao:['dao','blade'],trong:['trong','heavy_weapon','trong_binh'],am_sat:['am_sat','hidden_weapon','am_khi'],co:['co','doc','ngu_linh'],ma_huyet:['huyet'],ngu_thu:['ngu_thu','ngu_linh'],khoi_loi:['khoi_loi','ngu_linh']};
const vuKhi470={kiem:'kiem',dao:'dao',am_sat:'am_khi',trong:'trong_binh'};
function danhMuc470(){
 const out=[];
 for(const [id,ten,side,tag,he,weapon,status] of phai470){
   for(const size of [1,2])for(let j=0;j<10;j++){
     const key='item.kiep455_chi_so_dao_'+id+'_'+size+'_'+j;
     const scale=size===2?1.52:1, h=he||'vo_sac';
     const tags=[...new Set([tag,side==='ta'?'ma':''].filter(Boolean))];
     const title=['Vạn Tượng','Thiên Cơ','Huyền Vũ','Vô Cực','Thái Sơ','Thiên Kiếp','Tinh Hà','Càn Khôn','Hồng Mông','Vĩnh Hằng'][j]+' '+ten+' '+(size===1?'Linh':'Song')+' '+['Tâm Kinh','Đạo Điển','Thiên Quyết','Thần Binh','Hộ Ấn','Trấn Linh Kỳ','Hồi Nguyên Châu','Ngự Hư Kính','Huyền Trận Đồ','Thiên Mệnh Phù'][j];
     const it={id:key,ten:title,loai:j<3?'cong_phap':'phap_khi',pham_cap:8,theo_kiep:true,canh_gioi:0,gia:size===2?30000:24000,goi_y:'Chân truyền '+ten+' đạo, do thiên mệnh cải đổi.',hinh:[size===1?'X':'XX'],he:[h],tag:tags,linh_luc:j<3?Number((2.8*scale).toFixed(2)):1.25,bi_dong:{},mo_ta:'Bất Diệt · Nghịch Thiên · '+ten+' đạo · '+(size===1?'Một ô.':'Hai ô.')};
     const ef=(kind,ratio,chance=.8,turns=2)=>({kind,ratio:kind==='sunder'||kind==='chill'?Math.max(.05,Math.min(.15,ratio)):kind==='decay'?Math.max(.20,Math.min(.30,ratio)):ratio,chance:Math.min(.85,chance),turns});
     const buff=(kind,ratio)=>({kind,ratio,chance:1,turns:2,scope:'self'});
     const bd=it.bi_dong, val=x=>Number((x*scale).toFixed(3)), skill=(dang,uy,phi,hoi,effects)=>({ten:title+' · '+['','', '', 'Phá Quân','Hộ Thân','Trấn Hồn','Hồi Nguyên','Phá Giới','Dẫn Trận','Tuyệt Kích'][j],dang,uy:val(uy),phi,hoi,effects});
     switch(j){
       case 0:bd.toc_do=val(.48);bd.chi_so={ngo_tinh:size*4};it.mo_ta+=' Tâm pháp tu luyện.';break;
       case 1:bd.dot_pha=val(.14);bd.khang_tam_ma=val(.18);it.mo_ta+=' Tâm pháp phá cảnh.';break;
       case 2:bd.phap_luc=val(.24);bd.khi_huyet=val(.15);if(weapon)bd.vu_khi_uy={[weapon]:Math.min(.3,val(.17))};if(id==='phu')it.bi_dong_phai=['uy_phu','phi_phu'];if(id==='tran')it.bi_dong_phai=['tran_luc'];if(id==='ma_huyet')it.bi_dong_phai=['huyet_nang'];it.mo_ta+=' Tâm pháp chiến đấu, hỗ trợ bản môn.';break;
       case 3:bd.phap_luc=val(.25);it.chieu=skill('cong',1.65,size+1,1,[ef(status,.2)]);break;
       case 4:bd.ho_the=val(.35);it.chieu=skill('thu',1.25,size+1,3,[buff('endure',.2)]);it.chieu.shieldTurns=2;break;
       case 5:it.chieu=skill('khong_che',1.1,size+2,2,[ef(status,.18)]);it.chieu.controlChance=.75;it.chieu.controlTurns=1;it.chieu.scope=size===2?'all':'spread';break;
       case 6:bd.khi_huyet=val(.3);it.chieu=skill('hoi_phuc',1.3,size+1,2,[buff('regen',.22)]);it.chieu.scope='weakest';break;
       case 7:it.chieu=skill('cong',1.48,size+1,1,[ef(status,.16)]);it.chieu.pierce=.3;break;
       case 8:bd.phap_luc=val(.12);it.chieu=skill('cong',1.05,size+1,2,[ef(status,.21)]);it.chieu.scope='all';break;
       case 9:it.chieu=skill('cong',1.9,size+2,2,[]);it.chieu.bonusIf={when:{targetStatus:status},add:.35};break;
     }
     if(weapon&&it.chieu&&(it.chieu.dang==='cong'||it.chieu.dang==='khong_che'))it.vu_khi=weapon;
     if(id==='the'&&j===2)bd.khi_huyet=val(.35);
     if(id==='dan'&&j===0)bd.toc_do=val(.55);
     if(id==='nho'&&j===5)it.chieu.van_ngon={luat:'no_shield',turns:2};
     if(id==='kiem'&&j===3)it.chieu.effects.push({kind:'mark',mark:'kiem_manh',turns:2,chance:.85,ratio:.15});
     if(id==='kiem'&&j===9)it.chieu.bonusIf={when:{selfSword:2},add:.35};
     if(id==='ma_huyet'&&j===9){it.chieu.huyet_nguyen=15;it.chieu.consume={status:'bleed',min:3,hpPct:.03};}
     if(id==='ma'&&j===2){it.tag.push('nghich');it.he=['hoa'];it.mo_ta+=' Cần mảnh tương khắc kề bên như tà công gốc.';}
     if(j===2&&weapon)it.net=[{on:'cast',weapon,do:'nextUy',ratio:.10}];
     if(id==='kiem'&&j===7)it.net=[{on:'hit',own:true,when:{targetMark:'kiem_manh'},do:'triggerMark',mark:'kiem_manh',ratio:.35}];
     if(id==='phu'&&j===3)it.chieu.effects.push({kind:'mark',mark:'tinh_phu',turns:2,ratio:.3,chance:.8});
     if(id==='phu'&&j===9)it.chieu.bonusIf={when:{targetMark:'phu'},add:.35};
     if(id==='tran'&&j===9)it.chieu.bonusIf={when:{ownFormations:1},add:.35};
     if(id==='nho'&&j===9)it.chieu.bonusIf={when:{ownEdict:true},add:.35};
     if(id==='am'&&j===6)it.instrument={type:size===2?'zither':'flute',tier:3};
     if(id==='loi_phap'&&j===3)it.chieu.effects.push({kind:'mark',mark:'loi_an',turns:2,chance:.85,ratio:.15});
     if(id==='loi_phap'&&j===9)it.chieu.markTriggers=[{mark:'loi_an',ratio:.4}];
     if(id==='thuy_phap'&&j===3)it.chieu.effects.push({kind:'mark',mark:'am',turns:2,ratio:.3,chance:.85});
     if(id==='thuy_phap'&&j===9)it.chieu.bonusIf={when:{targetMark:'am'},add:.35};
     if(id==='dan'&&j===2)it.net=[{on:'heal',do:'shield',ratio:.08,base:'maxHp'}];
     if(id==='ma_huyet'&&j===2)it.net=[{on:'battleStart',do:'essence',ratio:.15}];
     if(id==='nho'&&j===2)it.net=[{on:'edictBroken',do:'effect',to:'allies',effect:{kind:'righteous',chance:1,turns:3}}];
     if(id==='thuy_phap'&&j===2)it.net=[{on:'cast',he:['thuy'],do:'momentum',momentum:'thuy',max:3,ratio:.10,release:{wide:true}}];
     if(id==='tho_phap'&&j===2)it.net=[{on:'cast',he:['tho'],do:'momentum',momentum:'dia',max:3,ratio:.10,release:{wide:true}}];
     if(id==='hoa_phap'&&j===9)it.chieu.effects=[{kind:'detonate',turns:1,ratio:1,chance:.85,kinds:['burn']}];
     if(id==='bang_phap'&&j===9)it.chieu.consume={status:'chill',ratio:.25,frozen:2};
     if(id==='doc'&&j===9)it.chieu.effects=[{kind:'detonate',turns:1,ratio:1,chance:.85,kinds:['poison']}];
     if(id==='am_phap'&&j===9)it.chieu.consume={status:'decay',ratio:.25};
     if(id==='kim_phap'&&j===9)it.chieu.consume={status:'sunder',ratio:.25};
     if(id==='phong_phap'&&j===2)it.net=[{on:'dodge',do:'spirit',ratio:.08}];
     if(id==='phat'&&j===9)it.chieu.bonusIf={when:{targetEvil:true},add:.45};
     if(id==='doc'&&j===9)it.chieu.bonusIf={when:{targetStatus:'poison',minStacks:2},add:.45};
     const fam={ngu_thu:'thu',khoi_loi:'khoi_loi',thi:'thi',quy:'hon',co:'trung'}[id];
     if(fam&&[0,1,2,3,5,9].includes(j))it.ngu_linh={loai:fam};
     if(fam&&j===0)it.mo_ta+=' Tâm pháp mở ngự linh đúng loại.';
     
     daoMon470.add(key);daoMeta470.set(key,{id,side,role:j<1?'cultivation':j===1?'breakthrough':'combat'});
     out.push(it);
   }
 }
 return out;
}
let daKhaiBao471=false;
function taoDaoMon470(tt){ /* Đã ngừng phát hành chí bảo tạo thêm. */ }
function retired490(id){return typeof id==='string'&&(id===GIAP_ID||/^item\.k455_bao_([1-9]|[1-3][0-9]|40)$/.test(id)||/^item\.k455_bd_(kim|moc|thuy|hoa|tho|loi|bang|phong|am|vo_sac)_[12]_[0-9]$/.test(id)||/^item\.kiep455_chi_so_dao_/.test(id));}
const migrated490=new WeakSet();
function clearRetired490(x){
 if(!x||typeof x!=='object')return 0;
 let count=0;const seen=new WeakSet();
 const walk=(o,depth=0)=>{
   if(!o||typeof o!=='object'||seen.has(o)||depth>30||Object.isFrozen(o))return;seen.add(o);
   if(Array.isArray(o)){
     for(let j=o.length-1;j>=0;j--){const v=o[j];if(retired490(v)||v&&typeof v==='object'&&(retired490(v.item)||retired490(v.id))){o.splice(j,1);count++;}else walk(v,depth+1);}
   }else for(const k of Object.keys(o)){
      const v=o[k];if(retired490(k)||retired490(v)){delete o[k];count++;}
      else if(v&&typeof v==='object'&&!Array.isArray(v)&&retired490(v.item)){delete o[k];count++;}
      else if(k==='xepTui'&&Array.isArray(v)){for(let i=0;i<v.length;i++)if(retired490(v[i])){v[i]=null;count++;}}
      else walk(v,depth+1);
   }
 };
 if(x.nhanVat){walk(x.nhanVat);walk(x.npc);walk(x.newRelics);for(const key of ['storage','stash','dongPhu','cave','stashByPlace','stores','sect','modData'])walk(x[key]);}
 else if('vatTheoKiep' in x||'tienLo' in x||'diemLuanHoi' in x){walk(x.vatTheoKiep);walk(x.tienLo?.relics);walk(x.kyUcCo);walk(x.nextLifeGoods);}
 else walk(x);
 return count;
}
function preserveGems490(orig,that,data){
 const n=data?.nhanVat||data?.run?.nhanVat,old=n?.kinhMach?.manh;
 if(!Array.isArray(old)||!old.some(m=>tuThong.has(m?.item)))return orig.call(that,data);
 const snap=old.map(m=>({...m})),v=orig.call(that,data),after=(v?.nhanVat||v?.run?.nhanVat||n),km=after?.kinhMach;
 if(!Array.isArray(km?.manh)||Object.isFrozen(km.manh))return v;
 const key=m=>[m.item,m.x,m.y,m.xoay].join('|'),have=new Set(km.manh.map(key)),pos=new Set(km.manh.map(m=>[m.x,m.y].join('|')));
 for(const m of snap){if(!tuThong.has(m.item)||have.has(key(m))||pos.has([m.x,m.y].join('|'))||!Number.isInteger(m.x)||!Number.isInteger(m.y))continue;
   if(km.manh.filter(x=>x.item===m.item).length>=Number(after.tuiDo?.[m.item]||0))continue;
   km.manh.push(m);have.add(key(m));pos.add([m.x,m.y].join('|'));
 }
 return v;
}
function migrate490(run){if(!run||typeof run!=='object'||migrated490.has(run)||Object.isFrozen(run))return 0;try{const count=clearRetired490(run);migrated490.add(run);return count;}catch(e){canhBao431('Dọn ID cũ',e);return 0;}}
function noiDungSom470(tt,c){
 if(!c?.items?.size||!c?.theChat?.size||!c?.linhCan?.size||noiDung470.has(c)||dangTao470.has(c))return false;
 dangTao470.add(c);
 try{
   for(const id of c.items.keys())if(retired490(id))c.items.delete(id);
   // Keep original content snapshot for the game's validator. Legacy items are attached dynamically; new namespaced declarations are validated normally.
   kiemTraGoc470.set(c,{...c,items:new Map(c.items),theChat:new Map(c.theChat),linhCan:new Map(c.linhCan)});
   // tt.content is unavailable in boot; the patched factory provides the real Content map.
   let assets;try{assets=tt.assets}catch(_){}
   const api={content:c,core:tt.core,assets,state:()=>{try{return tt.state?.()}catch(_){return undefined;}}};
   for(const [id,it] of c.items)if(!capGoc.has(id))capGoc.set(id,it.canh_gioi||0);
   if(!c.items.has(ITEM_ID))loiChau=taoMon(api);
   if(!c.items.has(DO_ID))taoDo(api);
   taoBao(api);tao44(api);dangKy4(api);
   for(const it of c.items.values()){if(Number(it.pham_cap)===8&&!it.goi_y&&([ITEM_ID,DO_ID,HO_PHU,...DAN].includes(it.id)||tuThong.has(it.id)||hang44.has(it.id)||daoMon470.has(it.id))){try{it.goi_y='Thiên mệnh cải đổi, lưu lại dấu tích qua luân hồi.'}catch(_){}}}
   if(!c.items.has(ITEM_ID)||!c.items.has(DO_ID)||!c.theChat.has(VH)||!c.linhCan.has('linh_can.'+LC4))throw Error('Thiếu nội dung cũ');
   noiDung470.add(c);return true;
 }finally{dangTao470.delete(c);}
}
function suaKhuon470(tt,run,c){
 const n=run?.nhanVat,km=n?.kinhMach;
 if(!coThe45(n)||!km||!Array.isArray(km.trangThai)||!c?.theChat?.has(VH))return false;
 const a=tt.core?.['character/meridians']||tt.core?.['character/kinh_mach'];
 const read=a?.parseTemplate||a?.docKhuon;
 if(typeof read!=='function')return false;
 const len=km.trangThai.length,cell=a.oCuaManh||a.cellsOfPiece||a.pieceCells;
 const valid=tc=>{try{const k=read.call(a,tc);return k?.vung?.length===len&&km.trangThai.every((v,i)=>v==='an'||k.vung[i]>=0)&& (km.manh||[]).every(m=>{const t=c.items.get(m.item);return !t||typeof cell!=='function'||!!cell.call(a,k,m,t)?.length;});}catch(_){return false;}};
 if(n.k455Khuon&&c.theChat.has(n.k455Khuon)&&valid(c.theChat.get(n.k455Khuon)))return false;
 const choices=[...c.theChat.values()].filter(t=>t.id!==VH&&valid(t));
 if(!choices.length)return false;
 const score=t=>{const k=read(t);return (km.huyetGoc||[]).filter(i=>k.huyet?.[i]).length+ (k.vung.filter((v,i)=>v>=0&&km.trangThai[i]!=='an').length*.01);};
 choices.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
 // Never guess between geometrically different shapes with the same evidence.
 if(choices.length>1&&score(choices[0])===score(choices[1])&&JSON.stringify(read(choices[0]).vung)!==JSON.stringify(read(choices[1]).vung))return false;
 n.k455Khuon=choices[0].id;return true;
}
function som470(tt,mod){
 // Official declaration for new stable, namespaced IDs (no custom getter in the declaration).
 // Historic IDs predate the namespace rule and are retained by the content factory bridge.
 const p=(path,key,wrap)=>{
   try{
     if(typeof mod.patchable==='function'){
       const paths=[...new Set(['core/'+path,'core/'+path.replace('/kinh_mach','/meridians')])];
       const list=paths.flatMap(p=>mod.patchable(p)||[]);
       if(!list.some(x=>paths.includes(x.path)&&(x.names.includes(key)||x.names.includes(ten431[key]))))return false;
     }
     patch431(tt,mod,'core/'+path,key,wrap);return true;
   }catch(e){canhBao431('Nạp sớm '+key,e);return false;}
 };
 p('content/validate/index','validateContent',orig=>function(c,opts){
   return orig.call(this,kiemTraGoc470.get(c)||c,opts);
 });
 // Normal save loading, never swap slots or open an old incarnation.
 for(const key of ['loadRun','loadMeta'])if(typeof tt.core?.['kernel/save']?.[key]==='function')p('kernel/save',key,orig=>function(){const x=orig.apply(this,arguments);migrate490(x);return x;});
 if(typeof tt.core?.['kernel/save']?.dropDuplicatePieces==='function')p('kernel/save','dropDuplicatePieces',orig=>function(data){return preserveGems490(orig,this,data);});
 const factory=orig=>function(){const c=orig.apply(this,arguments);thu431('Khôi phục danh mục trước save',()=>noiDungSom470(tt,c));return c;};
 let early=p('content/load','buildContentFromDocs',factory);
 // Some builds use the YAML reader rather than parsed documents.
 early=p('content/load','buildContent',factory)||early;
 // All of these accept real Content before ID cleanup. Preserve native cleanup of other mods.
 for(const [path,key] of [['mod/variants','rebuildVariants'],['mod/prune','collectLostIds'],['mod/prune','pruneUnknownIds']])
  if(typeof tt.core?.[path]?.[key]==='function')early=p(path,key,orig=>function(run,c){thu431('Nội dung kiếp cũ',()=>{noiDungSom470(tt,c);migrate490(run);normalizeRunTalent478(run);suaKhuon470(tt,run,c);});return orig.apply(this,arguments);})||early;
 // Fallback if the game first computes a grid before checking ids.
 p('character/kinh_mach','theChatCua',orig=>function(c,n){thu431('Khuôn kiếp cũ',()=>{noiDungSom470(tt,c);suaKhuon470(tt,{nhanVat:n},c);});return orig.apply(this,arguments);});
 if(!early)canhBao431('Tương thích save','Game không cung cấp điểm nạp sớm; chưa thể đảm bảo kiếp có ID mod cũ.');
}
function dungDao470(it,school){
 if(!it||!school)return 0;
 const key=phaiKey470(school),meta=daoMeta470.get(it.id);
 if(meta?.id===key)return 5;
 if(vuKhi470[key]&&it.vu_khi===vuKhi470[key])return 5;
 const tags=dsDao(it.tag),target=[...dsDao(school.loc?.tag),...(daoTags470[key]||[]),key];
 if(tags.some(x=>target.includes(x)&&x!=='ngu_linh'))return 4;
 const fam=dsDao(it.ngu_linh?.loai);
 if(({ngu_thu:['thu','linh_thu'],khoi_loi:['khoi_loi'],co:['trung'],thi:['thi'],quy:['hon']})[key]?.some(x=>fam.includes(x)))return 4;
 if(dsDao(school.loc?.he).some(x=>dsDao(it.he).includes(x)))return 3;
 return 0;
}
function natalList470(tt,n,dao){
 const api=tt.core.index,key=phaiKey470(dao.school),w=vuKhi470[key];
 const list=api.natalCandidates(tt.content,'',tt.content.items.size+1).filter(t=>dao.ids.has(t.id)&&(!dao.allow||dao.allow(t)));
 // With a weapon school, never let a higher-grade nonweapon win. Native candidate API still decides eligibility.
 const strict=w?list.filter(t=>t.vu_khi===w):dao.school?list.filter(t=>dungDao470(t,dao.school)>=3):list;
 if(dao.school&&!strict.length)return [];
 const hs=he42(n,dao.school),a=machCore(tt);
 const affinity=t=>hopHe42(a,hs,t)+Number(dsDao(t.he).some(h=>dsDao(n.linhCan?.he||n.spiritRoot?.he).includes(h)));
 return strict.sort((x,y)=>dungDao470(y,dao.school)-dungDao470(x,dao.school)||rankMon(tt,y.pham_cap)-rankMon(tt,x.pham_cap)||affinity(y)-affinity(x)||(diem461(y,'combat')+monDiem471(y,dao.profile||hoSo471(tt,n,dao.school),'combat'))-(diem461(x,'combat')+monDiem471(x,dao.profile||hoSo471(tt,n,dao.school),'combat'))||x.id.localeCompare(y.id));
}
function doiBanMenh470(tt,ctx,dao,force=false){
 const n=ctx.run.nhanVat,api=tt.core.index,old=n.natal?.item,oldDef=tt.content.items.get(old);
 const w=vuKhi470[phaiKey470(dao.school)],wrong=dao.school&&(w?oldDef?.vu_khi!==w:dungDao470(oldDef,dao.school)<3);
 if(old&&!force)return wrong?'Bản mệnh cũ lệch đạo — giữ nguyên; dùng nút đổi bản mệnh riêng.':'Giữ bản mệnh đã luyện.';
 const all=natalList470(tt,n,dao),list=all.filter(t=>rankMon(tt,t.pham_cap)<=rankMon(tt,natalCap473(tt,n)));if(!list.length)return 'Không có bản mệnh đúng đạo đủ điều kiện; giữ nguyên.';
 for(const it of list){
   if(it.id===old)return 'Bản mệnh đúng đạo: '+it.ten;
   const err=api.setNatalItem(ctx,it.id);
   if(!err&&n.natal?.item===it.id){ghiBao473(tt,ctx,it.id);if(old&&tt.content.items.has(old))ghiBao473(tt,ctx,old);return 'Bản mệnh '+it.ten;}
 }
 return 'Game từ chối bản mệnh đúng đạo; giữ nguyên.';
}
// 4.7.6: school-specific preferences based on native tags, item mechanics and the active branch.
const phaiHoSo471={
 kiem:{intent:'kiem',weapon:'kiem',effects:['bleed','mark','shieldBreak'],events:['swordRelease','controlled'],pass:['phap_luc']},
 dao:{intent:'dao',weapon:'dao',effects:['bleed','regen'],events:['struck','kill'],pass:['khi_huyet','phap_luc']},
 trong:{intent:'trong',weapon:'trong_binh',effects:['sunder','shieldBreak'],events:['breakShield'],pass:['phap_luc','ho_the']},
 am_sat:{intent:'am_khi',weapon:'am_khi',effects:['poison','bleed','mark','afterimage'],events:['dodge','kill'],pass:['phap_luc']},
 the:{intent:'the',effects:['endure','sunder','regen','reflect'],events:['struck','shieldBroken'],pass:['khi_huyet','ho_the']},
 phat:{intent:'tu_bi',effects:['cleanse','regen','endure','righteous'],events:['heal','healOverflow'],pass:['khang_tam_ma','khi_huyet']},
 nho:{intent:'tu_bi',effects:['righteous','cleanse'],events:['edictBroken'],pass:['khang_tam_ma','phap_luc']},
 am:{effects:['steal','cleanse','chill','empower'],events:['steal','cast'],pass:['phap_luc','khang_tam_ma']},
 dan:{effects:['regen','cleanse','burn','detonate'],events:['pill','healOverflow','detonate'],pass:['khi_huyet','toc_do']},
 khi:{effects:['shieldBreak','sunder','empower'],events:['breakShield','battleStart'],pass:['phap_luc','ho_the']},
 phu:{effects:['mark','shieldBreak','cleanse'],events:['talisman','talismanMark'],schoolPassive:['uy_phu','phi_phu'],pass:['phap_luc']},
 tran:{effects:['shieldBreak','sunder','chill'],events:['eyeStruck'],schoolPassive:['tran_luc'],pass:['ho_the','phap_luc']},
 ngu_thu:{intent:'ngu',fam:'thu',effects:['haste','charge','bleed'],events:['ownerCast','ownerHit','allyStruck'],pass:['khi_huyet']},
 khoi_loi:{intent:'ngu',fam:'khoi_loi',effects:['endure','sunder','haste'],events:['ownerCast','allyStruck'],pass:['ho_the']},
 co:{intent:'ngu',fam:'trung',effects:['poison','detonate'],events:['ownerHit','kill'],pass:['khi_huyet']},
 thi:{intent:'ngu',fam:'thi',effects:['poison','reflect','decay'],events:['kill','ownerStruck'],pass:['khi_huyet','ho_the']},
 quy:{intent:'ngu',fam:'hon',effects:['mark','chill','decay'],events:['markTriggered','ownerHit'],pass:['phap_luc']},
 doc:{intent:'ngu',fam:'trung',effects:['poison','detonate'],events:['detonate','kill'],pass:['khi_huyet']},
 ma:{intent:'sat',effects:['bleed','decay','steal','regen'],events:['kill','struck'],pass:['phap_luc','khi_huyet']},
 ma_huyet:{intent:'sat',effects:['bleed','regen'],events:['kill','battleStart','struck'],schoolPassive:['huyet_nang'],pass:['khi_huyet']},
 hop_hoan:{effects:['steal','chill','regen','sunder'],events:['steal','hit'],pass:['phap_luc']},
 hoa_phap:{intent:'hoa',effects:['burn','detonate'],events:['detonate','cast'],pass:['phap_luc']},
 loi_phap:{intent:'loi',effects:['mark','shieldBreak','sunder'],events:['markTriggered','struck'],pass:['phap_luc']},
 bang_phap:{intent:'bang',effects:['chill','slow'],events:['consume','hit'],pass:['phap_luc']},
 thuy_phap:{intent:'thuy',effects:['mark','chill','regen'],events:['cast','heal'],pass:['phap_luc','khi_huyet']},
 kim_phap:{intent:'kim',effects:['sunder','shieldBreak','bleed'],events:['breakShield','consume'],pass:['phap_luc']},
 moc_phap:{intent:'moc',effects:['poison','regen','cleanse'],events:['heal','kill'],pass:['khi_huyet']},
 tho_phap:{intent:'tho',effects:['sunder','endure','reflect','shieldBreak'],events:['struck','breakShield'],pass:['ho_the','khi_huyet']},
 phong_phap:{intent:'phong',effects:['haste','slow','afterimage','steal'],events:['dodge','cast'],pass:['phap_luc']},
 am_phap:{intent:'am',effects:['decay','bleed','mark'],events:['consume','kill'],pass:['phap_luc']}
};
function loiNoiDung471(it){
 const errors=[],ch=it.chieu, list=[...(ch?.effects||[]),...(it.net||[]).filter(p=>p.effect).map(p=>p.effect)];
 if(!it.id||!it.ten||!it.goi_y||it.pham_cap!==8||!it.theo_kiep||!it.hinh?.length)errors.push('metadata');
 for(const e of list){
   if(['chill','sunder'].includes(e.kind)&&!(e.ratio>=.05&&e.ratio<=.15))errors.push(e.kind+'.ratio');
   if(e.kind==='decay'&&!(e.ratio>=.2&&e.ratio<=.3))errors.push('decay.ratio');
   if(['poison','burn','bleed','chill','sunder','decay','mark','slow','shieldBreak','steal'].includes(e.kind)&&num461(e.chance??1)>.85)errors.push(e.kind+'.chance');
   if(e.chance!=null&&(!Number.isFinite(e.chance)||e.chance<0||e.chance>1))errors.push('chance');
 }
 if(!Number.isFinite(it.gia)||it.gia<3000||it.gia>30000)errors.push('gia');
 if(ch&&(!Number.isFinite(it.linh_luc)||it.linh_luc>1.25))errors.push('linh_luc');
 if(ch?.effects?.some(e=>e.kind==='endure')&&ch.hoi<3)errors.push('endure.cooldown');
 if(ch?.consume&&ch.consume.status!=='bleed'&&(!['chill','decay','sunder'].includes(ch.consume.status)||!(ch.consume.ratio>0&&ch.consume.ratio<=.5)))errors.push('consume');
 if(ch?.bonusIf?.add>1&&!['stacks','turns'].includes(ch.bonusIf.to))errors.push('bonusIf');
 return errors;
}
function hoSo471(tt,n,school){
 const id=phaiKey470(school),base=phaiHoSo471[id];if(!base)return null;
 const api=tt.core?.['progress/intent'];let active;
 try{active=api?.activeIntent?.(n)}catch(_){}
 const intent=active?.key||(n.canhGioi>=3&&(n.chosenIntent||n.mainIntent)),tier=active?.tier??0;
 const matching=!!base.intent&&base.intent===intent;let nativeBranch;
 try{nativeBranch=tt.core?.['progress/intentBranch']?.intentBranchOf?.(n,tt.content)}catch(_){}
 const branchKind=nativeBranch?.kind||n.intentBranchKind?.[intent]||'thu';
 const branch=matching&&n.canhGioi>=4&&tier>=3&&(!base.fam||branchKind===base.fam)?(nativeBranch?.key===intent?nativeBranch.pick:n.intentBranch?.[intent]):undefined;
 let talismans=0,formations=0;
 for(const [id,num] of Object.entries(n.tuiDo||{}))if(num>0){const it=tt.content.items.get(id);if(it?.loai==='phu_luc')talismans+=num;else if(it?.loai==='tran_ban')formations+=num;}
 const familiarCount=(n.familiars||[]).filter(f=>f.kind===base.fam&&((n.familiarSlots||[]).includes(f.id)||n.petSlot===f.id)).length;
 return {...base,id,branch,intent:matching?intent:undefined,tier:matching?tier:0,talismans,formations,familiarCount};
}
function monDiem471(t,p,goal){
 if(!t||!p)return 0;
 const c=t.chieu||{},bd=t.bi_dong||{},cp=t.loai==='cong_phap'&&!t.chieu,tag=dsDao(t.tag);
 const right=!!(daoMeta470.get(t.id)?.id===p.id||p.weapon&&t.vu_khi===p.weapon||tag.includes(p.id)||p.fam&&t.ngu_linh?.loai===p.fam||(p.intent&&HE4.includes(p.intent)&&dsDao(t.he).includes(p.intent)));
 let v=right?(goal==='combat'?18:cp?12:0):0;
 if(p.fam&&t.ngu_linh?.loai&&t.ngu_linh.loai!==p.fam)return -45;
 if(goal!=='combat')return v;
 const eff=c.effects||[],perks=t.net||[];
 v+=eff.reduce((s,e)=>s+(p.effects.includes(e.kind)?5+8*num461(e.chance??1):0),0);
 v+=perks.reduce((s,e)=>s+(p.events.includes(e.on)?10:0)+(p.weapon&&e.weapon===p.weapon?9:0),0);
 v+=(p.pass||[]).reduce((s,k)=>s+40*Math.max(0,num461(bd[k])),0);
 if(p.weapon)v+=100*num461(bd.vu_khi_uy?.[p.weapon])+(t.vu_khi===p.weapon?18:0);
 if(p.schoolPassive)v+=dsDao(t.bi_dong_phai).filter(x=>p.schoolPassive.includes(x)).length*20;
 if(p.fam&&t.ngu_linh?.loai===p.fam)v+=cp?35:14;
 if(p.id==='nho'&&c.van_ngon)v+=36;
 if(p.id==='ma_huyet'&&(c.huyet_nguyen||c.huyet_te||perks.some(x=>x.do==='essence')))v+=24;
 if(p.id==='am'&&t.instrument)v+=25;
 if(p.id==='phu'&&c.bonusIf?.per==='talismans')v+=p.talismans?18:0;
 if(p.id==='tran'&&c.bonusIf?.per==='formations')v+=p.formations?18:0;
 if(p.branch==='a'&&p.id==='dao')v+=40*num461(bd.khi_huyet)+10*Number(eff.some(e=>e.kind==='bleed'));
 if(p.branch==='b'&&p.id==='dao'&&t.vu_khi==='dao')v+=18*num461(c.uy);
 if(p.branch==='a'&&p.id==='the')v+=30*num461(bd.khi_huyet)+5*num461(t.linh_luc);
 if(p.branch==='b'&&p.id==='the')v+=50*num461(bd.ho_the)+16*Number(c.dang==='thu');
 if(p.branch==='a'&&p.id==='kiem'&&t.vu_khi==='kiem')v+=16;
 if(p.branch==='a'&&p.id==='trong')v+=15*Number(eff.some(e=>e.kind==='shieldBreak'));
 if(p.branch==='b'&&p.id==='trong')v+=12*Number(t.vu_khi==='trong_binh'&&!c.scope);
 if(p.branch==='a'&&p.id==='am_sat')v+=12*eff.filter(e=>p.effects.includes(e.kind)).length;
 if(p.branch==='b'&&p.id==='am_sat')v+=12*Number(!!c.first)+8*num461(c.uy);
 if(p.branch==='a'&&p.fam&&cp&&t.ngu_linh?.loai===p.fam)v+=15;
 if(p.branch==='b'&&p.fam&&c.dang==='cong')v+=10;
 if(p.branch==='a'&&p.id==='bang_phap')v+=20*Number(c.consume?.status==='chill');
 if(p.branch==='b'&&p.id==='bang_phap')v+=12*Number(eff.some(e=>e.kind==='chill'));
 const has=k=>eff.some(e=>e.kind===k),wide=['all','spread'].includes(c.scope),on=k=>perks.some(x=>x.on===k);
 if(p.branch==='a'){
   if(p.id==='hoa_phap')v+=18*Number(wide&&has('burn'))+12*Number(has('detonate')||on('kill'));
   if(p.id==='loi_phap')v+=15*Number(wide)+12*Number(has('mark')||!!c.markTriggers?.length);
   if(p.id==='am_phap')v+=16*Number(on('kill')||has('afterimage'))+8*num461(c.uy);
   if(p.id==='phong_phap')v+=20*Number(on('dodge')||has('afterimage'))+2*num461(bd.chi_so?.than_thuc);
   if(p.id==='tho_phap')v+=20*Number(c.dang==='thu'||has('reflect'))+45*num461(bd.ho_the);
   if(p.id==='kim_phap')v+=16*Number(has('sunder')||c.consume?.status==='sunder')+10*Number(has('bleed'));
   if(p.id==='moc_phap')v+=20*Number(has('poison'))+14*Number(c.controlChance>0);
   if(p.id==='thuy_phap')v+=18*Number(c.dang==='thu'||on('struck'))+12*Number(perks.some(e=>e.momentum==='thuy'));
 }else if(p.branch==='b'){
   if(p.id==='hoa_phap')v+=20*Number(perks.some(e=>e.do==='gatherBurn'||e.when?.selfStatus==='burn'))+10*num461(c.uy);
   if(p.id==='loi_phap')v+=15*Number(has('slow')||c.controlChance>0)+12*Number(perks.some(e=>e.do==='cooldown'));
   if(p.id==='am_phap')v+=20*Number(has('decay')||has('steal'))+12*Number(c.consume?.status==='decay');
   if(p.id==='phong_phap')v+=20*Number(wide&&has('bleed'))+12*Number(wide);
   if(p.id==='tho_phap')v+=20*Number(wide)+12*Number(perks.some(e=>e.momentum==='dia'));
   if(p.id==='kim_phap')v+=40*num461(bd.ho_the)+15*Number(has('endure')||c.dang==='thu');
   if(p.id==='moc_phap')v+=20*Number(c.dang==='hoi_phuc'&&c.scope==='allies')+14*Number(has('regen'));
   if(p.id==='thuy_phap')v+=20*Number(eff.some(e=>e.mark==='am')||c.bonusIf?.when?.targetMark==='am');
 }

 return v;
}
function dongBo471(r,dao){
 const p=dao.profile;if(!p)return 0;
 const pieces=(r.manh||[]).filter(t=>t?.thong),items=pieces.map(t=>t.item),skills=r.chieu||[],sp=r.schoolPassive||{};
 let v=0;const unique=new Map(items.map(t=>[t.id,t]));const own=[...unique.values()];
 const school=own.filter(t=>dungDao470(t,dao.school)>=3);
 v+=Math.min(60,school.length*8);
 if(p.weapon){const w=skills.filter(c=>c.weapon===p.weapon||unique.get(c.item)?.vu_khi===p.weapon);v+=Math.min(64,new Set(w.map(c=>c.item)).size*13);v+=35*num461(r.weaponUy?.[p.weapon]);}
 if(p.id==='the'&&own.some(t=>t.loai==='cong_phap'&&!t.chieu&&dsDao(t.tag).includes('the')))v+=35;
 if(p.id==='kiem'&&p.branch==='a')v+=Math.min(45,skills.filter(c=>c.weapon==='kiem').length*9);
 if(p.id==='phu'&&p.talismans)v+=28*num461(sp.talismanUy)+30*num461(sp.talismanCut);
 if(p.id==='tran'&&p.formations)v+=28*num461(sp.eyeHp)+25*num461(sp.extraFormations);
 if(p.id==='nho'&&skills.some(c=>c.edict||c.van_ngon))v+=26+12*num461(sp.extraEdicts);
 if(p.id==='ma_huyet'&&skills.some(c=>c.huyet_nguyen||c.essenceCost))v+=20+12*num461(sp.bloodTier);
 if(p.fam){const cp=own.some(t=>t.loai==='cong_phap'&&t.ngu_linh?.loai===p.fam);v+=cp?30+Math.min(36,p.familiarCount*9):0;v+=skills.filter(c=>c.pack===p.fam||c.orderKind===p.fam).length*8;}
 const st=new Set(skills.flatMap(c=>(c.effects||[]).map(e=>e.kind)));
 v+=p.effects.filter(x=>st.has(x)).length*6;
 return v;
}

function diemNghich470(r,dao){
 if(!dao?.ta)return num461(r.diemNghich);
 const harmful=(r.discordPairs||[]).filter(([i,j])=>![r.manh?.[i],r.manh?.[j]].some(t=>t?.thong&&dsDao(t.item?.tag).includes('nghich'))).length;
 // Discord local to the piece (cell/inner) always harmful. Only real clash pairs that enable connected evil art are exempt.
 return (r.discordPairs?harmful:num461(r.diemNghich))+(r.discordPairs?(r.manh||[]).reduce((s,t)=>s+(t?.discord?.length||0),0):0);
}
function hopHe470(a,hs,t,dao){
 const v=hopHe42(a,hs,t);if(v>=0)return v;
 // A clashing element is only admitted in the dark build if it powers a native nghich technique.
 if(dao?.ta&&dsDao(t.tag).includes('nghich'))return 0;
 return -1;
}
function skillSet470(r,dao){
 const arr=(r.chieu||[]),pieces=(r.manh||[]).filter(t=>t?.thong);
 const status=new Set(),stacks=new Map(),marks=new Set(),weapons=new Set(),bad=new Set(['poison','burn','bleed','chill','sunder','decay','slow']);
 const effect=e=>{if(e.kind==='mark')marks.add(e.mark);else if(bad.has(e.kind)&&e.target!=='self'&&e.scope!=='self'&&num461(e.chance??1)>0){status.add(e.kind);stacks.set(e.kind,(stacks.get(e.kind)||0)+Math.max(1,num461(e.stacks??1)));}};
 for(const ch of arr){
   if(ch.weapon)weapons.add(ch.weapon);
   for(const e of ch.effects||[])effect(e);
 }
 for(const t of pieces)if(t.item?.vu_khi&&arr.some(c=>c.item===t.item.id))weapons.add(t.item.vu_khi);
 const perk=(r.perks||pieces.flatMap(t=>(t.item.net||[]).map(x=>({...x,item:t.item.id}))));
 function fits(p,ch){
   if(p.own&&p.item!==ch.item)return false;
   if(p.weapon&&p.weapon!==ch.weapon&&p.weapon!==pieces.find(t=>t.item?.id===ch.item)?.item.vu_khi)return false;
   if(p.he?.length&&!p.he.some(h=>dsDao(ch.he).includes(h)))return false;
   if(p.dang?.length&&!p.dang.includes(ch.dang))return false;
   return !p.minCooldown||num461(ch.hoi)>=p.minCooldown;
 }
 for(const p of perk)if(p.effect&&(!['cast','hit'].includes(p.on)||arr.some(ch=>fits(p,ch))))effect(p.effect);
 const sp=r.schoolPassive||{},body=pieces.some(t=>t.item.loai==='cong_phap'&&!t.item.chieu&&dsDao(t.item.tag).includes('the'));
 const factor=(w)=>!w?0:num461(r.weaponUy?.[w]);
 const known=w=>{
   if(!w)return 1;
   if(w.targetStatus)return status.has(w.targetStatus)?(stacks.get(w.targetStatus)>=(w.minStacks||1)?.85:.35):.04;
   if(w.targetMark)return (marks.has(w.targetMark)||w.targetMark==='phu'&&[...marks].some(m=>typeof m==='string'&&m.endsWith('_phu'))) ?.85:.08;
   if(w.targetFrozen||w.foeFrozen)return status.has('chill')?.65:.03;
   if(w.targetSlowed)return status.has('slow')?.75:.03;
   if(w.targetDebuffs)return status.size>=num461(w.targetDebuffs)?.75:.12;
   if(w.selfSword)return weapons.has('kiem')?.85:0;
   if(w.ownFormation||w.ownFormations)return dao.profile?.formations>0?.80:0.02;
   if(w.ownEdict)return arr.some(c=>c.edict||c.van_ngon)?.75:.02;
   return .45; // target/HP/battle-dependent, never assume activation.
 };
 const skills=arr.filter(c=>!c.natal).map(c=>{
   const src=pieces.find(t=>t.item?.id===c.item)?.item, w=c.weapon||src?.vu_khi;
   let value=skill461(c)*(1+Math.min(.70,factor(w)));
   if(body&&src?.tag?.includes('the'))value*=1.15;
   if(c.bonusIf){const b=c.bonusIf,per=b.per==='talismans'?(dao.profile?.talismans?Math.min(b.max||3,2):0):b.per==='formations'?(dao.profile?.formations?Math.min(b.max||3,1+num461(sp.extraFormations)):0):b.per==='edicts'?(arr.some(x=>x.edict||x.van_ngon)?Math.min(b.max||3,1+num461(sp.extraEdicts)):0):1;value*=1+Math.max(0,num461(b.add))*per*known(b.when);}
   if(c.consume&&status.has(c.consume.status))value*=1+Math.min(.65,num461(c.consume.ratio)*Math.max(1,Math.min(3,stacks.get(c.consume.status)||0)));
   value+=monDiem471(src,dao.profile,'combat')*.25;
   for(const m of c.markTriggers||[])if(marks.has(m.mark))value+=8;
   return value*(dao.fit?.(src)??1);
 }).sort((a,b)=>b-a);
 const passive=Object.entries(sp).filter(([k,v])=>typeof v==='number').reduce((s,[k,v])=>s+Math.max(0,v)*(k==='bloodTier'||k==='extraEdicts'||k==='extraFormations'?22:40)*(['talismanUy','talismanCut'].includes(k)&&!dao.profile?.talismans||['eyeHp','spiritLock','extraFormations'].includes(k)&&!dao.profile?.formations? .15:1),0);
 const support=perk.reduce((sum,p)=>sum+((['cast','hit'].includes(p.on)?arr.some(ch=>fits(p,ch)):true)?(3+15*Math.abs(num461(p.ratio)))*Math.max(0,num461(p.chance??1))*known(p.when):0),0);
 return skills.reduce((s,v,i)=>s+v*(i===0?1:i<4?.55:.18),0)+passive+support+dongBo471(r,dao)+Math.min(36,(r.hoUng||[]).length*6);
}
function diemBo470(r,dao){
 const ts=(r.manh||[]).filter(t=>t?.thong),g=dao.goal;
 // Native aggregation has already checked connected pieces, sets, mastery and actual grade multipliers.
 if(r.biDong&&Array.isArray(r.chieu)){
   const bd=pass461(r.biDong,g);
   if(g==='cultivation')return bd+ts.filter(t=>t.item.loai==='cong_phap'&&!t.item.chieu).length*8+num461(r.linhLuc)*.25+dongBo471(r,dao)*.22;
   if(g==='breakthrough')return bd+dongBo471(r,dao)*.10;
   return bd+skillSet470(r,dao)+Math.log1p(Math.max(0,num461(r.linhLuc)))*10;
 }
 // Old game or mock without aggregate fields. Count duplicate passive/skill only once.
 const best=new Map();for(const t of ts){const v=(diem461(t.item,g)+monDiem471(t.item,dao.profile,g))*Math.max(0,num461(t.heSo??1)*num461(t.fit??1))*(dao.fit?.(t.item)??1);best.set(t.item.id,Math.max(best.get(t.item.id)||0,v));}
 return [...best.values()].reduce((a,b)=>a+b,0);
}
function* tinhChinh470(tt,nv,k,dao,ket,tinh,kho){
 if(!dao?.progress460)return ket;
 const a=machCore(tt),c=tt.content,ms=nv.kinhMach.manh;
 let score=cham461(ket,k,nv,dao),budget=18;
 // Bounded local search: rotate/reposition each strong piece or replace it by a compatible candidate.
 for(let i=0;i<ms.length&&budget>0;i++){
   const old=ms[i],base=c.items.get(old.item),size=base.hinh.join('').replace(/\./g,'').length;
   const cand=[{id:old.item,it:base},...kho.filter(x=>x.id!==old.item&&!ms.some(m=>m.item===x.id)&&x.it.hinh.join('').replace(/\./g,'').length===size&&x.cp===(base.loai==='cong_phap')).slice(0,2)];
   for(const {id,it} of cand){
     if(budget<=0)break;yield;
     const opts=a.validPlacements(nv,c,id,[0,1,2,3],i).filter(m=>m.x!==old.x||m.y!==old.y||m.xoay!==old.xoay||id!==old.item).map(m=>{
       const o=a.oCuaManh(k,m,it)||[];return {m,v:o.reduce((s,z)=>s+Number(a.isAcupoint?.(k,nv.kinhMach,z))*2+Number(dsDao(it.he).includes(nv.kinhMach.mau?.[z])),0)};
     }).sort((x,y)=>y.v-x.v).slice(0,2);
     for(const {m} of opts){
       yield;if(--budget<0)break;
       if(a.kiemTraDat(nv,c,m,i))continue;
       const save=ms[i];ms[i]=m;let r;
       try{r=tinh();}catch(_){ms[i]=save;continue;}
       if(r.manh.every(t=>t?.thong)){
         const v=cham461(r,k,nv,dao);if(v>score+1e-6){score=v;ket=r;continue;}
       }
       ms[i]=save;
     }
   }
 }
 return ket;
}

// 4.7.6 – separate grant, replacement and max-level operations.
const FAM473=['linh_thu','thu','trung','khoi_loi','thi','hon'];
const TENF473={linh_thu:'Linh thú',thu:'Ngự thú',trung:'Cổ trùng',khoi_loi:'Khôi lỗi',thi:'Thi khôi',hon:'Quỷ hồn'};
function commit473(ctx,tmp){
 const changes=[];for(const [to,from] of [[ctx.run,tmp.run],[ctx.meta,tmp.meta]])if(to&&from)for(const k of Object.keys(from)){
   const enc=JSON.stringify(from[k],(key,v)=>{if(typeof v==='number'&&!Number.isFinite(v))throw Error('Chỉ số không hợp lệ: '+key);return v;});
   if(enc!==JSON.stringify(to[k]))changes.push([to,k,from[k]]);
 }
 for(const [o,k,v] of changes)o[k]=v;
}
function giaoDich473(tt,ctx,fn){
 if(!ctx.run?.nhanVat||ctx.run.tran||ctx.run.active)throw Error('Kết thúc trận hoặc sự kiện trước.');
 const tmp={...ctx,run:saoMach(ctx.run),meta:saoMach(ctx.meta||{}),content:tt.content};
 const msg=fn(tmp);commit473(ctx,tmp);return msg;
}
function ghiBao473(tt,ctx,id){
 const c=ctx.content||tt.content,it=c.items.get(id);if(!it||Number(it.pham_cap)!==8)return;
 if(ctx.meta?.tienLo?.relics?.includes(id)||ctx.run.newRelics?.includes(id))return;
 const f=tt.core?.['progress/relics']?.recordRelic||tt.core?.index?.recordRelic;
 if(f&&ctx.meta){try{f({...ctx,content:c},id);return;}catch(e){canhBao431('Ghi Bảo lục',e);}}
 if(ctx.meta?.tienLo?.relics?.includes(id))return;
 ctx.run.newRelics=[...new Set([...(ctx.run.newRelics||[]),id])];
}
function demDo473(n){
 const m=new Map(),add=id=>{if(id)m.set(id,(m.get(id)||0)+1);};
 for(const x of n.kinhMach?.manh||[])add(x.item);
 for(const [k,id] of Object.entries(n.trangBi||{}))if(k!=='di_hoa')add(id);
 if(n.fire?.id||n.trangBi?.di_hoa)add(n.fire?.id||n.trangBi.di_hoa);
 // Natal is a separate item reference, not necessarily a consumed bag item.
 return m;
}
function donDo473(tt,ctx,before){
 const n=ctx.run.nhanVat,old=demDo473(before),now=demDo473(n);
 const current=n.kinhMach?.loadouts?.[n.kinhMach.activeLoadout??0];if(current){current.pieces=saoMach(n.kinhMach.manh||[]);current.used=true;}
 const protectedIds=new Set([
  ...(n.lockedItems||[]),...(ctx.meta?.vatTheoKiep||[]),...(before.k455KeThua473||[]),n.natal?.item,before.natal?.item,n.fire?.id,
  ...(n.kinhMach?.loadouts||[]).flatMap((l,j)=>j===(n.kinhMach.activeLoadout??0)?[]:(l.pieces||[]).map(x=>x.item))
 ]);
 let removed=0;
 for(const id of new Set([...now.keys(),n.natal?.item]))if(id&&tt.content.items.has(id))ghiBao473(tt,ctx,id);
 for(const [id,qty] of old){
  if(!tt.content.items.has(id)||protectedIds.has(id))continue;
  const count=Math.max(0,Number(n.tuiDo?.[id])||0),oldCount=Math.max(0,Number(before.tuiDo?.[id])||0),remain=now.get(id)||0;
  const take=Math.max(0,Math.min(qty-remain,count-remain,oldCount));
  if(!take)continue;
  ghiBao473(tt,ctx,id);removed+=take;
  if(count===take){delete n.tuiDo[id];if(Array.isArray(n.xepTui))n.xepTui=n.xepTui.map(v=>v===id?null:v);}
  else n.tuiDo[id]=count-take;
 }
 return removed;
}
function natalCap473(tt,n){
 const cap=tt.core['character/natalStats']?.maxGradeForRealm?.(n.canhGioi);
 return Number.isFinite(cap)?cap:Math.min(tt.core['balance/natal']?.NATAL_MAX_GRADE??7,Math.max(2,n.canhGioi+2));
}
function doiLua473(tt,ctx,school,ta,force=false){
 const n=ctx.run.nhanVat,c=tt.content,f=tt.core['character/fire'];if(!f?.fireTierCap||!f?.fireElementsOf)return 'Thiếu API dị hỏa.';
 const old=c.items.get(n.fire?.id),realm=n.canhGioi;
 if(old&&!force)return 'Giữ dị hỏa đang luyện.';
 const g=tt.core['character/gradeOrder']||tt.core['character/pham'],cap=realm>=(tt.core['balance/combat']?.REALM_MAX??5)?8:(g?.gradeForRealm?.(realm)??Math.min(7,realm+2)),hs=he42(n,school);
 const evalFit=t=>{const he=dsDao(t.he);return Number(f.fireFitOf?.(n,he)?.factor||0)+2*Number(he.some(x=>hs.includes(x)));};
 const pool=[...c.items.values()].filter(t=>t.loai==='di_hoa'&&rankMon(tt,t.pham_cap)<=rankMon(tt,cap)&&(capGoc.get(t.id)??t.canh_gioi??0)<=realm)
  .sort((a,b)=>rankMon(tt,b.pham_cap)-rankMon(tt,a.pham_cap)||evalFit(b)-evalFit(a)||a.id.localeCompare(b.id));
 const best=pool[0];if(!best)return 'Chưa có dị hỏa theo cảnh giới.';
 if(old&&(old.id===best.id||rankMon(tt,n.fire.grade??old.pham_cap)>rankMon(tt,best.pham_cap)||rankMon(tt,old.pham_cap)===rankMon(tt,best.pham_cap)&&evalFit(old)>=evalFit(best)))return 'Giữ dị hỏa '+old.ten;
 n.tuiDo??={};n.tuiDo[best.id]=Math.max(1,n.tuiDo[best.id]||0);
 n.fire={id:best.id,grade:best.pham_cap,refined:true,exp:0,tier:1};n.fireToxin=0;n.trangBi??={};n.trangBi.di_hoa=best.id;
 ghiBao473(tt,ctx,best.id);return 'Dị hỏa '+best.ten+' · bậc 1';
}
function doiGioi473(tt,ctx,dao,force=false){
 const n=ctx.run.nhanVat,changed=force||n.k455SpecialRealm473===undefined||n.canhGioi>n.k455SpecialRealm473;
 const a=tt.core.index;
 const msg=[];
 if(a?.setNatalItem&&a?.natalCandidates&&(changed||!n.natal?.item)){
  const old=n.natal?.item,list=natalList470(tt,n,dao).filter(t=>rankMon(tt,t.pham_cap)<=rankMon(tt,natalCap473(tt,n)));
  const def=tt.content.items.get(old),best=list[0],w=vuKhi470[phaiKey470(dao.school)],wrong=dao.school&&(w?def?.vu_khi!==w:dungDao470(def,dao.school)<3);
  if(best&&(!old||wrong||rankMon(tt,best.pham_cap)>rankMon(tt,n.natal?.grade??def?.pham_cap??0)))msg.push(doiBanMenh470(tt,ctx,dao,true));
  else msg.push('Giữ bản mệnh hiện tại.');
 }
 msg.push(doiLua473(tt,ctx,dao.school,dao.ta,changed));
 n.k455SpecialRealm473=n.canhGioi;return msg.join(' · ');
}
function kho473(tt){
 const c=tt.content,i=tt.core.index,all=[];
 for(const kind of FAM473){
  const pool=i.findFamiliarTemplates(c,kind,'',c.enemies.size+1)||[];for(const e of pool)if(e?.id&&!all.some(q=>q.kind===kind&&q.e.id===e.id))all.push({kind,e});
 }
 return all;
}
function nhanFam473(tt,ctx,pool,max=false){
 const n=ctx.run.nhanVat,i=tt.core.index,b=tt.core['balance/familiar']||{};
 n.familiars??=[];n.k455Bag=Math.max(n.k455Bag||0,n.familiars.length+pool.length+10);
 const create=i.createDevFamiliar||tt.core['dev/dev_familiar']?.createDevFamiliar;
 if(!create)throw Error('Game thiếu API tạo ngự linh.');
 let added=0,up=0,skip=0,missing=0;const plan=max?famPlan476(tt,n):null;
 for(const {kind,e} of pool){
  let f=n.familiars.find(q=>q.kind===kind&&q.template===e.id);
  if(!f){try{create(ctx,{kind,template:e.id,realm:Math.min(e.canh_gioi??0,n.canhGioi),stage:0,equip:false});}catch(_){skip++;continue;}f=n.familiars.find(q=>q.kind===kind&&q.template===e.id);if(!f){skip++;continue;}added++;}
  if(max){missing+=maxFam473(tt,ctx,f,n.path==='ta',plan).missing;up++;}
 }
 if(max){for(const f of n.familiars)if(FAM473.includes(f.kind)&&tt.content.enemies.has(f.template)&&!pool.some(q=>q.kind===f.kind&&q.e.id===f.template)){missing+=maxFam473(tt,ctx,f,n.path==='ta',plan).missing;up++;}
 n.familiarBagLevel=Math.max(n.familiarBagLevel||0,b.FAMILIAR_BAG_UPGRADES?.length||0);n.ritualLevel=Math.max(n.ritualLevel||0,b.RITUAL_UPGRADES?.length||0);i.setOpenSlots?.(ctx,true);}
 return 'Nhận '+added+' · Nâng '+up+(max&&up?' (tư chất bậc '+maxAptitude475(tt)+')':'')+' · Bỏ qua '+skip+(missing?' · Còn '+missing+' ô chưa có lựa chọn hợp lệ':'');
}
function natalFactor490(n){return n?.natal?.item&&n.k455Natal490?.item===n.natal.item&&n.k455Natal490?.grade===8?1.5:1;}
function ganNatal490(tt,mod){
 for(const key of ['natalPiece','natalBonus'])if(typeof tt.core?.['character/natalOutput']?.[key]==='function')thu431('Bản mệnh · '+key,()=>patch431(tt,mod,'core/character/natalOutput',key,orig=>function(n){const v=orig.apply(this,arguments),f=natalFactor490(n);if(!v||f===1)return v;
   if(key==='natalPiece')return {...v,heSo:safeMul490(v.heSo,f)};
   const out={...v};for(const x of ['hoThe','khiHuyet','spirit'])if(Number.isFinite(out[x]))out[x]=safeMul490(out[x],f);return out;
 }));
}
function ascNatal490(tt,ctx,grade){
 const n=ctx.run.nhanVat,cap=tt.core['balance/natal']?.NATAL_MAX_GRADE??7;if(!n.natal?.item)throw Error('Chưa có bản mệnh.');
 const old=n.natal.item,keep=saoMach(n.natal);tt.core.index.setNatalGrade(ctx,Math.min(cap,grade));
 if(n.natal?.item!==old||n.natal.grade!==Math.min(cap,grade))throw Error('Game chưa cho thăng phẩm.');
 // Preserve runes and refinement; native grade remains save-valid.
 n.natal={...n.natal,exp:keep.exp,innate:keep.innate,runes:keep.runes};
 if(grade===8)n.k455Natal490={item:old,grade:8};else delete n.k455Natal490;
 return 'Bản mệnh '+(grade===8?'Nghịch Thiên · Bất Diệt (cường hóa mod ×1,5, phẩm gốc Thần)':grade===7?'Thần phẩm':'Tiên phẩm');
}
function maxNatal473(tt,ctx){
 const n=ctx.run.nhanVat,i=tt.core.index,b=tt.core['balance/natal']||{},a=tt.core['character/natal']||{},r=tt.core['character/natalRunes']||{};
 if(!n.natal?.item)return false;
 i.setNatalGrade(ctx,b.NATAL_MAX_GRADE??7);i.setNatalTier(ctx,(b.NATAL_TIER_EXP?.length||4)-1);
 const cap=b.NATAL_RUNE_MAX_LEVEL??4;i.giveAllNatalRunes(ctx,cap);
 delete n.natal.damagedUntil;if(n.natal.innate)Object.assign(n.natal.innate,{level:cap,paid:true,mutant:true});
 for(const v of Object.values(n.natalRunes||{}))Object.assign(v,{level:cap,paid:true,mutant:true});
 const defs=a.RUNES||r.RUNES;const slot=a.natalSlotCount||tt.core['character/natalStats']?.natalSlotCount;
 if(a.engraveBlock&&a.applyEngrave&&slot&&defs){n.natal.runes??=[];for(const id of Object.keys(defs)){if(n.natal.runes.length>=slot(n.natal))break;if(n.natalRunes?.[id]&&!n.natal.runes.includes(id)&&!a.engraveBlock(n,id,defs))a.applyEngrave(n,id);}}
 return true;
}
function maxLua473(tt,ctx){
 const n=ctx.run.nhanVat,f=tt.core['character/fire'],it=tt.content.items.get(n.fire?.id);
 if(!it||!f?.fireTierCap||!f?.fireElementsOf)return false;
 const st=n.fire,b=tt.core['balance/fire']||tt.core['balance/flame']||{};st.grade=Math.max(it.pham_cap,st.grade||0,8);
 const elements=f.fireElementsOf(it,st);if(elements.length<(b.FIRE_MAX_ELEMENTS??2)&&!st.extraHe){const choices=HE4.filter(h=>!elements.includes(h)).sort((x,y)=>(f.fireFitOf?.(n,[...elements,y])?.factor||0)-(f.fireFitOf?.(n,[...elements,x])?.factor||0));if(choices.length)st.extraHe=choices[0];}
 if(!st.extraStyle)st.extraStyle=(n.path==='ta'?['soul','breach']:['exorcise','cleanse']).find(x=>x!==it.kieu_di_hoa);
 st.tier=f.fireTierCap(st.grade,f.fireElementsOf(it,st).length);st.exp=0;st.refined=true;n.fireToxin=0;return true;
}
function nang473(tt,ctx,selected){
 const n=ctx.run.nhanVat,sel=new Set(selected),out=[];
 if(sel.has('natal'))out.push(maxNatal473(tt,ctx)?'Bản mệnh tối đa':'Chưa có bản mệnh');
 if(sel.has('fire'))out.push(maxLua473(tt,ctx)?'Dị hỏa tối đa':'Chưa có dị hỏa');
 const plan=FAM473.some(k=>sel.has(k))?famPlan476(tt,n):null;
 for(const k of FAM473)if(sel.has(k)){let count=0,missing=0,learned=0;for(const f of n.familiars||[])if(f.kind===k&&tt.content.enemies.has(f.template)){const r=maxFam473(tt,ctx,f,n.path==='ta',plan);missing+=r.missing;learned+=r.studied;count++;}out.push(TENF473[k]+' '+count+(count?' (tư chất bậc '+maxAptitude475(tt)+')':'')+(k==='linh_thu'&&count?' · Học theo '+learned+' chiêu':'')+(missing?' · thiếu '+missing+' ô hợp lệ':''));}
 return out.join(' · ')||'Chưa chọn mục.';
}
function bangNang473(el,tt){
 const make=t=>document.createElement(t),box=make('div'),out=make('small'),details=make('div'),head=make('strong');head.textContent='Ngự Linh Viên Mãn';
 box.style.cssText='width:100%;display:grid;gap:6px';details.hidden=true;
 const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{try{fn();}catch(e){out.textContent=e.message||String(e);tt.ui.toast(out.textContent);}}});
 const act=fn=>{let m;tt.game.dev(ctx=>{m=giaoDich473(tt,ctx,fn);});out.textContent=m;tt.ui.toast(m);};
 const opts=[['natal','Bản mệnh'],['fire','Dị hỏa'],...FAM473.map(k=>[k,TENF473[k]])],checks=[];
 const all=make('input');all.type='checkbox';const al=make('label');al.append(all,' Chọn tất cả');details.append(al);
 for(const [key,name] of opts){const l=make('label'),c=make('input');c.type='checkbox';l.style.cssText='display:block';l.append(c,' '+name);checks.push([key,c]);details.append(l);c.onchange=()=>{all.checked=checks.every(x=>x[1].checked);};}
 all.onchange=()=>checks.forEach(x=>x[1].checked=all.checked);
 details.append(btn('Áp dụng nâng tối đa',()=>act(ctx=>nang473(tt,ctx,checks.filter(x=>x[1].checked).map(x=>x[0])))));
 const grade=make('select');for(const [id,label] of [[6,'Tiên phẩm'],[7,'Thần phẩm'],[8,'Nghịch Thiên · Bất Diệt']]){const op=make('option');op.value=String(id);op.textContent=label;grade.append(op);}grade.value='8';details.append(grade,btn('Thăng phẩm bản mệnh',()=>act(ctx=>ascNatal490(tt,ctx,Number(grade.value)))));
 box.append(head,btn('Nhận tất cả ngự linh và nâng tối đa',()=>act(ctx=>nhanFam473(tt,ctx,kho473(tt),true))),btn('Nâng tối đa',()=>{details.hidden=!details.hidden;}),details,out);el.append(box);
}
function bangTai473(el,tt){
 const make=t=>document.createElement(t),head=make('strong'),qty=make('input'),name=make('input'),kind=make('select'),grade=make('select'),list=make('div'),out=make('small'),box=make('section');
 head.textContent='Linh thạch · Ngự linh';qty.type='number';qty.min='1';qty.step='1';qty.value='100000';name.type='search';name.placeholder='Tìm ngự linh theo tên';
 box.style.cssText='display:grid;gap:7px';list.style.cssText='max-height:320px;overflow:auto';let page=0,last=[];
 const op=(s,v,t)=>{const o=make('option');o.value=v;o.textContent=t;s.append(o);};
 op(kind,'all','Mọi loại ngự linh');for(const k of FAM473)op(kind,k,TENF473[k]);
 op(grade,'all','Mọi cảnh giới khuôn');const realms=tt.core['balance/combat']?.REALM_MAX??5;for(let r=0;r<=realms;r++)op(grade,String(r),tt.core.index.tenCanhGioi?.(r,0)||'Cảnh giới '+r);
 const btn=(text,fn)=>tt.ui.kit.button({text,onClick:()=>{try{fn();}catch(e){out.textContent=e.message||String(e);tt.ui.toast(out.textContent);}}});
 const act=fn=>{let m;tt.game.dev(ctx=>{m=giaoDich473(tt,ctx,fn);});out.textContent=m;tt.ui.toast(m);};
 const give=pool=>{act(ctx=>nhanFam473(tt,ctx,pool,false));render();};
 const money=btn('Nhận linh thạch',()=>act(ctx=>{const n=ctx.run.nhanVat,q=Number(qty.value),v=n.linhThach;
 if(!Number.isSafeInteger(q)||q<1||!Number.isSafeInteger(v)||v<0||!Number.isSafeInteger(v+q))throw Error('Số linh thạch vượt giới hạn số nguyên an toàn.');
 n.linhThach=v+q;return 'Linh thạch: '+n.linhThach.toLocaleString('vi-VN');}));
 const filtered=()=>kho473(tt).filter(({kind:k,e})=>(kind.value==='all'||kind.value===k)&&(grade.value==='all'||Number(e.canh_gioi||0)===Number(grade.value))&&boDau(e.ten+' '+e.id).includes(boDau(name.value||'')));
 const prev=btn('‹ Trước',()=>{page=Math.max(0,page-1);render();}),next=btn('Sau ›',()=>{page++;render();}),count=make('small');
 function render(){last=filtered();page=Math.max(0,Math.min(page,Math.ceil(last.length/20)-1));list.textContent='';count.textContent=last.length+' khuôn · Trang '+(page+1)+'/'+Math.max(1,Math.ceil(last.length/20));prev.disabled=page===0;next.disabled=(page+1)*20>=last.length;
 for(const t of last.slice(page*20,(page+1)*20)){const row=make('div');row.style.cssText='display:flex;justify-content:space-between;align-items:center';row.append(t.e.ten+' · '+TENF473[t.kind],btn('Nhận',()=>give([t])));list.append(row);}}
 kind.onchange=grade.onchange=name.oninput=()=>{page=0;render();};
 box.append(head,qty,money,kind,grade,name,btn('Nhận theo bộ lọc',()=>give(filtered())),btn('Nhận tất cả ngự linh',()=>give(kho473(tt))),count,list,prev,next,out);el.append(box);render();
}
// Preserve explicit legal choices through legacy carry migration, and register real definitions before lookups.
function chonHoi473(tt,meta,c){
 const a=tt.core['progress/relicCarry'];if(!meta||!c?.items||!a?.relicCarryCandidates||!a?.relicCarrySlots)return [];
 const eligible=new Set(a.relicCarryCandidates(meta,c)),limit=a.relicCarrySlots(meta);
 if(!Number.isFinite(limit)||limit<0)return [];
 return [...new Set(meta.vatTheoKiep||[])].filter(id=>eligible.has(id)&&batDiet44(c.items.get(id))).slice(0,limit);
}
function ganHoi473(tt,mod){
 const patch=(path,key,wrap)=>{try{if(typeof mod.patchable==='function'&&!(mod.patchable(path)||[]).some(x=>x.path===path&&x.names.includes(key))){if(['prepareRelicCarry','createRun'].includes(key))canhBao431('Vong Xuyên '+key,'Game chưa mở hook này.');return false;}mod.patch(path,key,wrap);return true;}catch(e){canhBao431('Vong Xuyên '+key,e);return false;}};
 const p='core/progress/relicCarry';
 for(const key of ['relicPool','relicCarryCandidates','relicCarryChosen','selectRelicCarry','needsRelicCarrySelection'])
 patch(p,key,orig=>function(meta,c){thu431('Danh mục Vong Xuyên',()=>noiDungSom470(tt,c));migrate490(meta);return orig.apply(this,arguments);});
 patch(p,'migrateRelicCarry',orig=>function(meta,c){
  thu431('Danh mục Vong Xuyên',()=>noiDungSom470(tt,c));migrate490(meta);const chosen=thu431('Lựa chọn Vong Xuyên',()=>chonHoi473(tt,meta,c))||[],v=orig.apply(this,arguments);
  if(chosen.length&&!meta.vatTheoKiep?.length)meta.vatTheoKiep=chosen;return v;
 });
 patch(p,'prepareRelicCarry',orig=>function(meta,c){
  thu431('Danh mục Vong Xuyên',()=>noiDungSom470(tt,c));migrate490(meta);const chosen=thu431('Lựa chọn Vong Xuyên',()=>chonHoi473(tt,meta,c))||[],v=orig.apply(this,arguments);
  if(!Array.isArray(v)||!chosen.length)return v;
  const a=tt.core['progress/relicCarry'],cands=a.relicCarryCandidates(meta,c),slots=a.relicCarrySlots(meta);
  if(cands.length<=slots)return v;
  const safe=chosen.filter(id=>cands.includes(id));if(!safe.length||safe.every(id=>v.includes(id)))return v;
  meta.vatTheoKiep=safe;return [...new Set([...safe,...v.filter(id=>a.isCarryGuide?.(c.items.get(id)))])];
 });
 patch('core/progress/reincarnation','recordReincarnation',orig=>function(meta,run,c){
  thu431('Danh mục Vong Xuyên',()=>noiDungSom470(tt,c));
  if(c?.items&&run?.nhanVat)for(const id of daCo461(run.nhanVat))if(c.items.has(id))ghiBao473(tt,{run,meta,content:c},id);
  return orig.apply(this,arguments);
 });
 patch('core/kernel/run','createRun',orig=>function(env,meta,opts){
  const c=env?.content;thu431('Danh mục kiếp mới',()=>noiDungSom470(tt,c));migrate490(meta);
  const chosen=opts?.difficulty==='oneLife'?[]:(thu431('Lựa chọn Vong Xuyên',()=>chonHoi473(tt,meta,c))||[]),run=orig.apply(this,arguments);
  if(opts?.difficulty==='oneLife'||run?.difficulty==='oneLife'||!chosen.length||!run?.nhanVat||!c?.items)return run;
  const n=run.nhanVat;
  // Only repair already selected, legal IDs; never add an extra selection, never duplicate native grant.
  n.tuiDo??={};n.k455KeThua473=[...new Set(chosen)];
  for(const id of chosen)if(!daCo461(n).has(id)&&batDiet44(c.items.get(id))){n.tuiDo[id]=1;tt.core['progress/relics']?.markRelicTaken?.(run,c,id);}
  return run;
 });
}
function maxAptitude475(tt){
 const b=tt.core['balance/familiar']||{},i=tt.core.index||{};
 // The regular material-refinement cap and template cap are not the species' maximum.
 // Rare eggs/evolution can reach aptitude 6 even when normal acquisition is capped at 5.
 const cap=b.APTITUDE_MAX??i.APTITUDE_MAX??b.EVOLVE_APTITUDE_MAX??i.EVOLVE_APTITUDE_MAX;
 if(Number.isSafeInteger(cap)&&cap>0)return cap;
 const mult=b.FAMILIAR_APTITUDE_MULT??i.FAMILIAR_APTITUDE_MULT;
 if(Array.isArray(mult)&&mult.length>=5&&mult.length<=10)return mult.length;
 // Current exported API specifies tier 6; do not guess on an unsupported older build.
 throw Error('Game không công bố trần tư chất ngự linh; chưa nâng để bảo vệ save.');
}
function petStudyPlan477(tt,n,school,he,ta){
 const c=tt.content,i=tt.core.index||{},f=tt.core['familiar/index']||{},s=tt.core['familiar/study']||{},b=tt.core['balance/familiar']||{};
 const source=s.isStudySource||f.isStudySource||i.isStudySource,cap=s.studyCap||f.studyCap||i.studyCap;
 // No guessing a study-able item or slot cap on a game that does not expose the API.
 if(typeof source!=='function'||typeof cap!=='function')return null;
 let dao;try{dao=dao460(tt,n,ta,school,'combat');}catch(_){return null;}
 const valid=t=>t?.chieu?.dang==='cong'&&Number.isFinite(Number(t.chieu.uy))&&Number(t.chieu.uy)>0&&source(c,t.id);
 const pool=dao.all.filter(t=>{try{return valid(t);}catch(_){return false;}});
 const hs=new Set(he||[]),same=t=>dsDao(t.he).some(x=>hs.has(x)),direct=t=>school?dungDao470(t,school):0;
 // Exact school is primary (weapon/tag or custom item for that school); if there
 // are fewer than three, supplement only compatible school-element abilities.
 const exact=school?pool.filter(t=>direct(t)>=4):[];
 const compat=school?pool.filter(t=>direct(t)>=3||hs.size&&same(t)):hs.size?pool.filter(same):pool;
 const sort=(a,b)=>Number(b.chieu.uy)-Number(a.chieu.uy)||Number(same(b))-Number(same(a))||famSkillScore476(b.chieu)-famSkillScore476(a.chieu)||String(a.id).localeCompare(String(b.id));
 const ordered=[...new Set([...exact.sort(sort),...compat.sort(sort)].map(t=>t.id))];
 return {ids:ordered.slice(0,3),cap,need:Number.isSafeInteger(b.PET_STUDY_NEED)&&b.PET_STUDY_NEED>0?b.PET_STUDY_NEED:0};
}
function petStudyApply477(f,plan,locked,oldSkills){
 const p=plan.study;if(f.kind!=='linh_thu'||!p?.ids?.length)return null;
 let cap;try{cap=p.cap(f);}catch(_){return null;}
 if(!Number.isSafeInteger(cap)||cap<=0||!Number.isSafeInteger(f.skillSlots))return null;
 const old=new Set(f.studied||[]),permanent=locked.filter(id=>old.has(id)),room=Math.max(0,f.skillSlots-locked.filter(id=>!old.has(id)).length);
 const count=Math.min(3,cap,room),selected=[...new Set([...permanent,...p.ids])].slice(0,Math.max(count,permanent.length));
 if(!selected.length)return null;
 f.studied=selected;
 if(p.need){f.study={...(f.study||{})};for(const id of selected)f.study[id]=Math.max(Number(f.study[id])||0,p.need);}
 return {ids:selected,stale:oldSkills.filter(id=>old.has(id)&&!selected.includes(id))};
}

const famPool490=new WeakMap();
function famPlan476(tt,n,schoolOverride=null){
 const c=tt.content,i=tt.core.index||{},aw=tt.core['familiar/awaken']||{},fi=tt.core['familiar/index']||{},p=tt.core['familiar/passive']||{};
 const allHe=new Set([...HE4,'vo_sac']),validHe=v=>dsDao(v).filter(x=>allHe.has(x));
 const cfg=n.k455Build460,schools=phai41(tt,(cfg?.side||n.path)==='ta');let school=schoolOverride||schools.find(x=>x.id===(cfg?.school||n.k455Phai));
 let active;try{active=tt.core['progress/intent']?.activeIntent?.(n)?.key}catch(_){}
 const intent=active||n.chosenIntent||n.mainIntent;
 if(!school&&['kiem','the','dao','trong','am_khi','sat','tu_bi'].includes(intent))school=schools.find(x=>phaiKey470(x)===intent);
 const schoolHe=validHe(school?.loc?.he);
 let he=schoolOverride&&schoolHe.length?schoolHe:allHe.has(intent)?[intent]:intent==='ngu_hanh'?['kim','moc','thuy','hoa','tho']:schoolHe;
 if(!he.length){
   const roots=validHe(n.linhCan?.he||n.spiritRoot?.he),weight=new Map();
   for(const m of n.kinhMach?.manh||[]){const t=c.items?.get(m.item);if(!t?.chieu||t.chieu.dang!=='cong')continue;
     for(const x of validHe(t.he))if(!roots.length||roots.includes(x))weight.set(x,(weight.get(x)||0)+1+Math.max(0,soDao(t.chieu.uy)));
   }
   if(weight.size){const max=Math.max(...weight.values());he=[...weight].filter(([,w])=>w===max).map(([x])=>x);}
   else he=roots;
 }
 let shared=famPool490.get(c);const skillIds=new Set(shared?.skills||[]),traitIds=new Set(shared?.traits||[]);
 // Only use actual enemy abilities from creatures that can be familiars. The
 // native devour option filter decides which of these are legal for each recipient.
 if(!shared)for(const e of c.enemies?.values()||[]){if(!dsDao(e.ngu_linh?.loai).length)continue;
   for(const id of dsDao(e.chieu))if(c.chieuDich?.has(id))skillIds.add(id);
   for(const id of dsDao(e.dac_tinh))traitIds.add(id);
 }
 if(!shared)famPool490.set(c,{skills:[...skillIds],traits:[...traitIds]});
 const traitInfo=tt.core['combat/trait']?.TRAIT_INFO;
 const unusable=new Set(['tron_chay','tu_bao','borrowed_life']);
 const nativeTraits=tt.core['combat/trait']?.ENEMY_TRAITS;
 const traits=[...traitIds].filter(id=>!unusable.has(id)&&(!nativeTraits||nativeTraits.includes(id))&&(!traitInfo||traitInfo[id]));
 return {he,skills:[...skillIds],traits,insight:aw.insightPool||fi.insightPool||i.insightPool,devour:aw.devourOptions||fi.devourOptions||i.devourOptions,passive:p,study:petStudyPlan477(tt,n,school,he,(schoolOverride?.duong||cfg?.side||n.path)==='ta')};
}
function famSkill476(tt,id,f){
 const c=tt.content,s=c.chieuDich?.get(id);
 if(s)return {...s,he:dsDao(s.he).length?dsDao(s.he):dsDao(f.element)};
 const item=c.items?.get(id);
 return item?.chieu?{...item.chieu,he:dsDao(item.he)}:null;
}
function famSkillScore476(s){
 if(!s)return -Infinity;
 const uy=Math.max(0,soDao(s.uy)),hoi=Math.max(0,soDao(s.hoi));
 // Raw attack power is primary; prefer broad, piercing and shorter-cooldown
 // moves at comparable power. Control and support remain valid fallbacks.
 return uy*100+(s.scope==='all'?12:s.scope==='row'?5:0)+20*soDao(s.pierce)+Math.min(8,dsDao(s.effects).length*2)-Math.min(10,hoi*1.5);
}
function famFill476(tt,f,plan,ta){
 const c=tt.content,uniq=a=>[...new Set(a.filter(Boolean))],installed=f.installed||[],memo=new Map(),skill=id=>{if(!memo.has(id))memo.set(id,famSkill476(tt,id,f));return memo.get(id);},knownSkill=id=>!!skill(id);
 const oldSkills=uniq(f.skills||[]),oldTraits=uniq(f.traits||[]);
 const locked=uniq([...dsDao(f.sealSkills),...dsDao(f.sealSkill),...installed.filter(x=>x.kind==='skill').map(x=>x.id)]).filter(id=>oldSkills.includes(id));
 const grant=petStudyApply477(f,plan,locked,oldSkills),study=new Set(f.studied||[]);
 const protectedSkill=uniq([...locked,...study].filter(id=>oldSkills.includes(id)||grant?.ids.includes(id)));
 const protectedTrait=uniq(installed.filter(x=>x.kind==='trait').map(x=>x.id)).filter(id=>oldTraits.includes(id));
 const stale=new Set(grant?.stale||[]),skillSet=new Set(oldSkills.filter(id=>knownSkill(id)&&!stale.has(id))),traitSet=new Set(oldTraits),probe={...f,skills:[],traits:[],installed:[],studied:[],sealSkills:[],sealSkill:undefined};
 const e=c.enemies.get(f.template);
 for(const id of dsDao(e?.chieu))if(knownSkill(id)&&!stale.has(id))skillSet.add(id);
 const add=opts=>{for(const q of opts||[]){if(q.kind==='skill'&&!q.study&&knownSkill(q.id)&&!stale.has(q.id))skillSet.add(q.id);if(q.kind==='trait'&&q.id)traitSet.add(q.id);}};
 // Query on a detached copy to expose all available slots, including a filled old build.
 if(plan.insight){try{add(plan.insight(c,probe));}catch(_){}}
 if(plan.devour){
   // Read-only candidate query. No pet is created, sacrificed or mutated.
   const donor={...probe,id:'k455_candidate',skills:plan.skills,traits:plan.traits,passives:[]};
   try{add(plan.devour(c,probe,donor));}catch(_){}
 }
 const hs=plan.he.length?plan.he:dsDao(f.element);
 const affinity=s=>{if(!hs.length)return 1;const he=dsDao(s?.he);return he.some(x=>hs.includes(x))?2:he.includes('vo_sac')?1:0;};
 const skillRank=(x,y)=>{const a=skill(x),b=skill(y);return Number(b?.dang==='cong'&&affinity(b)===2)-Number(a?.dang==='cong'&&affinity(a)===2)||affinity(b)-affinity(a)||Number(b?.dang==='cong')-Number(a?.dang==='cong')||famSkillScore476(b)-famSkillScore476(a)||x.localeCompare(y);};
 // Preserve permanent seals, studied techniques and installed talismans.
 const skills=uniq([...protectedSkill,...[...skillSet].sort(skillRank)]).slice(0,Math.max(f.skillSlots,protectedSkill.length));
 const traitRank=['niet_ban','hut_huyet','hoi_sinh','giap_da','phan_chan','hu_anh','nguyen_to','cuong_bao','kiem_y','ket_tran','phan_than','bay_dan','goi_bay','cau_vien'];
 if(f.kind==='khoi_loi')traitRank.splice(0,0,'giap_da','phan_chan');
 if(f.kind==='thi'||f.kind==='hon'||ta)traitRank.splice(0,0,'hut_huyet','cuong_bao');
 const traitScore=id=>{const a=traitRank.indexOf(id);return a<0?0:100-a;};
 const bad=new Set(['tron_chay','tu_bao','borrowed_life']);
 const traits=uniq([...protectedTrait,...[...traitSet].filter(id=>!bad.has(id)).sort((a,b)=>traitScore(b)-traitScore(a)||a.localeCompare(b))]).slice(0,Math.max(f.traitSlots,protectedTrait.length));
 f.skills=skills;f.traits=traits;if(grant)f.studied=f.studied.filter(id=>skills.includes(id));
 f.skillTiers=Object.fromEntries(skills.filter(id=>!study.has(id)).map(id=>[id,3]));
 // Existing replacement dialogs no longer describe the new build.
 delete f.pendingInsight;delete f.replacing;delete f.insightSkipped;
 const b=tt.core['balance/familiar']||{},p=plan.passive||{},def=p.PASSIVES,cap=b.FAMILIAR_PASSIVE_MAX??4;
 const spent=id=>p.isSpentPassive?.(f,id)??(id==='bloodline'&&f.aptitude>=maxAptitude475(tt)||id==='prodigy'&&f.realm>=(tt.core['balance/combat']?.REALM_MAX??5));
 const birth=p.birthPassive?.(f.template)?.id||b.PASSIVE_BIRTH?.[f.template];
 const innate=!!p.innateDevour?.(f)||['thi','hon'].includes(f.kind)||(f.passives||[]).some(x=>x.id==='devour');
 const preferred=ta||['thi','hon','trung'].includes(f.kind)?['sovereign','double_strike','might','bloodrage','executioner','regen','tough','agile']:['sovereign','double_strike','might','tough','executioner','regen','agile','resolve'];
 const good=id=>!!id&&(!def||def[id]&&def[id].group!=='bad')&&!spent(id);
 const passives=uniq([birth,innate?'devour':null,...preferred,...(f.passives||[]).map(x=>x.id),...Object.keys(def||{})]).filter(good).slice(0,cap);
 f.passives=passives.map(id=>({id,tier:def?.[id]?.fixedTier??4}));
 return {skills:skills.length,traits:traits.length,passives:passives.length,studied:(f.studied||[]).filter(id=>skills.includes(id)).length,missing:Math.max(0,f.skillSlots-skills.length)+Math.max(0,f.traitSlots-traits.length)+Math.max(0,cap-passives.length)};
}

function maxFam473(tt,ctx,f,ta,plan=null){
  const n=ctx.run.nhanVat,i=tt.core.index,b=tt.core["balance/familiar"]||{},a=tt.core["familiar/index"]||{},apt=maxAptitude475(tt);
    f.realm=Math.max(f.realm||0,tt.core['balance/combat']?.REALM_MAX||5);f.stage=tt.core['kernel/realms']?.MINOR_STAGE_MAX??3; f.aptitude=apt;delete f.injury;
    f.skillSlots=Math.max(f.skillSlots||0,b.FAMILIAR_SKILL_MAX||4);
    f.traitSlots=Math.max(f.traitSlots||0,b.FAMILIAR_TRAIT_MAX||3);
    const e=tt.content.enemies.get(f.template);
    if(f.kind==='linh_thu'){f.bond=100;f.bondTrait??='ho_chu';f.transformed=true;}
    const result=famFill476(tt,f,plan||famPlan476(tt,n),ta);
    if(f.kind==='trung'){
      const line=a.swarmLineKey?.(tt.content,f)||e?.dong||f.template;
      if(!n.familiars.some(q=>q!==f&&q.kind==='trung'&&q.king&&(a.swarmLineKey?.(tt.content,q)||tt.content.enemies.get(q.template)?.dong||q.template)===line))f.king=true;
      f.swarm=100;f.heads=Math.max(f.heads||0,a.kingHeads?.(f.realm)||b.KING_HEADS?.[f.realm]||1000);
    }
    i.fillFamiliarExp?.(ctx,f.id);
    const limit=tt.core['familiar/growth']?.stageThreshold?.(f);
    if(Number.isFinite(limit))f.exp=Math.max(limit,f.exp||0);
    return result;
  }

(window.tuTienMods ??= []).push({
  id: 'kiep455_chi_so',
  name: 'Nghịch Thiên Cải Mệnh',
  version: '4.9.0',
  apiVersion: 1,
  boot(tt, mod) {
    thu431('Đăng ký nội dung trước tải save',()=>som470(tt,mod));
    thu431('Vong Xuyên',()=>ganHoi473(tt,mod));
    thu431('Quy tắc',()=>gan4(tt,mod));thu431('Bảo hộ',()=>baoHo(tt,mod));
    for(const lib of ['character/npc_items','character/stash'])if(typeof tt.core?.[lib]?.carriableGear==='function'){
      thu431('Trang bị NPC',()=>patch431(tt,mod,'core/'+lib,'carriableGear',orig=>function(it,realm){
        if(moi44.has(it?.id)&&Number.isFinite(Number(realm))&&Number(realm)>=0)return true;
        return orig.apply(this,arguments);
      }));
    }
    try{thongBaoMach(tt,mod);}catch(e){loiBaoHo.push('Thông khí '+String(e));}
    try {
      let sheetHook=false;
      if(typeof tt.core?.['combat/sheet']?.playerSheet==='function')try{
        patch431(tt,mod,'core/combat/sheet','playerSheet',orig=>function(n){let sheet;gemDepth490++;try{sheet=orig.apply(this,arguments);}finally{gemDepth490--;}return sheetChau490(sheet,n,tt);});sheetHook=true;
      }catch(e){canhBao431('Bảng chỉ số châu',e);}
      if(!sheetHook)patch431(tt,mod,'core/combat/setup','taoBenTa',orig=>function(n){let u;gemDepth490++;try{u=orig.apply(this,arguments);}finally{gemDepth490--;}return congChau(u,n,tt);});
    }catch(e){loiCong=String(e);canhBao431('Bảo châu',e);}
    thu431('Bản mệnh thăng phẩm',()=>ganNatal490(tt,mod));
    thu431('Tư chất tăng trưởng',()=>gan45(tt,mod));
    thu431('Nhận diện phẩm tư chất',()=>gan478(tt,mod));
    thu431('Viên mãn 4.6',()=>gan460(tt,mod));
    // Gỡ lớp chặn dùng vật phẩm bằng điểm móc chính thức.
    try { mod.modify('itemUseBlock', () => null); }
    catch (e) { console.warn('itemUseBlock', e); }
  },
  ready(tt, mod) {
    ready472.add(tt);
    scheduleUpdate45(tt);
    thu431('Danh mục kiếp hiện tại',()=>noiDungSom470(tt,tt.content));
    // The factory may have run before assets were available: refresh icon references only.
    thu431('Biểu tượng chí bảo',()=>{taoBao(tt);tao44(tt);});
    for(const it of tt.content?.items?.values()||[])if(it.canh_gioi>0){try{it.canh_gioi=0}catch(_){}}
    if(loiChau)mod.log(loiChau);
    if(loiCong)tt.ui.toast('Không cộng được khí huyết/hộ thể/pháp lực: '+loiCong);
    thu431('Thù hận',()=>nutThu4(tt,mod));thu431('Dịch chuyển',()=>dich41(tt));
    try {
      mod.ui.addSlot?.('npcCard',{id:'truyen_cong',title:'Linh căn · Truyền công · Quan hệ',mount:theTruyenCong});
    } catch (err) { console.warn('npcCard',err); }
    thu431('Tự nâng cấp theo đột phá',()=>auto460(tt));
    const config43={
      id: 'apply_k455',fab:false,
      title: 'Nghịch Thiên Cải Mệnh (v4.9.0)',
      mount(el, tt) {
        const groups=muc43(el),[tu,tai,vien,ban]=groups;
        thu431('Cập nhật',()=>bangUpdate45(tai,tt));
        if(loiBaoHo.length){
          const note=document.createElement('pre');note.style.cssText='white-space:pre-wrap;font-size:12px';
          note.textContent='NTCM 4.9.0 · '+(tt.gameVersion||'')+'\n'+loiBaoHo.join('\n');tai.append(note);
        }
        const dongTimNguoi=thu431('Ban thưởng',()=>timNguoiDao(ban,tt));
        thu431('Tài nguyên',()=>bangMoi(tai,tt));thu431('Viên mãn',()=>bangDao(vien,tt,tai));thu431('Bách nghệ và trang bị',()=>bang460(vien,tt));
        thu431('Tư chất và ban thưởng',()=>bang4(el,tt,groups));thu431('Thù hận',()=>bangThu(ban,tt,false,tai));
        const chon = (ds) => {
          const sel = document.createElement('select');
          ds.forEach((ten, i) => {
            const o = document.createElement('option');
            o.value = String(i);
            o.textContent = ten;
            sel.append(o);
          });
          sel.style.cssText = 'margin:12px 8px 8px 0;padding:6px';
          sel.value = '0';
          return sel;
        };
        const selCanh = chon(['Phàm Nhân','Luyện Khí','Trúc Cơ','Kết Đan','Nguyên Anh','Hóa Thần']);
        const selTieu = chon(['Sơ kỳ','Trung kỳ','Hậu kỳ','Đại viên mãn']);
        const dat = tt.ui.kit.button({
          text: 'Đặt lại cảnh giới đã chọn',
          onClick: () => {
            if (!tt.state()?.run?.nhanVat) { tt.ui.toast('Chưa có kiếp đang chơi.'); return; }
            const canh = Number(selCanh.value);
            tt.game.dev((ctx) => {
              const nv = ctx.run.nhanVat;
              const old=tienDo45(nv),realmBefore473=nv.canhGioi;khoiPhuc45(nv);
              tt.core.index.setRealm?.(ctx,canh,canh===0?0:Number(selTieu.value));
              nv.canhGioi = canh;
              nv.tieuCanhGioi = canh === 0 ? 0 : Number(selTieu.value);
              nv.tuVi = 0;
              nv.binhCanh = 0;
              // Bỏ phẩm của các cảnh giới cao hơn mức vừa đặt.
              for (const k of Object.keys(nv.phamChat || {})) {
                if (Number(k) > canh) delete nv.phamChat[k];
              }
              tangCanh45(nv,old);if(coThe45(nv))capMach45(tt,nv);if(nv.canhGioi<realmBefore473)nv.k455SpecialRealm473=nv.canhGioi;
            });
            tt.ui.toast('Đã đặt lại cảnh giới. Hãy lưu game.');
          },
        });
        vien.append(selCanh, selTieu, dat);

        // Xuất cấu trúc dữ liệu để làm tiếp phần người nhà, nhân mạch, lọc túi.
        const out = document.createElement('textarea');
        out.readOnly = true;
        out.style.cssText = 'width:100%;height:160px;margin-top:12px;display:none';
        const x = tt.ui.kit.button({
          text: 'Xuất dữ liệu kiếp hiện tại',
          onClick: () => {
            const run = tt.state().run;
            if (!run) { tt.ui.toast('Chưa có kiếp đang chơi.'); return; }
            out.value = JSON.stringify({ apiTt: Object.keys(tt), apiGame: Object.keys(tt.game || {}), apiMod: Object.keys(mod), modify: String(mod.modify), nguCanhSatThuong, mon: ['Vạn Ma Châu', 'Thái Cổ Long Lân', 'Tru Tiên Kiếm', 'Tụ Linh Châu'].map((ten) => tim(tt, ten)), run });
            out.style.display = 'block';
            out.select();
            navigator.clipboard?.writeText(out.value).then(
              () => tt.ui.toast('Đã sao chép dữ liệu.'),
              () => tt.ui.toast('Hãy sao chép thủ công trong ô bên dưới.'),
            );
          },
        });
        tai.append(x, out);
        return dongTimNguoi;
      },
    };
    thu431('Bảng chính',()=>mod.ui.addPanel(config43));
    thu431('Nút chính',()=>menu43(tt,config43.mount));
  },
});
