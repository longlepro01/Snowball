"use client";

import { closestCenter, DndContext } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Download, Menu, Plus, Upload, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { goalColor } from "@/lib/game";
import { goalProgress, percent } from "@/lib/logic";
import { downloadJson, parseSave } from "@/lib/storage";
import { useSnowball } from "@/lib/store";
import { Celebrations } from "./Celebrations";
import { DragHandle, Sortable, useDragSensors } from "./dnd";
import { Hud } from "./Hud";
import { Mascot } from "./Mascot";
import { NewGoalDialog } from "./NewGoalDialog";
import { RollDialog } from "./RollDialog";
import { Toast } from "./Toast";
import { Button } from "./ui/Button";

/** Sidebar on desktop, slide-in drawer on phones, points bar on top. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {drawer && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setDrawer(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[272px] border-r-2 border-line bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${drawer ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Suspense>
          <Sidebar onNavigate={() => setDrawer(false)} />
        </Suspense>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b-2 border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-2 sm:px-6">
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
              <Menu />
            </Button>
            <div className="ml-auto w-full max-w-xl sm:ml-0 lg:max-w-2xl">
              <Hud />
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>

      <RollDialog />
      <Celebrations />
      <Toast />
    </div>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <Mascot className="h-11 w-11" />
      <span className="text-2xl font-black tracking-tight text-brand">snowball</span>
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { goals, ready, openRoll, importGoals, notify, reorderGoals } = useSnowball();
  const pathname = usePathname();
  const activeId = useSearchParams().get("id");
  const sensors = useDragSensors();
  const [newOpen, setNewOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onImport = async (file: File) => {
    try {
      const incoming = parseSave(await file.text());
      if (!incoming.length) return notify("No goals found in that file.");
      const { added, replaced } = importGoals(incoming);
      notify(`Imported ${added} new goal${added === 1 ? "" : "s"}${replaced ? `, updated ${replaced}` : ""}.`);
    } catch {
      notify("That file is not a Snowball save file.");
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <Logo />
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Close menu" onClick={onNavigate}>
          <X />
        </Button>
      </div>

      <div className="px-4 pt-2">
        <Button
          variant="gold"
          size="lg"
          className="w-full justify-center"
          onClick={() => {
            openRoll();
            onNavigate();
          }}
        >
          🎲 Roll a task
        </Button>
      </div>

      <nav className="mt-5 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-3 pb-3">
        <Link
          href="/"
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 font-extrabold tracking-wide uppercase transition ${pathname === "/" ? "border-brand bg-brand-soft text-brand" : "border-transparent hover:bg-surface-2"}`}
        >
          <span className="text-xl">🏠</span> Home
        </Link>

        <div className="mt-4 mb-1 flex items-center justify-between px-3">
          <span className="text-xs font-black tracking-wider text-muted uppercase">My goals</span>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            aria-label="New goal"
            className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Plus size={18} />
          </button>
        </div>

        {ready && !goals.length && <p className="px-3 text-sm text-muted">No goals yet. Make your first one!</p>}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={({ active, over }) => over && reorderGoals(String(active.id), String(over.id))}
        >
          <SortableContext items={goals.map((g) => g.id)} strategy={verticalListSortingStrategy}>
            {goals.map((g, i) => {
              const pct = percent(goalProgress(g));
              const color = goalColor(i);
              const active = pathname.startsWith("/goal") && activeId === g.id;
              return (
                <Sortable key={g.id} id={g.id} className="group/goal">
                  {(handle) => (
                    <div className="flex items-center">
                      <Link
                        href={`/goal?id=${encodeURIComponent(g.id)}`}
                        onClick={onNavigate}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 px-2.5 py-2 font-bold transition hover:bg-surface-2"
                        style={{
                          borderColor: active ? color.bg : "transparent",
                          background: active ? color.soft : undefined,
                          color: active ? color.dark : undefined,
                        }}
                      >
                        <span
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-black text-white"
                          style={{ background: color.bg, boxShadow: `0 3px 0 ${color.dark}` }}
                        >
                          {pct === 100 ? "🏆" : (g.title.trim()[0] ?? "?").toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{g.title || "(untitled)"}</span>
                          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: color.bg }} />
                          </span>
                        </span>
                      </Link>
                      <span className="opacity-0 group-hover/goal:opacity-100 focus-within:opacity-100">
                        <DragHandle label={g.title} {...handle} />
                      </span>
                    </div>
                  )}
                </Sortable>
              );
            })}
          </SortableContext>
        </DndContext>

        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-line px-3 py-2.5 font-bold text-muted hover:border-brand hover:text-brand"
        >
          <Plus size={18} /> New goal
        </button>
      </nav>

      <div className="grid grid-cols-2 gap-2 border-t-2 border-line p-4">
        <Button size="sm" className="justify-center" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Import
        </Button>
        <Button size="sm" className="justify-center" onClick={() => downloadJson(goals)} disabled={!goals.length}>
          <Download size={16} /> Export
        </Button>
        <p className="col-span-2 text-xs text-muted">Saved in this browser. Works with the Snowball CLI.</p>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = "";
          }}
        />
      </div>

      <NewGoalDialog open={newOpen} onClose={() => setNewOpen(false)} onCreated={onNavigate} />
    </div>
  );
}
