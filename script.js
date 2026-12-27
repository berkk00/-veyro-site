
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("tr-TR").format(n) + " TL";
let category = "Tümü", selected = null, selectedSize = "", cart = [];
let query = "";
const normalize = s => s.toLocaleLowerCase("tr-TR");
function openDialog(id) { const d=$(id); if(!d.open) d.showModal(); }
function closeDialog(id) { const d=$(id); if(d.open) d.close(); }
function closeMenu(){ closeDialog("menuPanel"); }
function makeButton(label, fn, cls="") {
 const b=document.createElement("button"); b.type="button"; b.textContent=label; b.className=cls; b.addEventListener("click",fn); return b;
}
function setCategory(c) {
 category=c; $("color").value=""; $("sizeFilter").value=""; $("search").value=""; query="";
 closeMenu(); renderCategories(); renderProducts();
}
function renderCategories(){
 for(const id of ["categories","menuCategories"]){
  const el=$(id); el.replaceChildren();
  ["Tümü",...CATEGORIES].forEach(c=>{
   const b=makeButton(c,()=>{setCategory(c); $("collection").scrollIntoView({behavior:"smooth"});}, c===category?"chosen":"");
   b.setAttribute("aria-pressed",String(c===category)); el.append(b);
  });
 }
}
function renderProducts(){
 let list=PRODUCTS.filter(p=>(category==="Tümü"||p.category===category)&&
 (!$("color").value||p.color===$("color").value)&&
 (!$("sizeFilter").value||p.sizes.includes($("sizeFilter").value))&&
 (!query||normalize(p.name+" "+p.color+" "+p.category).includes(normalize(query))));
 const sort=$("sort").value;
 if(sort==="low") list.sort((a,b)=>a.price-b.price);
 if(sort==="high") list.sort((a,b)=>b.price-a.price);
 if(sort==="new") list.reverse(); // Son eklenen ürün listenin sonunda olmalı.
 $("products").replaceChildren();
 list.forEach(p=>{
  const b=makeButton("",()=>openProduct(p),"product");
  const img=document.createElement("img"); img.src=p.image; img.alt=p.name; img.loading="lazy";
  const name=document.createElement("span"); name.className="product-name"; name.textContent=p.name;
  const price=document.createElement("span"); price.className="product-price"; price.textContent=money(p.price);
  b.append(img,name,price); $("products").append(b);
 });
 $("empty").hidden=list.length!==0; $("resultCount").textContent=list.length+" ürün";
}
function openProduct(p){
 selected=p; selectedSize="";
 $("detailImage").src=p.image; $("detailImage").alt=p.name;
 $("detailName").textContent=p.name; $("detailPrice").textContent=money(p.price);
 $("detailCategory").textContent=p.category; $("detailColor").textContent="Renk: "+p.color;
 $("sizeError").textContent=""; $("sizes").replaceChildren();
 p.sizes.forEach(size=>{
  const b=makeButton(size,()=>{
   selectedSize=size; $("sizeError").textContent="";
   [...$("sizes").children].forEach(x=>{x.classList.toggle("chosen",x===b);x.setAttribute("aria-pressed",String(x===b));});
  }); b.setAttribute("aria-pressed","false"); $("sizes").append(b);
 });
 openDialog("productDetail");
}
$("addCart").onclick=()=>{
 if(!selected || !selectedSize){$("sizeError").textContent="Lütfen beden seçin.";return;}
 const item=cart.find(x=>x.id===selected.id&&x.size===selectedSize);
 if(item) item.qty++; else cart.push({id:selected.id,size:selectedSize,qty:1});
 renderCart(); closeDialog("productDetail"); openDialog("cartPanel");
};
const productFor = item => PRODUCTS.find(p=>p.id===item.id);
const total = () => cart.reduce((n,x)=>n+productFor(x).price*x.qty,0);
function renderCart(){
 $("cartItems").replaceChildren();
 if(!cart.length){const p=document.createElement("p");p.textContent="Sepetiniz boş."; $("cartItems").append(p);}
 cart.forEach((item,i)=>{
  const p=productFor(item), row=document.createElement("div");row.className="cart-row";
  const img=document.createElement("img");img.src=p.image;img.alt=p.name;
  const info=document.createElement("div"), name=document.createElement("strong");name.textContent=p.name;
  const desc=document.createElement("p");desc.textContent="Beden: "+item.size+" · "+money(p.price*item.qty);
  const controls=document.createElement("div");controls.className="quantity";
  controls.append(makeButton("−",()=>{if(--item.qty<=0)cart.splice(i,1);renderCart();}),document.createTextNode(String(item.qty)),makeButton("+",()=>{item.qty++;renderCart();}),makeButton("Kaldır",()=>{cart.splice(i,1);renderCart();},"remove"));
  info.append(name,desc,controls);row.append(img,info);$("cartItems").append(row);
 });
 $("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);
 $("cartTotal").textContent="Toplam: "+money(total()); $("checkout").disabled=!cart.length;
}
$("checkout").onclick=()=>{
 if(!cart.length)return;
 $("orderSummary").replaceChildren();
 cart.forEach(x=>{const p=productFor(x),line=document.createElement("p");line.textContent=p.name+" / "+x.size+" × "+x.qty+" — "+money(p.price*x.qty);$("orderSummary").append(line);});
 const t=document.createElement("strong");t.textContent="Toplam: "+money(total());$("orderSummary").append(t);
 $("orderError").textContent="";closeDialog("cartPanel");openDialog("orderForm");
};
$("orderFormElement").addEventListener("submit",async e=>{
 e.preventDefault(); if(!cart.length)return;
 const btn=e.currentTarget.querySelector("button[type=submit]");if(btn.disabled)return;
 const data=new FormData();data.append("_subject","VEYRO Yeni Sipariş");
 for(const [label,id] of [["Ad Soyad","customerName"],["Telefon","customerPhone"],["İl","customerCity"],["İlçe","customerDistrict"],["Adres","customerAddress"]]) data.append(label,$(id).value.trim());
 const amount=total();
 data.append("Sipariş Detayları",cart.map(x=>{const p=productFor(x);return p.name+" / "+x.size+" / "+x.qty+" adet / "+money(p.price*x.qty);}).join("\n"));
 data.append("Toplam Tutar",money(amount));
 btn.disabled=true;btn.textContent="GÖNDERİLİYOR...";$("orderError").textContent="";
 try{
  const res=await fetch("https://formspree.io/f/mqpkznnp",{method:"POST",body:data,headers:{Accept:"application/json"}});
  if(!res.ok) throw Error("Gönderilemedi");
  cart=[];renderCart();e.target.reset();closeDialog("orderForm");
  $("successTotal").textContent="Sipariş toplamı: "+money(amount);openDialog("successMessage");
 }catch(err){$("orderError").textContent="Sipariş gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin.";}
 finally{btn.disabled=false;btn.textContent="SİPARİŞİ GÖNDER";}
});
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
$("menuBtn").onclick=()=>openDialog("menuPanel");
$("cartBtn").onclick=()=>openDialog("cartPanel");
$("searchBtn").onclick=()=>{$("searchArea").hidden=false;$("collection").scrollIntoView({behavior:"smooth"});$("search").focus({preventScroll:true});};
$("search").oninput=e=>{query=e.target.value;renderProducts();};
for(const id of ["color","sizeFilter","sort"]) $(id).onchange=renderProducts;
for(const [id,values] of [["color",[...new Set(PRODUCTS.map(p=>p.color))]],["sizeFilter",[...new Set(PRODUCTS.flatMap(p=>p.sizes))]]]){
 values.forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;$(id).append(o);});
}
$("homeBtn").onclick=e=>{e.preventDefault();setCategory("Tümü");$("searchArea").hidden=true;$("sort").value="default";renderProducts();window.scrollTo({top:0,behavior:"smooth"});};
renderCategories();renderProducts();renderCart();

    function showInfo(type) {
      const modal =
        document.getElementById("infoModal");
      const title =
        document.getElementById("infoTitle");
      const content =
        document.getElementById("infoContent");
      if (!modal || !title || !content) {
        return;
      }
      closeMenu();
      if (type === "about") {
        title.textContent =
          "Hakkımızda";
        content.innerHTML = `
          <p>
            VEYRO, modern ve rahat giyim
            tarzını sevenler için oluşturulmuş
            bir markadır.
          </p>
          <p>
            Amacımız sade, kaliteli ve günlük
            kullanıma uygun ürünleri sizlerle
            buluşturmak.
          </p>
        `;
      }
      if (type === "contact") {
        title.textContent =
          "İletişim";
        content.innerHTML = `
          <div class="contact-item">
            <strong>
              E-posta
            </strong>
            <span>
              berkankorkmaz65@icloud.com
            </span>
          </div>
          <div class="contact-item">
            <strong>
              Instagram
            </strong>
            <span>
              @41berkk.1
            </span>
          </div>
          <div class="contact-item">
            <strong>
              Müşteri Hizmetleri
              05072142165 📞
            </strong>
            <span>
              Siparişleriniz ve sorularınız
              için bizimle iletişime
              geçebilirsiniz.
            </span>
          </div>
        `;
      }
      if (type === "shipping") {
        title.textContent =
          "Kargo ve Teslimat";
        content.innerHTML = `
          <p>
            Siparişiniz onaylandıktan sonra
            hazırlanarak kargoya teslim edilir.
          </p>
          <p>
            Kargo süresi bulunduğunuz bölgeye
            ve kargo firmasına göre değişiklik
            gösterebilir.
          </p>
          <p>
            Siparişiniz kargoya verildiğinde
            gerekli bilgiler tarafınıza
            iletilir.
          </p>
        `;
      }
      if (type === "returns") {
        title.textContent =
          "İade ve Değişim";
        content.innerHTML = `
          <p>
            İade ve değişim işlemleri için
            öncelikle bizimle iletişime
            geçmeniz gerekmektedir.
          </p>
          <p>
            Ürünün kullanılmamış ve yeniden
            satışa uygun durumda olması gerekir.
          </p>
          <p>
            Detaylı bilgi için iletişim
            bölümünden bizimle iletişime
            geçebilirsiniz.
          </p>
        `;
      }
      if (type === "privacy") {
        title.textContent =
          "Gizlilik";
        content.innerHTML = `
          <p>
            Sipariş sırasında paylaştığınız
            bilgiler siparişinizi hazırlamak
            ve sizinle iletişim kurmak amacıyla
            kullanılır.
          </p>
          <p>
            Bilgilerinizin güvenliğine
            önem veriyoruz.
          </p>
        `;
      }
      if (!modal.open) modal.showModal();
      
    }
    function closeInfo() {
      const modal =
        document.getElementById("infoModal");
      if (modal) {
        if (modal.open) modal.close();
      }
      
    }
