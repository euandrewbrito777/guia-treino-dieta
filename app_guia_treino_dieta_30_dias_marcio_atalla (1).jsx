import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dumbbell, Salad, CalendarDays, Droplets, Download, Printer, RotateCcw, CheckCircle2, Flame, Bike, Footprints } from "lucide-react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// ===================== Helpers & Constants =====================
const STORAGE_KEY = "marcio-atalla-guia-30d-v1";

const PT_WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const FULL_PT_WEEKDAYS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

const today = new Date();
const fmt = (d) => d.toISOString().slice(0, 10); // YYYY-MM-DD
const addDays = (d, n) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};

const DEFAULT_WEIGHT = 90; // informado pelo usuário
const WATER_DEFAULT_TARGET = 2200; // ml (2.2 L)
const WATER_CUP = 250; // ml por copo

// Plano de refeições (simples, prático, com substitutos)
const MEALS = [
  {
    id: "cm",
    name: "Café da manhã",
    time: "07:00–08:00",
    options: [
      {
        id: "pao-ovo",
        label:
          "1 fatia de pão integral + 1 ovo + 2 claras + 1 fruta (banana/maçã/mamão)",
      },
      { id: "iogurte-aveia", label: "Iogurte natural + aveia + fruta" },
    ],
  },
  {
    id: "lm",
    name: "Lanche da manhã",
    time: "10:00–10:30",
    options: [
      { id: "fruta-castanhas", label: "1 fruta + 30 g castanhas/amendoim sem sal" },
      { id: "barra-proteina", label: "1 barrinha de proteína (≥10 g prot.)" },
    ],
  },
  {
    id: "al",
    name: "Almoço",
    time: "12:30–13:30",
    options: [
      {
        id: "frango-arroz",
        label:
          "100–150 g frango/peixe/carne magra + 2 col. arroz integral ou batata-doce + salada + legumes",
      },
    ],
  },
  {
    id: "lt",
    name: "Lanche da tarde",
    time: "16:00–16:30",
    options: [
      { id: "iogurte-aveia", label: "Iogurte natural ou grego light + aveia/granola s/ açúcar" },
      {
        id: "vitamina",
        label: "Vitamina: leite desnatado + fruta + 1 col. pasta de amendoim",
      },
    ],
  },
  {
    id: "jn",
    name: "Jantar",
    time: "19:00–20:00",
    options: [
      {
        id: "proteina-legumes",
        label: "100–120 g frango/peixe/carne magra + legumes/salada",
      },
      { id: "omelete", label: "Omelete 2 ovos + legumes (opção leve)" },
    ],
  },
];

// Treinos semanais (Seg–Sex) + fim de semana (descanso ativo)
const TRAINING = {
  1: { // Monday
    title: "Musculação (superior) + 15 min cardio leve",
    items: [
      "Supino reto — 3×12",
      "Remada baixa — 3×12",
      "Desenvolvimento ombros — 3×12",
      "Rosca bíceps — 3×12",
      "Tríceps pulley — 3×12",
    ],
    cardio: "Corrida leve ou bike 15 min",
  },
  2: {
    title: "Cardio",
    items: ["30–40 min corrida ou bike (1' rápido/2' leve opcional)"],
    cardio: "Intervalado opcional",
  },
  3: {
    title: "Musculação (inferior) + 15 min bike",
    items: [
      "Agachamento — 3×12",
      "Afundo (avanço) — 3×10 cada perna",
      "Mesa flexora — 3×12",
      "Elevação de quadril — 3×12",
      "Panturrilha — 3×15",
    ],
    cardio: "Bike leve 15 min",
  },
  4: {
    title: "Cardio",
    items: ["30 min corrida moderada ou bike indoor (pode alternar com escada)"],
    cardio: "Ritmo moderado",
  },
  5: {
    title: "Musculação (full body) + 10–15 min corrida leve",
    items: [
      "Supino reto — 3×12",
      "Remada curvada — 3×12",
      "Agachamento — 3×12",
      "Elevação lateral — 3×12",
      "Prancha — 3×30–40s",
    ],
    cardio: "Corrida leve 10–15 min",
  },
  6: { title: "Descanso ativo", items: ["Caminhada 30–40 min, alongamento"], cardio: "Livre" },
  0: { title: "Descanso ativo", items: ["Caminhada 30–40 min, lazer ativo"], cardio: "Livre" },
};

// ===================== Types =====================
/** @typedef {{date: string, mealsDone: Record<string, boolean>, workoutDone: boolean, waterMl: number}} DayState */
/** @typedef {{startDate: string, startWeight: number, weightEntries: Array<{date:string, weight:number}>, waterTarget: number, cardioPref: 'Corrida'|'Bike'}} UserState */

// ===================== Storage =====================
const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
};

// ===================== Main Component =====================
export default function App() {
  const [startDate] = useState(fmt(today));
  const [cardioPref, setCardioPref] = useState("Corrida");
  const [waterTarget, setWaterTarget] = useState(WATER_DEFAULT_TARGET);
  const [startWeight, setStartWeight] = useState(DEFAULT_WEIGHT);
  const [weightEntries, setWeightEntries] = useState([{ date: fmt(today), weight: DEFAULT_WEIGHT }]);
  const [days, setDays] = useState(() => buildInitialDays(fmt(today)));
  const [activeTab, setActiveTab] = useState("hoje");

  // Hydrate from storage
  useEffect(() => {
    const s = loadState();
    if (s) {
      setCardioPref(s.cardioPref || "Corrida");
      setWaterTarget(s.waterTarget || WATER_DEFAULT_TARGET);
      setStartWeight(s.startWeight || DEFAULT_WEIGHT);
      setWeightEntries(s.weightEntries?.length ? s.weightEntries : [{ date: fmt(today), weight: DEFAULT_WEIGHT }]);
      setDays(s.days?.length ? s.days : buildInitialDays(fmt(today)));
    }
  }, []);

  // Persist
  useEffect(() => {
    /** @type {UserState & {days: DayState[]}} */
    const state = { startDate, startWeight, weightEntries, waterTarget, cardioPref, days };
    saveState(state);
  }, [startDate, startWeight, weightEntries, waterTarget, cardioPref, days]);

  const todayKey = fmt(today);
  const todayIndex = useMemo(() => days.findIndex((d) => d.date === todayKey), [days]);
  const day = days[todayIndex] || days[0];

  const completion = useMemo(() => {
    const totalMeals = MEALS.length * days.length;
    const doneMeals = days.reduce(
      (acc, d) => acc + Object.values(d.mealsDone).filter(Boolean).length,
      0
    );
    const doneWorkouts = days.filter((d) => d.workoutDone).length;
    const totalWorkouts = 5 * 4; // 5/semana * 4 semanas ≈ 20
    const mealPct = Math.round((doneMeals / totalMeals) * 100);
    const wkPct = Math.min(100, Math.round((doneWorkouts / totalWorkouts) * 100));
    return { mealPct: isFinite(mealPct) ? mealPct : 0, wkPct: isFinite(wkPct) ? wkPct : 0 };
  }, [days]);

  const weightChartData = useMemo(
    () => weightEntries.map((w) => ({ ...w, short: w.date.slice(5) })),
    [weightEntries]
  );

  const resetAll = () => {
    if (!confirm("Tem certeza que deseja zerar todos os dados?")) return;
    const freshDays = buildInitialDays(fmt(today));
    setCardioPref("Corrida");
    setWaterTarget(WATER_DEFAULT_TARGET);
    setStartWeight(DEFAULT_WEIGHT);
    setWeightEntries([{ date: fmt(today), weight: DEFAULT_WEIGHT }]);
    setDays(freshDays);
  };

  const exportJSON = () => {
    const blob = new Blob([
      JSON.stringify(
        { startDate, startWeight, weightEntries, waterTarget, cardioPref, days },
        null,
        2
      ),
    ], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `guia-30-dias-${fmt(today)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printPage = () => window.print();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-800">
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-white/60 bg-white/80 border-b">
        <div className="max-w-6xl mx-auto flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <motion.div initial={{ rotate: -20 }} animate={{ rotate: 0 }} transition={{ type: "spring" }} className="p-2 rounded-2xl bg-slate-900 text-white">
              <Flame className="w-6 h-6" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold">Guia 30 Dias — Treino & Dieta</h1>
              <p className="text-xs text-slate-600">por Márcio Atalla • simples e eficiente</p>
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <Button variant="secondary" className="gap-2" onClick={printPage}>
              <Printer className="w-4 h-4" /> Imprimir
            </Button>
            <Button variant="outline" className="gap-2" onClick={exportJSON}>
              <Download className="w-4 h-4" /> Exportar
            </Button>
            <Button variant="destructive" className="gap-2" onClick={resetAll}>
              <RotateCcw className="w-4 h-4" /> Zerar
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-5 gap-2">
            <TabsTrigger value="hoje" className="gap-2"><CheckCircle2 className="w-4 h-4"/>Hoje</TabsTrigger>
            <TabsTrigger value="alimentacao" className="gap-2"><Salad className="w-4 h-4"/>Alimentação</TabsTrigger>
            <TabsTrigger value="treino" className="gap-2"><Dumbbell className="w-4 h-4"/>Treino</TabsTrigger>
            <TabsTrigger value="planner" className="gap-2"><CalendarDays className="w-4 h-4"/>Planner 30d</TabsTrigger>
            <TabsTrigger value="progresso" className="gap-2"><Droplets className="w-4 h-4"/>Progresso</TabsTrigger>
          </TabsList>

          {/* ===================== Hoje ===================== */}
          <TabsContent value="hoje" className="mt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Salad className="w-5 h-5"/>Refeições de hoje</CardTitle>
                  <CardDescription>
                    {FULL_PT_WEEKDAYS[new Date().getDay()]} • {day?.date}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {MEALS.map((m) => (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-3 rounded-2xl border p-3">
                      <Checkbox
                        checked={!!day?.mealsDone[m.id]}
                        onCheckedChange={(checked) => toggleMeal(todayIndex, m.id, !!checked, setDays)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold">{m.name}</div>
                          <Badge variant="secondary">{m.time}</Badge>
                        </div>
                        <div className="text-sm text-slate-600 mt-1">{m.options[0].label}</div>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Droplets className="w-5 h-5"/>Água</CardTitle>
                    <CardDescription>Meta diária e acompanhamento</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-slate-600">Meta: {waterTarget} ml</div>
                      <div className="text-sm">Consumido hoje: <span className="font-semibold">{day?.waterMl} ml</span></div>
                    </div>
                    <Progress value={Math.min(100, Math.round((day?.waterMl || 0) / waterTarget * 100))} />
                    <div className="flex flex-wrap gap-2 mt-2">
                      {[1,2,3,4,5,6,7,8,9,10].map((i) => (
                        <Button key={i} variant="secondary" size="sm" className="rounded-full" onClick={() => addWater(todayIndex, WATER_CUP, setDays)}>+{WATER_CUP} ml</Button>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setWaterForDay(todayIndex, 0, setDays)}>Zerar hoje</Button>
                    </div>
                    <Separator className="my-2"/>
                    <Label className="text-xs">Ajustar meta diária (ml)</Label>
                    <Slider value={[waterTarget]} min={1500} max={3000} step={100} onValueChange={(v) => setWaterTarget(v[0])}/>
                    <div className="text-xs text-slate-500">Dica: 2.0–2.5 L/dia é suficiente para a maioria das pessoas.</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5"/>Resumo de adesão</CardTitle>
                    <CardDescription>Como está sua consistência</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span>Refeições concluídas</span>
                        <span className="font-semibold">{completion.mealPct}%</span>
                      </div>
                      <Progress value={completion.mealPct} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span>Treinos concluídos</span>
                        <span className="font-semibold">{completion.wkPct}%</span>
                      </div>
                      <Progress value={completion.wkPct} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* ===================== Alimentação ===================== */}
          <TabsContent value="alimentacao" className="mt-4">
            <div className="grid lg:grid-cols-3 gap-4">
              {MEALS.map((m) => (
                <Card key={m.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{m.name}</span>
                      <Badge>{m.time}</Badge>
                    </CardTitle>
                    <CardDescription>Escolha sua opção padrão</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Select
                      onValueChange={(val) => setDefaultMealOption(m.id, val, setDays)}
                      value={getDefaultMealOption(days, m.id) || m.options[0].id}
                    >
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {m.options.map((o) => (
                          <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-slate-500">Dica marmita: grelhe frango e cozinhe batata-doce/legumes no domingo, porcione e congele.</div>
                  </CardContent>
                </Card>
              ))}

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle>Lista rápida de compras</CardTitle>
                  <CardDescription>Para 1 semana (aprox.)</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 text-sm list-disc pl-5">
                    <li>Pão integral</li>
                    <li>Ovos (2 dúzias)</li>
                    <li>Iogurte natural/light</li>
                    <li>Aveia / Granola s/ açúcar</li>
                    <li>Frutas (banana, maçã, mamão)</li>
                    <li>Castanhas / amendoim s/ sal</li>
                    <li>Frango (2–3 kg) / peixe / patinho moído</li>
                    <li>Arroz integral</li>
                    <li>Batata-doce</li>
                    <li>Folhas (alface, rúcula) e tomate</li>
                    <li>Legumes (brócolis, couve-flor, abobrinha)</li>
                    <li>Azeite, limão, temperos</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===================== Treino ===================== */}
          <TabsContent value="treino" className="mt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Dumbbell className="w-5 h-5"/>Semana de Treinos</CardTitle>
                  <CardDescription>Segunda a Sexta • fim de semana descanso ativo</CardDescription>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4">
                  {[1,2,3,4,5,6,0].map((wd) => (
                    <div key={wd} className="border rounded-2xl p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold">{FULL_PT_WEEKDAYS[wd]}</div>
                        <Badge variant={wd===6 || wd===0 ? "secondary" : "default"}>{TRAINING[wd].title.split(" ")[0]}</Badge>
                      </div>
                      <ul className="text-sm space-y-1 list-disc pl-5">
                        {TRAINING[wd].items.map((it, idx) => (
                          <li key={idx}>{it}</li>
                        ))}
                      </ul>
                      <div className="text-xs text-slate-500 mt-2">{TRAINING[wd].cardio}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Bike className="w-5 h-5"/>Preferência de cardio</CardTitle>
                  <CardDescription>Personalize corrida ou bike</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select value={cardioPref} onValueChange={setCardioPref}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Corrida"><div className="flex items-center gap-2"><Footprints className="w-4 h-4"/>Corrida</div></SelectItem>
                      <SelectItem value="Bike"><div className="flex items-center gap-2"><Bike className="w-4 h-4"/>Bike</div></SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-slate-600">Nos dias de cardio, siga <span className="font-medium">{cardioPref}</span> por 30–40 min (opcional: 1' rápido + 2' leve).</div>
                  <Separator />
                  <div className="text-sm">Checklist de aquecimento/alongamento</div>
                  <div className="space-y-2">
                    {[
                      "Aquecimento 5–10 min",
                      "Técnica/Amplitude controlada",
                      "Carga adequada (RPE 6–7)",
                      "Alongamento leve no final",
                    ].map((c, i) => (
                      <div key={i} className="flex items-center gap-2"><Checkbox id={`chk-${i}`} /><Label htmlFor={`chk-${i}`}>{c}</Label></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===================== Planner 30 dias ===================== */}
          <TabsContent value="planner" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><CalendarDays className="w-5 h-5"/>Calendário de 30 dias</CardTitle>
                <CardDescription>Marque refeições, treino e água de cada dia</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {days.map((d, idx) => (
                    <div key={d.date} className="rounded-2xl border p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold">{PT_WEEKDAYS[new Date(d.date).getDay()]} {d.date.slice(5)}</div>
                        {d.workoutDone ? (
                          <Badge variant="default">Treino ✔</Badge>
                        ) : (
                          <Badge variant="secondary">Treino</Badge>
                        )}
                      </div>
                      <div className="space-y-1 text-sm">
                        {MEALS.map((m) => (
                          <div key={m.id} className="flex items-center gap-2">
                            <Checkbox
                              checked={!!d.mealsDone[m.id]}
                              onCheckedChange={(checked) => toggleMeal(idx, m.id, !!checked, setDays)}
                            />
                            <span>{m.name}</span>
                          </div>
                        ))}
                      </div>
                      <Separator className="my-2"/>
                      <div className="flex items-center justify-between text-xs">
                        <span>Água</span>
                        <span>{Math.round((d.waterMl / waterTarget) * 100)}%</span>
                      </div>
                      <Progress value={Math.min(100, Math.round((d.waterMl / waterTarget) * 100))} className="h-2" />
                      <div className="flex flex-wrap gap-1 mt-2">
                        {[1,2,3,4].map((i) => (
                          <Button key={i} onClick={() => addWater(idx, WATER_CUP, setDays)} size="sm" variant="secondary">+{WATER_CUP}</Button>
                        ))}
                        <Button size="sm" variant="outline" onClick={() => setWaterForDay(idx, 0, setDays)}>Zerar</Button>
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <Checkbox checked={d.workoutDone} onCheckedChange={(c) => toggleWorkout(idx, !!c, setDays)} />
                        <span>Treino do dia concluído</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===================== Progresso ===================== */}
          <TabsContent value="progresso" className="mt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Registro de peso</CardTitle>
                  <CardDescription>Anote semanalmente (ex.: segundas)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div>
                      <Label className="text-xs">Data</Label>
                      <Input type="date" defaultValue={fmt(today)} id="weight-date" />
                    </div>
                    <div>
                      <Label className="text-xs">Peso (kg)</Label>
                      <Input type="number" step="0.1" placeholder={String(startWeight)} id="weight-val" />
                    </div>
                    <Button onClick={() => {
                      // @ts-ignore
                      const date = document.getElementById("weight-date").value || fmt(today);
                      // @ts-ignore
                      const valStr = document.getElementById("weight-val").value;
                      const val = parseFloat(valStr);
                      if (isNaN(val)) return alert("Informe um peso válido");
                      const exists = weightEntries.find((e) => e.date === date);
                      const updated = exists
                        ? weightEntries.map((e) => (e.date === date ? { date, weight: val } : e))
                        : [...weightEntries, { date, weight: val }].sort((a,b)=>a.date.localeCompare(b.date));
                      setWeightEntries(updated);
                    }}>Adicionar</Button>
                  </div>
                  <div className="rounded-2xl border p-3 text-sm">
                    <div className="flex flex-wrap gap-2">
                      {weightEntries.map((e) => (
                        <Badge key={e.date} variant="secondary">{e.date}: <span className="font-semibold ml-1">{e.weight} kg</span></Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Evolução de peso</CardTitle>
                  <CardDescription>Objetivo: -2 a -3 kg em 30 dias</CardDescription>
                </CardHeader>
                <CardContent style={{ width: "100%", height: 300 }}>
                  <ResponsiveContainer>
                    <LineChart data={weightChartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="short" tick={{ fontSize: 12 }} />
                      <YAxis domain={[Math.min(...weightEntries.map(e=>e.weight))-2, Math.max(...weightEntries.map(e=>e.weight))+2]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weight" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Dicas rápidas (manter o básico bem feito)</CardTitle>
                <CardDescription>Água • Proteína • Sono • Consistência</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="grid md:grid-cols-2 gap-2 text-sm list-disc pl-5">
                  <li>2,0–2,5 L de água/dia; leve garrafinha e marque os copos.</li>
                  <li>Inclua proteína em todas as refeições para sustentar saciedade.</li>
                  <li>Priorize alimentos simples: pão integral, ovo, iogurte, frango, batata-doce, arroz integral, legumes, frutas.</li>
                  <li>Evite calorias líquidas (refrigerante, sucos industrializados).</li>
                  <li>Durma 7–8h/noite; a falta de sono aumenta a fome e reduz desempenho.</li>
                  <li>Saia para caminhar nos dias de descanso ativo (30–40 min).</li>
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="max-w-6xl mx-auto p-6 text-center text-xs text-slate-500 print:hidden">
        © {new Date().getFullYear()} • Guia de Qualidade de Vida — Márcio Atalla
      </footer>
    </div>
  );
}

// ===================== Functions =====================
function buildInitialDays(startDateStr) {
  const start = new Date(startDateStr);
  const arr = [];
  for (let i = 0; i < 30; i++) {
    const d = addDays(start, i);
    arr.push({
      date: fmt(d),
      mealsDone: Object.fromEntries(MEALS.map((m) => [m.id, false])),
      workoutDone: false,
      waterMl: 0,
      // default option id por refeição (salvo no primeiro dia e reutilizado)
      defaults: Object.fromEntries(MEALS.map((m) => [m.id, m.options[0].id])),
    });
  }
  return arr;
}

function toggleMeal(index, mealId, checked, setDays) {
  setDays((prev) => {
    const next = [...prev];
    next[index] = { ...next[index], mealsDone: { ...next[index].mealsDone, [mealId]: checked } };
    return next;
  });
}

function toggleWorkout(index, checked, setDays) {
  setDays((prev) => {
    const next = [...prev];
    next[index] = { ...next[index], workoutDone: checked };
    return next;
  });
}

function addWater(index, ml, setDays) {
  setDays((prev) => {
    const next = [...prev];
    next[index] = { ...next[index], waterMl: Math.max(0, (next[index].waterMl || 0) + ml) };
    return next;
  });
}

function setWaterForDay(index, ml, setDays) {
  setDays((prev) => {
    const next = [...prev];
    next[index] = { ...next[index], waterMl: Math.max(0, ml) };
    return next;
  });
}

function setDefaultMealOption(mealId, optionId, setDays) {
  setDays((prev) => prev.map((d) => ({ ...d, defaults: { ...d.defaults, [mealId]: optionId } })));
}

function getDefaultMealOption(days, mealId) {
  return days?.[0]?.defaults?.[mealId];
}
