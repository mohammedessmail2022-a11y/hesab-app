import { useState, useEffect, useRef, useCallback } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "./contexts/ThemeContext";
import ErrorBoundary from "./components/ErrorBoundary";

const USERS = [
  {
    id: "ismail",
    name: "إسماعيل",
    avatar: "I",
    color: "#4fc3f7",
  },
  {
    id: "farouk",
    name: "فاروق",
    avatar: "F",
    color: "#81c784",
  },
  {
    id: "alaa",
    name: "علاء",
    avatar: "A",
    color: "#f06292",
  },
];

const FUNNY_MESSAGES = [
  "الحساب يوم الحساب",
  "ادفع بقى يا عم وخليك راجل",
  "الدَين مش هزار يا نجم",
  "ربنا بيشوف يا صاحبي",
  "كل قرش بيتحاسب يا ولد",
  "مش هتمشي غير لما تدفع",
  "الفلوس مش بتعمل نفسها",
  "سجّل ولا هنسجّلك",
];

function playSound(type = "add") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (type === "reset") {
      [880, 660, 440, 220].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.type = "sawtooth";
        o.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        g.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.5);
        o.start(ctx.currentTime + i * 0.08);
        o.stop(ctx.currentTime + i * 0.08 + 0.5);
      });
    } else {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);
      g.gain.setValueAtTime(0.2, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      o.start(ctx.currentTime);
      o.stop(ctx.currentTime + 0.3);
    }
  } catch (_) {}
}

function getBalances(expenses: any[]) {
  const paid: any = { ismail: 0, farouk: 0, alaa: 0 };
  const owes: any = { ismail: 0, farouk: 0, alaa: 0 };
  expenses.forEach((e) => {
    paid[e.payer] += e.amount;
    const share = e.amount / 3;
    Object.keys(owes).forEach((u) => (owes[u] += share));
  });
  return USERS.map((u) => ({
    ...u,
    paid: paid[u.id],
    owes: owes[u.id],
    net: paid[u.id] - owes[u.id],
  }));
}

function getSettlements(balances: any[]): any[] {
  const debtors = balances.filter((b) => b.net < -0.01).map((b) => ({ ...b }));
  const creditors = balances.filter((b) => b.net > 0.01).map((b) => ({ ...b }));
  const settlements: any[] = [];
  debtors.forEach((debtor) => {
    creditors.forEach((creditor) => {
      if (Math.abs(debtor.net) < 0.01 || creditor.net < 0.01) return;
      const amount = Math.min(Math.abs(debtor.net), creditor.net);
      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: amount.toFixed(2),
        fromColor: debtor.color,
        toColor: creditor.color,
      });
      debtor.net += amount;
      creditor.net -= amount;
    });
  });
  return settlements;
}

function Explosion({ active, onDone }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18,
      size: Math.random() * 8 + 3,
      color: ["#4fc3f7", "#81c784", "#f06292", "#fff", "#b3e5fc"][
        Math.floor(Math.random() * 5)
      ],
      life: 1,
      decay: Math.random() * 0.025 + 0.015,
      shape: Math.random() > 0.5 ? "rect" : "circle",
    }));

    const bills = Array.from({ length: 18 }, () => ({
      x: Math.random() * canvas.width,
      y: -30,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 6 + 2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.15,
      life: 1,
      decay: Math.random() * 0.008 + 0.005,
    }));

    let flashAlpha = 0.85;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        flashAlpha -= 0.06;
      }

      particles.forEach((p: any) => {
        if (p.life <= 0) return;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(p.x, p.y, p.size, p.size * 0.5);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.3;
        p.life -= p.decay;
      });

      bills.forEach((b: any) => {
        if (b.life <= 0) return;
        ctx.globalAlpha = b.life;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = "#2d5a3d";
        ctx.fillRect(-18, -10, 36, 20);
        ctx.fillStyle = "#3a7a52";
        ctx.fillRect(-14, -7, 28, 14);
        ctx.fillStyle = "#c8a96e";
        ctx.font = "bold 8px serif";
        ctx.textAlign = "center";
        ctx.fillText("ج", 0, 3);
        ctx.restore();
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vrot;
        b.life -= b.decay;
      });

      ctx.globalAlpha = 1;

      const allDead =
        flashAlpha <= 0 &&
        particles.every((p: any) => p.life <= 0) &&
        bills.every((b: any) => b.life <= 0);

      if (allDead) {
        if (animRef.current) cancelAnimationFrame(animRef.current);
        onDone();
        return;
      }
      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [active, onDone]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        pointerEvents: "none",
      }}
    />
  );
}

function HesabApp() {
  const [expenses, setExpenses] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("hesab_expenses") || "[]");
    } catch {
      return [];
    }
  });
  const [payer, setPayer] = useState("ismail");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [msgIdx, setMsgIdx] = useState(0);
  const [addAnim, setAddAnim] = useState(false);
  const [settled, setSettled] = useState(false);
  const [newCardId, setNewCardId] = useState<number | null>(null);
  const [exploding, setExploding] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    localStorage.setItem("hesab_expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    const t = setInterval(() => {
      setMsgIdx((i) => (i + 1) % FUNNY_MESSAGES.length);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  const handleAdd = useCallback(() => {
    if (!desc.trim() || !amount || isNaN(+amount) || +amount <= 0) return;
    playSound("add");
    const id = Date.now();
    const newExp = {
      id,
      payer,
      desc: desc.trim(),
      amount: parseFloat(amount),
      time: new Date().toLocaleTimeString("ar-EG"),
    };
    setExpenses((prev) => [newExp, ...prev]);
    setNewCardId(id);
    setTimeout(() => setNewCardId(null), 800);
    setDesc("");
    setAmount("");
    setAddAnim(true);
    setTimeout(() => setAddAnim(false), 600);
    setSettled(false);
  }, [payer, desc, amount]);

  const handleSettle = () => {
    setSettled(true);
    playSound("add");
  };

  const handleResetClick = () => {
    setConfirmReset(true);
  };

  const handleResetConfirm = () => {
    setConfirmReset(false);
    playSound("reset");
    setExploding(true);
  };

  const handleExplosionDone = () => {
    setExploding(false);
    setExpenses([]);
    setSettled(false);
  };

  const balances = getBalances(expenses);
  const settlements = getSettlements(balances);
  const total = expenses.reduce((a, e) => a + e.amount, 0);

  return (
    <>
      <Explosion active={exploding} onDone={handleExplosionDone} />

      {confirmReset && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "#060c14",
              border: "2px solid #4fc3f7",
              borderRadius: 16,
              padding: "32px 40px",
              textAlign: "center",
              fontFamily: "'Cairo', sans-serif",
              maxWidth: 320,
            }}
          >
            <div
              style={{
                fontSize: "1.1rem",
                color: "#d0eaf8",
                marginBottom: 8,
                fontWeight: 700,
              }}
            >
              مؤكد عايز تمسح كل حاجة؟
            </div>
            <div
              style={{
                fontSize: "0.85rem",
                color: "rgba(79,195,247,0.5)",
                marginBottom: 24,
              }}
            >
              الديون هتتمسح والكل هيبدأ من الصفر
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={handleResetConfirm}
                style={{
                  flex: 1,
                  background: "#8b1a1a",
                  border: "none",
                  borderRadius: 10,
                  color: "#fff",
                  padding: "12px",
                  cursor: "pointer",
                  fontFamily: "'Cairo', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                }}
              >
                امسح
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "1px solid #4fc3f7",
                  borderRadius: 10,
                  color: "#4fc3f7",
                  padding: "12px",
                  cursor: "pointer",
                  fontFamily: "'Cairo', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                }}
              >
                لا
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&family=Amiri:wght@400;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --gold: #4fc3f7;
          --gold-light: #81d4fa;
          --gold-dim: rgba(79,195,247,0.12);
          --red: #f06292;
          --teal: #81c784;
          --bg: #060c14;
          --bg2: #0a1220;
          --surface: rgba(79,195,247,0.05);
          --border: rgba(79,195,247,0.14);
          --text: #d0eaf8;
          --text-dim: rgba(180,220,245,0.4);
        }
        body {
          background: var(--bg);
          font-family: 'Cairo', sans-serif;
          color: var(--text);
          min-height: 100vh;
          direction: rtl;
          overflow-x: hidden;
        }
        body::before {
          content: '';
          position: fixed;
          inset: 0;
          background:
            radial-gradient(ellipse 70% 40% at 15% 0%, rgba(79,195,247,0.08) 0%, transparent 50%),
            radial-gradient(ellipse 60% 50% at 85% 100%, rgba(129,199,132,0.06) 0%, transparent 50%);
          pointer-events: none;
          z-index: -1;
        }
        .app {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          text-align: center;
          margin-bottom: 32px;
          position: relative;
        }
        .header-ornament {
          font-size: 0.75rem;
          color: var(--text-dim);
          letter-spacing: 3px;
          margin-bottom: 12px;
          font-family: 'Amiri', serif;
        }
        h1 {
          font-size: 2.2rem;
          font-weight: 900;
          margin-bottom: 4px;
          background: linear-gradient(135deg, var(--gold), var(--gold-light));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: 1px;
        }
        .sub {
          font-size: 0.9rem;
          color: var(--text-dim);
          margin-bottom: 16px;
          font-family: 'Amiri', serif;
        }
        .ticker-wrap {
          height: 28px;
          overflow: hidden;
          position: relative;
        }
        .ticker-msg {
          font-size: 0.85rem;
          color: var(--gold);
          font-weight: 700;
          letter-spacing: 2px;
          animation: ticker 0.4s ease-in-out;
        }
        @keyframes ticker {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .total-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 0.9rem;
        }
        .total-label { color: var(--text-dim); }
        .total-value {
          font-family: 'Amiri', serif;
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--gold);
        }
        .total-count { font-size: 0.75rem; color: var(--text-dim); }
        .section {
          margin-bottom: 24px;
        }
        .section-label {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--gold);
          letter-spacing: 1px;
          margin-bottom: 12px;
          text-transform: uppercase;
        }
        .form-row {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .form-input, .form-select {
          background: rgba(79,195,247,0.04);
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text);
          padding: 12px 14px;
          font-family: 'Cairo', sans-serif;
          font-size: 0.95rem;
          outline: none;
          width: 100%;
          transition: border-color 0.2s, background 0.2s;
          direction: rtl;
          appearance: none;
        }
        .form-select:focus, .form-input:focus {
          border-color: var(--gold);
          background: rgba(200,169,110,0.1);
        }
        .form-select option { background: #1a1208; }
        .form-input::placeholder { color: var(--text-dim); }
        .btn-add {
          background: var(--gold);
          border: none;
          border-radius: 8px;
          color: #0e0b06;
          cursor: pointer;
          font-family: 'Cairo', sans-serif;
          font-size: 0.95rem;
          font-weight: 900;
          padding: 13px 24px;
          width: 100%;
          transition: background 0.2s, transform 0.15s;
          letter-spacing: 1px;
        }
        .btn-add:hover { background: var(--gold-light); }
        .btn-add:active { transform: scale(0.98); }
        .btn-add.anim { animation: btn-pop 0.35s ease; }
        @keyframes btn-pop {
          0% { transform: scale(1); }
          40% { transform: scale(1.04); }
          100% { transform: scale(1); }
        }
        .balance-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .balance-card {
          background: rgba(200,169,110,0.04);
          border-radius: 10px;
          border: 1px solid var(--border);
          padding: 16px 10px;
          text-align: center;
          transition: transform 0.2s;
          position: relative;
          overflow: hidden;
        }
        .balance-card:hover { transform: translateY(-2px); }
        .b-initial {
          width: 38px; height: 38px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-weight: 900;
          font-size: 1.1rem;
          margin: 0 auto 8px;
          font-family: 'Cairo', sans-serif;
        }
        .b-name { font-size: 0.82rem; font-weight: 700; color: var(--text); }
        .b-net {
          font-family: 'Amiri', serif;
          font-size: 1.25rem;
          font-weight: 700;
          margin-top: 8px;
        }
        .b-net.pos { color: var(--teal); }
        .b-net.neg { color: var(--red); }
        .b-net.zero { color: var(--text-dim); }
        .b-sub { font-size: 0.68rem; color: var(--text-dim); margin-top: 3px; }
        .expense-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
          animation: row-in 0.3s ease;
          transition: opacity 0.2s;
        }
        .expense-row:last-child { border-bottom: none; }
        .expense-row.new-card { animation: row-pop 0.45s cubic-bezier(0.34,1.56,0.64,1); }
        @keyframes row-in {
          from { opacity: 0; transform: translateX(-8px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes row-pop {
          0% { opacity: 0; transform: scale(0.85); }
          70% { transform: scale(1.02); }
          100% { opacity: 1; transform: scale(1); }
        }
        .e-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .e-body { flex: 1; min-width: 0; }
        .e-payer { font-size: 0.7rem; font-weight: 700; letter-spacing: 1px; }
        .e-desc { font-size: 0.9rem; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .e-time { font-size: 0.68rem; color: var(--text-dim); margin-top: 1px; }
        .e-amt {
          font-family: 'Amiri', serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--gold-light);
          white-space: nowrap;
        }
        .e-unit { font-size: 0.7rem; color: var(--text-dim); margin-right: 2px; }
        .e-del {
          background: transparent;
          border: 1px solid rgba(224,123,90,0.25);
          border-radius: 6px;
          color: rgba(224,123,90,0.5);
          cursor: pointer;
          font-size: 0.75rem;
          padding: 3px 7px;
          transition: all 0.15s;
          flex-shrink: 0;
        }
        .e-del:hover { border-color: var(--red); color: var(--red); background: rgba(224,123,90,0.08); }
        .settle-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 16px;
          background: rgba(200,169,110,0.06);
          border: 1px solid rgba(200,169,110,0.2);
          border-radius: 8px;
          margin-bottom: 8px;
          animation: row-in 0.3s ease;
          font-size: 0.9rem;
          font-weight: 600;
        }
        .settle-row.blurred { filter: blur(5px); opacity: 0.4; pointer-events: none; }
        .s-from { font-weight: 700; }
        .s-arrow { color: var(--gold); margin: 0 4px; }
        .s-amt {
          margin-right: auto;
          font-family: 'Amiri', serif;
          font-size: 1.1rem;
          color: var(--gold-light);
          font-weight: 700;
        }
        .all-good {
          text-align: center;
          padding: 20px 0;
          color: var(--teal);
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 1px;
        }
        .empty-state {
          text-align: center;
          padding: 24px 0;
          color: var(--text-dim);
          font-size: 0.85rem;
        }
        .btn-settle {
          background: transparent;
          border: 1px solid var(--red);
          border-radius: 8px;
          color: var(--red);
          cursor: pointer;
          font-family: 'Cairo', sans-serif;
          font-size: 0.9rem;
          font-weight: 700;
          padding: 12px 24px;
          width: 100%;
          margin-top: 10px;
          transition: background 0.2s;
          letter-spacing: 1px;
        }
        .btn-settle:hover { background: rgba(224,123,90,0.1); }
        .settled-note {
          text-align: center;
          margin-top: 12px;
          font-size: 0.78rem;
          color: var(--text-dim);
          letter-spacing: 1px;
        }
        .btn-reset {
          display: block;
          width: 100%;
          background: transparent;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          color: rgba(255,255,255,0.25);
          cursor: pointer;
          font-family: 'Cairo', sans-serif;
          font-size: 0.82rem;
          font-weight: 600;
          padding: 10px 20px;
          margin-top: 10px;
          transition: all 0.2s;
          letter-spacing: 1px;
        }
        .btn-reset:hover { border-color: var(--red); color: var(--red); }
        .footer {
          text-align: center;
          margin-top: 36px;
          padding-top: 20px;
          border-top: 1px solid var(--border);
          font-size: 0.72rem;
          color: var(--text-dim);
          letter-spacing: 2px;
          font-family: 'Amiri', serif;
        }
        @media (max-width: 480px) {
          .b-sub { display: none; }
          .b-net { font-size: 1.1rem; }
        }
      `}</style>

      <div className="app">
        <div className="header">
          <div className="header-ornament">— غرفة ١٤٠٤ —</div>
          <h1>الحساب يوم الحساب</h1>
          <div className="sub">الساعة ساعة حق</div>
          <div className="ticker-wrap">
            <div className="ticker-msg" key={msgIdx}>
              {FUNNY_MESSAGES[msgIdx]}
            </div>
          </div>
        </div>

        {expenses.length > 0 && (
          <div className="total-row">
            <span className="total-label">إجمالي المصاريف</span>
            <span className="total-value">{total.toFixed(2)} جنيه</span>
            <span className="total-count">{expenses.length} بند</span>
          </div>
        )}

        <div className="section">
          <div className="section-label">تسجيل مصروف</div>
          <div className="form-row">
            <select
              className="form-select"
              value={payer}
              onChange={(e) => setPayer(e.target.value)}
            >
              {USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <input
              className="form-input"
              placeholder="نوع المصروف (مثلاً: فراخ، إنترنت...)"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <input
              className="form-input"
              type="number"
              placeholder="المبلغ بالجنيه"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <button
              className={`btn-add${addAnim ? " anim" : ""}`}
              onClick={handleAdd}
            >
              سجّل المصروف
            </button>
          </div>
        </div>

        <div className="section">
          <div className="section-label">ميزان الحساب</div>
          <div className="balance-grid">
            {balances.map((b) => {
              const netClass =
                b.net > 0.01 ? "pos" : b.net < -0.01 ? "neg" : "zero";
              return (
                <div key={b.id} className="balance-card">
                  <div
                    className="b-initial"
                    style={{
                      background: b.color + "22",
                      color: b.color,
                      border: `1px solid ${b.color}44`,
                    }}
                  >
                    {b.name[0]}
                  </div>
                  <div className="b-name">{b.name}</div>
                  <div className={`b-net ${netClass}`}>
                    {b.net > 0 ? "+" : ""}
                    {b.net.toFixed(0)}
                  </div>
                  <div className="b-sub">
                    دفع {b.paid.toFixed(0)} | نصيبه {b.owes.toFixed(0)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="section">
          <div className="section-label">التسوية النهائية</div>
          {expenses.length === 0 ? (
            <div className="empty-state">لا يوجد مصاريف مسجّلة بعد</div>
          ) : settlements.length === 0 ? (
            <div className="all-good">كل الحسابات متوازنة</div>
          ) : settled ? (
            <>
              {settlements.map((s, i) => (
                <div key={i} className="settle-row">
                  <span className="s-from" style={{ color: s.fromColor }}>
                    {s.from}
                  </span>
                  <span className="s-arrow">يدفع لـ</span>
                  <span style={{ color: s.toColor, fontWeight: 700 }}>
                    {s.to}
                  </span>
                  <span className="s-amt">{s.amount} جنيه</span>
                </div>
              ))}
              <div className="settled-note">تسوية موثّقة — لا عذر بعد كده</div>
            </>
          ) : (
            <>
              {settlements.map((s, i) => (
                <div key={i} className="settle-row blurred">
                  <span>???</span>
                  <span className="s-arrow">يدفع لـ</span>
                  <span>???</span>
                  <span className="s-amt">??? جنيه</span>
                </div>
              ))}
              <button className="btn-settle" onClick={handleSettle}>
                اقفل الحساب
              </button>
            </>
          )}
        </div>

        <div className="section">
          <div className="section-label">سجل المصاريف ({expenses.length})</div>
          {expenses.length === 0 ? (
            <div className="empty-state">لا يوجد مصاريف مسجّلة</div>
          ) : (
            expenses.map((e) => {
              const user = USERS.find((u) => u.id === e.payer);
              return (
                <div
                  key={e.id}
                  className={`expense-row${newCardId === e.id ? " new-card" : ""}`}
                >
                  <div className="e-dot" style={{ background: user?.color }} />
                  <div className="e-body">
                    <div className="e-payer" style={{ color: user?.color }}>
                      {user?.name}
                    </div>
                    <div className="e-desc">{e.desc}</div>
                    <div className="e-time">{e.time}</div>
                  </div>
                  <div className="e-amt">
                    {e.amount.toFixed(2)}
                    <span className="e-unit"> جنيه</span>
                  </div>
                  <button
                    className="e-del"
                    onClick={() =>
                      setExpenses((prev) => prev.filter((x) => x.id !== e.id))
                    }
                  >
                    حذف
                  </button>
                </div>
              );
            })
          )}
        </div>

        {expenses.length > 0 && (
          <button className="btn-reset" onClick={handleResetClick}>
            مسح كل الحسابات والبدء من الأول
          </button>
        )}

        <div className="footer">الحساب يوم الحساب — غرفة ١٤٠٤</div>
      </div>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <HesabApp />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
