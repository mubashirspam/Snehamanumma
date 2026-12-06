"use client";

import { ArrowLeftRight, ArrowRight, Crown, HeartHandshake, Shuffle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import { relate } from "@/lib/relationship";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { PersonPicker } from "../person/person-picker";
import { Button, Empty, PageHeader } from "../ui/primitives";

export function RelationsView() {
  const index = useFamily();
  const pair = useUi((s) => s.relationPair);
  const setPair = useUi((s) => s.setRelationPair);
  const openPerson = useUi((s) => s.openPerson);
  const a = pair.a ? index.byId.get(pair.a) : undefined;
  const b = pair.b ? index.byId.get(pair.b) : undefined;
  const result = useMemo(() => (a && b ? relate(index, a, b) : null), [index, a, b]);

  const randomPair = () => {
    const linked = index.people.filter((p) => index.generation.has(p.id));
    const x = linked[Math.floor(Math.random() * linked.length)];
    let y = linked[Math.floor(Math.random() * linked.length)];
    if (y.id === x.id) y = linked[(linked.indexOf(x) + 7) % linked.length];
    setPair({ a: x.id, b: y.id });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Who is who"
        title="Relationship finder"
        subtitle="Pick any two people to see how they are related — with the Malayalam word where there is one."
        actions={<Button onClick={randomPair}><Shuffle size={16} /> Surprise me</Button>}
      />

      <div className="card grid items-end gap-3 p-4 sm:grid-cols-[1fr_auto_1fr] sm:p-5">
        <PersonPicker label="Person A (me)" value={pair.a} onChange={(id) => setPair({ a: id })} placeholder="Choose the first person" />
        <Button
          variant="ghost"
          size="icon"
          className="mx-auto"
          onClick={() => setPair({ a: pair.b, b: pair.a })}
          aria-label="Swap people"
          title="Swap"
        >
          <ArrowLeftRight size={18} />
        </Button>
        <PersonPicker label="Person B" value={pair.b} onChange={(id) => setPair({ b: id })} placeholder="Choose the second person" />
      </div>

      <AnimatePresence mode="wait">
        {a && b && result ? (
          <motion.div key={`${a.id}-${b.id}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-6 grid gap-5">
            <div className="card relative overflow-hidden p-6 text-center sm:p-8">
              <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "radial-gradient(600px 200px at 50% 0%, var(--accent-soft), transparent)" }} />
              <div className="relative flex items-center justify-center gap-4 sm:gap-10">
                <button onClick={() => openPerson(a.id)} className="flex flex-col items-center">
                  <Avatar person={a} size={80} />
                  <span className="mt-2 max-w-32 truncate text-sm font-semibold">{a.name}</span>
                </button>
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.15 }} className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <HeartHandshake size={26} />
                </motion.div>
                <button onClick={() => openPerson(b.id)} className="flex flex-col items-center">
                  <Avatar person={b} size={80} />
                  <span className="mt-2 max-w-32 truncate text-sm font-semibold">{b.name}</span>
                </button>
              </div>
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="relative mt-6">
                <div className="text-muted">
                  {b.name.split(" ")[0]} is {a.name.split(" ")[0]}&apos;s
                </div>
                <div className="mt-1 font-display text-3xl font-semibold capitalize text-accent sm:text-4xl">{result.english}</div>
                {result.malayalam && <div className="mt-1 font-ml text-2xl text-gold">{result.malayalam}</div>}
                {result.commonAncestor && result.kind !== "self" && (
                  <button onClick={() => openPerson(result.commonAncestor!.id)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-1 pr-3 text-sm">
                    <Avatar person={result.commonAncestor} size={28} ring={false} />
                    <Crown size={14} className="text-gold" /> Closest common ancestor: <b>{result.commonAncestor.name}</b>
                  </button>
                )}
              </motion.div>
            </div>

            {result.path.length > 1 && (
              <div className="card p-5">
                <h3 className="mb-4 font-semibold">
                  The connection · {result.path.length - 1} step{result.path.length > 2 ? "s" : ""}
                </h3>
                <div className="scroll-thin flex items-center gap-1 overflow-x-auto pb-2">
                  {result.path.map((step, i) => (
                    <div key={step.person.id} className="flex shrink-0 items-center gap-1">
                      {i > 0 && (
                        <motion.div initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ delay: i * 0.15 }} className="flex flex-col items-center px-1 text-[11px] font-medium text-muted">
                          <span className="rounded-full bg-gold-soft px-2 py-0.5 text-gold">{step.label}</span>
                          <ArrowRight size={16} className="mt-1 text-gold" />
                        </motion.div>
                      )}
                      <motion.button
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.15 + 0.05, type: "spring" }}
                        onClick={() => openPerson(step.person.id)}
                        className="flex w-24 flex-col items-center rounded-2xl p-2 text-center hover:bg-surface-2"
                      >
                        <Avatar person={step.person} size={48} />
                        <span className="mt-1.5 line-clamp-2 text-xs font-medium">{step.person.name}</span>
                      </motion.button>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">Read it as: each person is the labelled relative of the person before them.</p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6">
            <Empty icon={<HeartHandshake size={32} />} title="Choose two people" hint="Or tap “Surprise me” to try a random pair." />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
