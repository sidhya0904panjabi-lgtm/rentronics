'use client';

import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  ShoppingCart, Truck, Wrench, MapPin, Search, ShieldCheck, Sparkles, Bolt
} from "lucide-react";

/* ---------- DATA ---------- */
type CatKey = 'all' | 'fridge' | 'wm' | 'tv' | 'ac' | 'purifier';

const CITIES = ["Pune", "Mumbai", "Thane", "Navi Mumbai", "Nagpur", "Nashik", "Aurangabad"] as const;

const PRODUCTS = [
  { id: "lg-fridge-190", title: "LG 190L Single Door Fridge", category: "fridge", mrp: 18000, rent: 999, deposit: 1499, rating: 4.6,
    features: ["Inverter", "Stabilizer-Free", "Eco Mode"],
    img: "https://images.unsplash.com/photo-1612152607435-4c90b8b49a1b?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-wm-6-5", title: "LG 6.5kg Front Load", category: "wm", mrp: 16000, rent: 999, deposit: 1499, rating: 4.7,
    features: ["Inverter Direct Drive", "Heater"],
    img: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-tv-43", title: "LG 43” 4K Smart TV", category: "tv", mrp: 30000, rent: 1299, deposit: 1999, rating: 4.8,
    features: ["webOS", "Dolby Audio"],
    img: "https://images.unsplash.com/photo-1593359677879-68c1a94c6a5b?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-ac-1-5", title: "LG 1.5T 5★ Inverter AC", category: "ac", mrp: 35000, rent: 2099, deposit: 2499, rating: 4.5,
    features: ["Dual Inverter", "AI Convertible"],
    img: "https://images.unsplash.com/photo-1605348532760-6753d2c43329?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-wp-ro", title: "LG RO Water Purifier", category: "purifier", mrp: 12000, rent: 799, deposit: 999, rating: 4.4,
    features: ["RO+UV", "Mineral Booster"],
    img: "https://images.unsplash.com/photo-1555361672-3fd1132f9f58?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-tv-55", title: "LG 55” 4K Smart TV", category: "tv", mrp: 52000, rent: 1699, deposit: 2499, rating: 4.9,
    features: ["webOS", "Dolby Vision"],
    img: "https://images.unsplash.com/photo-1612198182842-1c9d4e9f9e55?q=80&w=1640&auto=format&fit=crop" },
  { id: "lg-fridge-260", title: "LG 260L Double Door Fridge", category: "fridge", mrp: 26000, rent: 1299, deposit: 1999, rating: 4.6,
    features: ["Door Cooling+", "Smart Diagnosis"],
    img: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?q=80&w=1640&auto=format&fit=crop" },
] as const;

/* ---------- UTILS ---------- */
const inr = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const isMahaPincode = (pin: string) => /^4[0-4][0-9]{4}$/.test(pin.trim()); // 40xxxx–44xxxx

async function loadRazorpay() {
  if (typeof window === 'undefined') return false;
  if ((window as any).Razorpay) return true;
  return new Promise<boolean>((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}
function getRzpKey() {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY || 'rzp_test_yourkeyhere';
}

/* ---------- APP ---------- */
type CartItem = { id: string; qty: number; plan: '3' | '6' | '12'; base: number; title: string; deposit: number };

export default function Page() {
  const [pin, setPin] = useState("");
  const [city, setCity] = useState("Pune");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatKey>("all");
  const [min, setMin] = useState(500);
  const [max, setMax] = useState(2200);
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => { document.title = "Rentronics – Appliances on Subscription"; }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(p =>
      (cat === 'all' || p.category === cat) &&
      p.rent >= min && p.rent <= max &&
      (q === "" || p.title.toLowerCase().includes(q))
    );
  }, [query, cat, min, max]);

  const totals = useMemo(() => {
    const rent = items.reduce((s, i) => s + i.base * i.qty, 0);
    const deposit = items.reduce((s, i) => s + i.deposit * i.qty, 0);
    return { rent, deposit };
  }, [items]);

  const add = (p: any, plan: '3' | '6' | '12') => {
    const m = plan === '3' ? 1 : plan === '6' ? 0.95 : 0.9;
    const base = Math.round(p.rent * m);
    setItems(prev => {
      const idx = prev.findIndex(i => i.id === p.id && i.plan === plan);
      if (idx >= 0) { const copy = [...prev]; copy[idx].qty += 1; return copy; }
      return [...prev, { id: p.id, qty: 1, plan, base, title: p.title, deposit: p.deposit }];
    });
    toast.success(`${p.title} added to cart (${plan} mo)`);
  };

  const payDeposit = async () => {
    if (items.length === 0) { toast.error("Your cart is empty"); return; }
    if (!address || !/^[0-9]{6}$/.test(pin)) { toast.error("Enter address & valid pincode"); return; }
    if (!isMahaPincode(pin)) { toast.warn("We currently serve Maharashtra (40xxxx–44xxxx)"); return; }
    if (!name || !/^[6-9][0-9]{9}$/.test(phone)) { toast.error("Enter valid name & 10-digit phone"); return; }

    const ok = await loadRazorpay();
    if (!ok) { toast.error("Unable to load Razorpay"); return; }

    const amountPaise = Math.max(1, Math.round(totals.deposit * 100));
    const rzp = new (window as any).Razorpay({
      key: getRzpKey(),
      amount: amountPaise,
      currency: 'INR',
      name: 'Rentronics',
      description: 'Refundable security deposit',
      prefill: { name, email, contact: phone },
      notes: { address, pincode: pin, items: items.map(i => `${i.title} x${i.qty}`).join("; ") },
      theme: { color: '#4f46e5' },
      handler: (resp: any) => { toast.success('Payment successful: ' + resp.razorpay_payment_id); setItems([]); setDrawer(false); },
      modal: { ondismiss: () => toast.info('Payment cancelled') }
    });
    rzp.open();
  };

  const HeroBG = () => (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <motion.div className="absolute -inset-[20%] rounded-full blur-3xl opacity-40"
        style={{ background: 'radial-gradient(60% 60% at 50% 50%, #8b5cf6 0%, transparent 60%)' }}
        animate={{ scale: [1, 1.1, 1], rotate: [0, 10, -5, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="absolute -inset-[30%] rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(60% 60% at 50% 50%, #22d3ee 0%, transparent 60%)' }}
        animate={{ scale: [1.1, 0.95, 1.1], rotate: [0, -8, 6, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <ToastContainer position="top-center" autoClose={2200} hideProgressBar theme="colored" />
      {/* NAV */}
      <div className="sticky top-0 z-50 backdrop-blur bg-white/80 border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-lg">Rentronics</span>
            <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs">Maharashtra</span>
          </div>
          <button onClick={() => setDrawer(true)} className="rounded-2xl border px-3 py-1.5 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" /> Cart
            <span className="ml-1 rounded bg-gray-100 px-2 text-xs">{items.length}</span>
            <span className="hidden md:inline ml-2">{inr(totals.rent)}/mo</span>
          </button>
        </div>
      </div>

      {/* HERO */}
      <section className="relative border-b">
        <HeroBG />
        <div className="relative max-w-7xl mx-auto px-4 pt-16 pb-14 md:pt-24 md:pb-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs bg-white/60 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Next-gen renting, powered by LG
            </div>
            <h1 className="mt-4 text-4xl md:text-6xl font-black leading-tight tracking-tight">
              Rent appliances that <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-cyan-500">feel brand-new</span>
            </h1>
            <p className="mt-4 text-gray-700 text-lg">Zero upfront. 48h delivery. Free service. Maharashtra-wide.</p>

            <div className="mt-6 grid sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-sm mb-1">Check service by pincode</label>
                <div className="flex gap-2">
                  <input className="rounded-xl border px-3 py-2 w-full bg-white/80 backdrop-blur"
                         placeholder="e.g. 411014" value={pin} onChange={e => setPin(e.target.value)} />
                  <button className="rounded-xl bg-indigo-600 text-white px-4"
                          onClick={() => {
                            if (!/^[0-9]{6}$/.test(pin)) toast.error("Enter a valid 6-digit pincode");
                            else if (isMahaPincode(pin)) toast.success("Great! We service this area in Maharashtra.");
                            else toast.warn("Currently only Maharashtra pincodes (40xxxx–44xxxx).");
                          }}>
                    <MapPin className="h-4 w-4 inline -mt-1 mr-1" />Check
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">We currently serve Maharashtra pincodes 40xxxx–44xxxx.</p>
              </div>
              <div>
                <label className="block text-sm mb-1">City</label>
                <select className="rounded-xl border px-3 py-2 w-full bg-white/80 backdrop-blur"
                        value={city} onChange={e => setCity(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2"><Truck className="h-4 w-4" /> 48h Delivery</div>
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Free AMC</div>
              <div className="flex items-center gap-2"><Bolt className="h-4 w-4" /> Instant Approvals</div>
            </div>
          </div>

          <div className="relative">
            <motion.img
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}
              className="rounded-3xl shadow-2xl border"
              src="https://images.unsplash.com/photo-1519710164239-da123dc03ef4?q=80&w=1640&auto=format&fit=crop"
              alt="Appliance bundle"
            />
            <div className="absolute -bottom-3 -left-3 bg-white shadow rounded-2xl px-4 py-2 text-sm flex items-center gap-2">
              <Search className="h-4 w-4" /> Explore rentals below
            </div>
          </div>
        </div>
      </section>

      {/* CATALOG */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">Catalog</h2>
            <p className="text-gray-600">Curated LG appliances. Pick a plan & checkout in minutes.</p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="flex items-center gap-2 border rounded-xl px-3 py-1.5">
              <Search className="h-4 w-4" />
              <input className="outline-none text-sm" placeholder="Search TV, AC…"
                     value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <select className="rounded-xl border px-3 py-2" value={cat} onChange={e => setCat(e.target.value as CatKey)}>
              <option value="all">All categories</option>
              <option value="fridge">Refrigerators</option>
              <option value="wm">Washing Machines</option>
              <option value="tv">Smart TVs</option>
              <option value="ac">Air Conditioners</option>
              <option value="purifier">Water Purifiers</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
          {filtered.map(p => <ProductCard key={p.id} p={p} onAdd={add} />)}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t">
        <div className="max-w-7xl mx-auto px-4 py-8 text-sm text-gray-600 flex flex-col md:flex-row gap-2 md:items-center md:justify-between">
          <div>© {new Date().getFullYear()} Rentronics Pvt Ltd</div>
          <div className="flex gap-3">
            <a href="#" className="hover:underline">Privacy</a>
            <a href="#" className="hover:underline">Terms</a>
            <a href="#" className="hover:underline">Support</a>
          </div>
        </div>
      </footer>

      {/* CART DRAWER */}
      <div className={`fixed inset-0 z-50 ${drawer ? '' : 'pointer-events-none'}`}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity ${drawer ? 'opacity-100' : 'opacity-0'}`}
             onClick={() => setDrawer(false)} />
        <div className={`absolute top-0 right-0 h-full w-full sm:w-[420px] bg-white border-l p-4 transition-transform ${drawer ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="text-lg font-semibold">Your Cart</div>
          <div className="mt-3 space-y-3 overflow-auto h-[45%] pr-2">
            {items.length === 0 && <p className="text-sm text-gray-600">No items yet. Add appliances from the catalog.</p>}
            {items.map(i => (
              <div key={`${i.id}-${i.plan}`} className="flex items-center justify-between border rounded-xl p-3">
                <div>
                  <div className="font-medium">{i.title}</div>
                  <div className="text-xs text-gray-500">Plan: {i.plan} mo • Deposit {inr(i.deposit)}</div>
                  <div className="text-sm mt-1">{inr(i.base)}/mo</div>
                </div>
                <div className="text-sm">x{i.qty}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span>Monthly Rent</span><span>{inr(totals.rent)}</span></div>
            <div className="flex justify-between"><span>Refundable Deposit</span><span>{inr(totals.deposit)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>Free</span></div>
          </div>

          <div className="mt-4 space-y-2">
            <label className="block text-sm">Delivery Address</label>
            <input className="rounded-xl border px-3 py-2 w-full" placeholder="Flat, Street, Area" value={address} onChange={e => setAddress(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm">Pincode</label>
                <input className="rounded-xl border px-3 py-2 w-full" placeholder="411014" value={pin} onChange={e => setPin(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm">City</label>
                <select className="rounded-xl border px-3 py-2 w-full" value={city} onChange={e => setCity(e.target.value)}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm">Full Name</label>
                <input className="rounded-xl border px-3 py-2 w-full" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm">Phone</label>
                <input className="rounded-xl border px-3 py-2 w-full" placeholder="9XXXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm">Email</label>
              <input className="rounded-xl border px-3 py-2 w-full" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            <button className="w-full rounded-2xl bg-indigo-600 text-white py-2" onClick={payDeposit}>
              Pay Deposit with Razorpay
            </button>
            <button className="w-full rounded-2xl border py-2" onClick={() => toast.info('COD selected – pay deposit on delivery (beta)')}>Or Choose COD (beta)</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Product Card */
function ProductCard({ p, onAdd }: { p: any, onAdd: (p: any, plan: '3' | '6' | '12') => void }) {
  const [plan, setPlan] = useState<'3' | '6' | '12'>('6');
  const m = plan === '3' ? 1 : plan === '6' ? 0.95 : 0.9;
  const inr = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const monthly = Math.round(p.rent * m);

  return (
    <div className="rounded-2xl overflow-hidden border-2">
      <div className="relative">
        <img src={p.img} alt={p.title} className="h-48 w-full object-cover" />
        <span className="absolute top-2 left-2 rounded-xl bg-indigo-600 text-white text-xs px-2 py-1">{p.rating}★</span>
      </div>
      <div className="p-4">
        <div className="font-semibold">{p.title}</div>
        <p className="text-sm text-gray-600">Deposit: {inr(p.deposit)} • MRP: {inr(p.mrp)}</p>
        <ul className="text-sm text-gray-600 mt-2 list-disc list-inside space-y-1">
          {p.features.map((f: string) => <li key={f}>{f}</li>)}
        </ul>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-2xl font-semibold">{inr(monthly)}<span className="text-sm font-normal text-gray-500">/mo</span></div>
          <select className="rounded-xl border px-3 py-2" value={plan} onChange={e => setPlan(e.target.value as any)}>
            <option value="3">3 mo</option>
            <option value="6">6 mo (5% off)</option>
            <option value="12">12 mo (10% off)</option>
          </select>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="rounded-2xl bg-indigo-600 text-white py-2" onClick={() => onAdd(p, plan)}>Add to Cart</button>
          <button className="rounded-2xl border py-2" onClick={() => alert(`Plans:\n3m: ${inr(p.rent)}\n6m: ${inr(Math.round(p.rent*0.95))}\n12m: ${inr(Math.round(p.rent*0.9))}`)}>View Plans</button>
        </div>
      </div>
    </div>
  );
}
