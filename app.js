document.getElementById("year").textContent=new Date().getFullYear();
const menu=document.getElementById("menuBtn"),nav=document.getElementById("nav");
menu.addEventListener("click",()=>nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
document.getElementById("inquiryForm").addEventListener("submit",e=>{e.preventDefault();const v=id=>document.getElementById(id).value;const text=`GEOVEX Survey & Engineering Inquiry\nName: ${v("inqName")}\nPhone: ${v("inqPhone")}\nService: ${v("inqService")}\nMessage: ${v("inqMessage")}`;window.open("https://wa.me/8801608489646?text="+encodeURIComponent(text),"_blank","noopener");});
