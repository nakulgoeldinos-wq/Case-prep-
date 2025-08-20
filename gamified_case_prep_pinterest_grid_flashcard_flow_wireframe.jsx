import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Timer, ChevronLeft, ChevronRight, Star, Flame, Coins } from "lucide-react";

// =========================
// Case Quest – Flashcard Flow (with flip animation + stopwatch)
// =========================

// Types
 type QA = { q: string; a: string };
 type CaseCard = {
  id: string;
  title: string;
  industry: string;
  type: string;
  difficulty: "Easy" | "Medium" | "Hard";
  img: string;
  tags: string[];
};

// Landing tiles
const CASES: CaseCard[] = [
  {
    id: "bakery",
    title: "Bakery Profit Decline",
    industry: "F&B",
    type: "Profitability",
    difficulty: "Easy",
    img: "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?q=80&w=1400&auto=format&fit=crop",
    tags: ["Bakery", "Footfall", "Delivery", "Parking"],
  },
  {
    id: "lightbulb",
    title: "Lightbulb Manufacturer – Profit Dip",
    industry: "Manufacturing",
    type: "Profitability",
    difficulty: "Medium",
    img: "https://images.unsplash.com/photo-1498931299472-f7a63a5a1cfa?q=80&w=1400&auto=format&fit=crop",
    tags: ["B2B", "Forecasting", "Discounts"],
  },
];

// Transcripts (strict alternation: front = next interviewer block(s), back = the next candidate response)
const TRANSCRIPTS: Record<string, QA[]> = {
  bakery: [
    {
      q: [
        "A bakery shop is experiencing a decline in profits since the past 6 months. Figure out why.",
        "Where is the bakery located? Does it have one branch or multiple branches? Does it sell online also?",
        "They have only one branch in Delhi, with dine-in, takeaway and online sales.",
        "Are there any other bakeries or similar food shops nearby? Are they also facing the same problem?",
        "There are other bakeries nearby, but they are not facing a decline in profits.",
      ].join("\n"),
      a: "So, it's a company specific problem. I want to divide Profits into Revenue & Cost. Profits can decline due to 1) decline in revenue, 2) increase in cost, or 3) a mixture of both.",
    },
    {
      q: "The bakery is facing both decline in revenue and increase in cost.",
      a: "I'll start with Revenue. Is there a decline in revenue in both online sales and dine-in/takeaway?",
    },
    {
      q: "The revenue decline problem is only in dine-in/takeaway segment.",
      a: [
        "Okay. Revenue can be divided into revenue per customer visit and number of customer visits. Revenue per customer = (Average Price) × (Number of items purchased per visit).",
        "To analyse decline in number of visits, consider demand vs. supply side (decrease in demand or supply issues).",
      ].join("\n"),
    },
    {
      q: [
        "It's a demand side issue – the number of customer visits has declined.",
        "Since most bakery products are all‑season, can I assume seasonality isn't an issue?",
        "Sure.",
      ].join("\n"),
      a: [
        "I'll analyse the customer journey: Awareness → Interest → Travel → Parking → Entry → Select items → Place order → Pay → Wait → Dine/Takeaway → Exit → Satisfaction.",
        "We have parking problems. Construction in the parking lot prevents customers from parking while visiting.",
      ].join("\n"),
    },
    {
      q: [
        "Got it. So, decline in visits and hence revenue is due to parking problems. I'll move on to cost now. Has cost increased for both online as well as dine‑in/takeaway?",
        "Cost has increased only for the online segment.",
      ].join("\n"),
      a: "Major costs for online sales: maintain website/app, aggregator commissions, platform promos, online‑order personnel & training, payment processing fees, packaging, delivery logistics.",
    },
    {
      q: "The delivery cost has increased.",
      a: "Delivery cost = (Number of deliveries) × (Cost per delivery); Cost per delivery depends on vehicle used, utilisation, fuel cost, distance, mileage.",
    },
    {
      q: [
        "Right. Due to construction, we take a longer route to deliver → higher distance & poorer utilisation → higher delivery costs. We can close the case here.",
        "Okay, thank you.",
      ].join("\n"),
      a: "— End of Case —",
    },
  ],
  lightbulb: [
    {
      q: "Your client is a lightbulb manufacturer facing a decline in profits for the last 6 months. Figure out why and suggest recommendations.",
      a: "Sure. A few prelims: what kind of lightbulbs does the company manufacture?",
    },
    {
      q: "The client manufactures a single standard lightbulb.",
      a: "Okay. Where in the value chain do they operate? What’s the business model?",
    },
    {
      q: "They do R&D and manufacturing, have their own distribution, place orders to suppliers. B2B, big‑ticket orders.",
      a: "Which regions do they operate in?",
    },
    {
      q: "Manufacture in Uttar Pradesh; sell across India.",
      a: "Is the drop in profits industry‑wide or unique to us?",
    },
    {
      q: "Unique to our client.",
      a: "Profits = Revenue − Cost. In the last 6 months: costs up or revenues down?",
    },
    {
      q: "Revenues have declined.",
      a: "Revenue could fall due to fewer orders, smaller order size, or lower price per bulb. Which changed?",
    },
    {
      q: "Decline in price per lightbulb.",
      a: "Price drop drivers: external (competition undercut; we match) or internal (discounts/offers).",
    },
    {
      q: "Client offered more discounts. Policy: discount if orders aren’t delivered within a set time frame.",
      a: "So discounts are due to delivery delays. Let’s scan the value chain: (i) R&D (ii) Raw materials (iii) Manufacturing (iv) Storage & Transport (v) Distribution (vi) Marketing (vii) Customer service. Start with R&D: any delays?",
    },
    {
      q: "No delays.",
      a: "Any delays in raw material procurement?",
    },
    {
      q: "Raw materials arrive on time once orders are placed.",
      a: "Is forecasting the raw material requirement an issue?",
    },
    {
      q: "Yes. New MBA changed forecasting 6 months ago → new method → procurement delays. Recommendations?",
      a: "Three recos: (i) Review why forecasting changed; consider reverting. (ii) Alter buyer contracts to reduce discount exposure. (iii) Consider holding more raw‑material inventory. Thanks.",
    },
  ],
};

// Flip‑card component with stopwatch; parent awards coins on flip
function FlipCard({ qa, index, total, onFlip }: { qa: QA; index: number; total: number; onFlip: (elapsedSeconds: number) => void }){
  const [flipped, setFlipped] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Start timer when new card mounts
  useEffect(() => {
    setFlipped(false);
    setElapsed(0);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    timerRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } };
  }, [qa, index]);

  function handleFlip(){
    if (flipped) return;
    setFlipped(true);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    onFlip(elapsed);
  }

  return (
    <Card className="relative overflow-hidden">
      <CardHeader>
        <div className="mb-2 flex items-center justify-between text-sm text-gray-600">
          <span>Card {index + 1} / {total}</span>
          <div className="flex items-center gap-2"><Timer className="h-4 w-4" /><span>{elapsed}s</span></div>
        </div>
        <CardTitle>Flashcard</CardTitle>
        <p className="text-xs text-muted-foreground">Front shows the next prompt; flip to reveal the response. Stopwatch stops on flip.</p>
      </CardHeader>

      {/* 3D flip pane */}
      <div className="px-6 pb-6">
        <div style={{ perspective: "1000px" }}>
          <div
            className="relative w-full min-h-[160px] rounded-xl border bg-white p-4"
            style={{
              transformStyle: "preserve-3d",
              transition: "transform 0.6s",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
            onClick={handleFlip}
          >
            {/* Front */}
            <div
              className="whitespace-pre-line text-base leading-relaxed"
              style={{ backfaceVisibility: "hidden" }}
            >
              {qa.q}
            </div>
            {/* Back */}
            <div
              className="absolute inset-0 whitespace-pre-line rounded-xl text-sm leading-relaxed"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", padding: "1rem" }}
            >
              {qa.a}
            </div>
          </div>
          <div className="mt-2 text-xs opacity-60">(Click card to flip)</div>
        </div>
      </div>

      <CardFooter className="flex items-center justify-between">
        <div className="text-xs opacity-70">Flip quickly to earn a tiny speed bonus.</div>
        <Button size="sm" onClick={handleFlip} className="gap-2"><Star className="h-4 w-4"/> Flip</Button>
      </CardFooter>
    </Card>
  );
}

export default function App(){
  const [activeCase, setActiveCase] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [coins, setCoins] = useState(0);
  const [streak] = useState(3);

  const deck = useMemo(() => activeCase ? TRANSCRIPTS[activeCase] : [], [activeCase]);
  const total = deck.length;
  const progress = total ? Math.round((idx / total) * 100) : 0;

  function startCase(id: string){
    setActiveCase(id);
    setIdx(0);
    setCoins(0);
  }

  function onFlipAward(elapsed: number){
    // Simple coin rule: +5 per flip, +1 speed bonus if under 12s
    const delta = 5 + (elapsed < 12 ? 1 : 0);
    setCoins(c => c + delta);
  }

  // --- Minimal tests (console) ---
  useEffect(() => {
    // Ensure transcripts are paired properly
    console.log("[TEST] bakery length:", TRANSCRIPTS.bakery.length, "lightbulb length:", TRANSCRIPTS.lightbulb.length);
    console.assert(TRANSCRIPTS.bakery.length > 0 && TRANSCRIPTS.lightbulb.length > 0, "Transcripts should not be empty");
  }, []);

  if (!activeCase){
    // Landing Page
    return (
      <div className="min-h-screen w-full bg-neutral-50 p-6">
        <div className="mx-auto max-w-6xl">
          <header className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Case Quest – Flashcard Interviews</h1>
              <p className="text-sm opacity-70">Pick a case. Cards alternate prompt ↔ response. Stopwatch runs until you flip.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow">
              <Flame className="h-5 w-5 text-orange-500"/>
              <span className="text-xs">Streak</span>
              <span className="font-semibold">{streak}d</span>
              <Separator orientation="vertical" className="mx-2 h-6"/>
              <Coins className="h-5 w-5 text-yellow-500"/>
              <span className="font-semibold">{coins}</span>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {CASES.map(c => (
              <Card key={c.id} className="overflow-hidden">
                <div className="h-40 w-full bg-cover bg-center" style={{ backgroundImage: `url(${c.img})` }} />
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{c.title}</CardTitle>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Badge variant="secondary">{c.industry}</Badge>
                    <Badge variant="secondary">{c.type}</Badge>
                    <Badge variant="secondary">{c.difficulty}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 text-xs opacity-70">
                    {c.tags.map(t => <span key={t}>#{t}</span>)}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button onClick={() => startCase(c.id)}>Start</Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Case Room
  const qa = deck[idx];

  return (
    <div className="min-h-screen w-full bg-neutral-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button variant="secondary" onClick={() => setActiveCase(null)} className="mr-3"><ChevronLeft className="h-4 w-4"/> Back</Button>
            <h1 className="inline text-xl font-bold">{CASES.find(c => c.id===activeCase)?.title}</h1>
            <p className="text-sm opacity-70">Transcript order · Flip to reveal · Stopwatch stops on flip</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow">
            <Progress className="w-40" value={progress} />
            <span className="w-14 text-right text-xs">Q{idx+1}/{total}</span>
            <Separator orientation="vertical" className="mx-1 h-6" />
            <Coins className="h-5 w-5 text-yellow-500" />
            <span className="text-sm font-semibold">{coins}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <FlipCard qa={qa} index={idx} total={total} onFlip={onFlipAward} />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <Button variant="secondary" onClick={() => { if (idx>0) setIdx(i => i-1); }} disabled={idx===0} className="gap-2"><ChevronLeft className="h-4 w-4"/> Previous</Button>
          <Button onClick={() => { if (idx < total-1) setIdx(i => i+1); }} className="gap-2">{idx===total-1?"Finish":"Next"} <ChevronRight className="h-4 w-4"/></Button>
        </div>
      </div>
    </div>
  );
}
